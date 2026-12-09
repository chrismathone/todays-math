import { Blob as NodeBlob } from "node:buffer";
import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { PrivateStudioSessionStore } from "@/components/unified/privateStudioSessionStore";
import {
  EnglishDraftCloud,
  type EnglishDraftContent,
} from "@/components/unified/englishDraftCloud";
import { ENGLISH_EXTRACT_PRINT_DEFAULT } from "@/components/unified/useEnglishExtractCart";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import type { StudioProblem } from "@/components/unified/types";
import {
  memoryRecovery,
  privateServer,
  sessionData,
} from "../fixtures/privateCloud";

/**
 * 오늘 영어 «문제 추출» ④ 의 담은 목록 · 서식을 계정에(2026-12-08 원장님 승인) — 수학 «시험지»(`draft`)와 같은 꼴의
 * 영어 자료(`englishDraft`). 크롭 그림(data URL)은 수학처럼 자산으로 따로 올려 문서 본문에는 주소만 남는다 —
 * 본문 상한(3.5MB)은 보내는 쪽 인코더(`TextEncoder` — `PrivateCloudClient.save` 와 같은 자)로 잰다(20번 교훈 2026-09-21).
 */
beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("crypto", webcrypto);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** 크롭 그림 하나 — 실제 영진고 한 문항 크롭 PNG 크기(≈ 200KB)의 data URL. 문항마다 다른 바이트다. */
const cropImage = (index: number) =>
  `data:image/png;base64,${Buffer.from(
    new Uint8Array(200_000).map((_, at) => (at * 31 + index * 7) % 251),
  ).toString("base64")}`;
const englishProblem = (index: number): StudioProblem =>
  ({
    id: `crop-${index}`,
    content: `![문항](${cropImage(index)})`,
    answer: "",
    solution: "",
    grade: "고1",
    chapter: "",
    section: "",
    difficulty: "중",
    problemCode: "",
    figureUrls: [],
    figureSvg: null,
    figureDims: [],
    figureSourceMm: [],
    studioCrop: { id: `crop-${index}`, image: cropImage(index) },
    englishExtract: { mode: "image", label: String(index) },
  }) as unknown as StudioProblem;
const content = (count = 29): EnglishDraftContent => ({
  picked: Array.from({ length: count }, (_, index) =>
    englishProblem(index + 1),
  ),
  removed: [],
  title: "영진고 1학년 영어",
  options: { ...ENGLISH_EXTRACT_PRINT_DEFAULT.options, columns: 1 },
  meta: { ...ENGLISH_EXTRACT_PRINT_DEFAULT.meta, schoolName: "영진고" },
  sourceDocumentId: "en-work",
});
/** 문서 저장 요청(PUT /documents/…)의 본문 바이트 — 보내는 쪽 인코더로 잰다. */
const documentBodies = (server: ReturnType<typeof privateServer>) =>
  server.transport.mock.calls
    .filter(
      ([url, init]) =>
        String(url).includes("/api/library/documents/") &&
        init?.method === "PUT",
    )
    .map(([, init]) => String(init!.body));

describe("영어 ④ 시험지 — 계정 저장", () => {
  it("수학 시험지와 같은 꼴(problems · printOptions · printMeta · workflow)의 영어 자료로 저장하고 그대로 다시 연다", async () => {
    const server = privateServer();
    const cloud = new EnglishDraftCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    );
    const saved = await cloud.save("en-sheet", content(3), null);
    expect(saved.revision).toBe(1);
    const stored = server.documents.get("owner-a:en-sheet")!;
    expect(stored).toMatchObject({
      kind: "englishDraft",
      title: "영진고 1학년 영어",
      problemCount: 3,
    });
    expect(stored.payload).toMatchObject({
      version: 1,
      id: "en-sheet",
      title: "영진고 1학년 영어",
      columns: 1,
      answers: false,
      printOptions: { columns: 1, showAnswers: false },
      printMeta: { schoolName: "영진고", subject: "영어" },
      workflow: {
        source: "extraction",
        step: "output",
        sourceDocumentId: "en-work",
      },
    });
    // 다른 기기 · 새 화면 — 그림은 계정 자산에서 다시 내려받는다
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: () => "blob:local" }),
    );
    const opened = await new EnglishDraftCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    ).open("en-sheet");
    expect(opened.revision).toBe(1);
    expect(opened.content.title).toBe("영진고 1학년 영어");
    expect(opened.content.picked.map((item) => item.id)).toEqual([
      "crop-1",
      "crop-2",
      "crop-3",
    ]);
    expect(opened.content.options.columns).toBe(1);
    expect(opened.content.meta.schoolName).toBe("영진고");
    expect(opened.content.sourceDocumentId).toBe("en-work");
    expect(JSON.stringify(opened.content.picked)).not.toContain("data:image");
  });

  it("해설(정답 · 해석 · 해설 · 오답 풀이 · 어휘)과 머리 해석 · «정답 · 해설지 포함»이 저장 뒤에도 그대로다(2026-12-08 해설 생성)", async () => {
    const server = privateServer();
    const cloud = new EnglishDraftCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    );
    const solution = {
      answer: "②",
      kind: "빈칸",
      translation: "해석.",
      explanation: "따라서 가장 적절한 것은 ②이다.",
      evidence: ["A boy set up lights."],
      distractors: [{ mark: "①", reason: "맞지 않는다." }],
      vocabulary: [{ term: "fence", meaning: "울타리" }],
      warnings: [],
    };
    const headSolution = {
      translation: "머리 해석.",
      vocabulary: [{ term: "torch", meaning: "횃불" }],
      warnings: [],
    };
    const solved = content(1);
    solved.picked = solved.picked.map((problem) => ({
      ...problem,
      answer: "②",
      englishExtract: {
        ...problem.englishExtract!,
        heads: [
          { key: "h1", fields: null, images: [], solution: headSolution },
        ],
        solution,
      },
    }));
    solved.options = { ...solved.options, showAnswers: true };
    await cloud.save("en-solved", solved, null);
    expect(server.documents.get("owner-a:en-solved")!.payload).toMatchObject({
      answers: true,
      printOptions: { showAnswers: true },
    });
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: () => "blob:local" }),
    );
    const opened = await new EnglishDraftCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    ).open("en-solved");
    expect(opened.content.options.showAnswers).toBe(true);
    const extract = opened.content.picked[0]!.englishExtract!;
    expect(extract.solution).toEqual(solution);
    expect(extract.heads[0]!.solution).toEqual(headSolution);
    expect(opened.content.picked[0]!.answer).toBe("②");
  });

  it("영어 자료가 아니면 열지 않는다 — 수학 시험지는 영어 ④ 에 들어오지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    await client.save("math-sheet", "draft", "수학", { problems: [] }, null);
    await expect(
      new EnglishDraftCloud("owner-a", client).open("math-sheet"),
    ).rejects.toThrow("영어 시험지");
  });

  it("영진고 29문항의 크롭 그림(≈ 200KB 씩)을 담아도 문서 본문은 상한 3.5MB 아래 — 그림은 자산으로 간다", async () => {
    const server = privateServer();
    const cloud = new EnglishDraftCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    );
    await cloud.save("en-sheet", content(29), null);
    const [body] = documentBodies(server);
    const bytes = new TextEncoder().encode(body).byteLength;
    expect(bytes).toBeLessThan(3_500_000);
    expect(bytes).toBeLessThan(200_000);
    expect(body).not.toContain("data:image");
    expect(server.assets.size).toBe(29);
  });

  it("영어 작업(추출) 29크롭도 같다 — 크롭 그림은 자산, 본문은 상한 아래", async () => {
    const server = privateServer();
    const store = new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      undefined,
      new PrivateCloudClient("owner-a", server.transport),
      memoryRecovery(),
      { autoResume: false, kind: "englishExtraction" },
    );
    await store.load();
    const data: StudioSessionData = {
      ...sessionData("영진고.pdf"),
      crops: Array.from({ length: 29 }, (_, index) => ({
        id: `crop-${index}`,
        sourceId: "source1",
        sourceLabel: "영진고.pdf",
        page: 1,
        rect: { x: 0, y: 0, width: 0.5, height: 0.1 },
        image: cropImage(index),
        content: "",
        answer: "",
        solution: "",
        level: "secondary",
        grade: "고1",
        mode: "image",
      })) as StudioSessionData["crops"],
    };
    await store.save(
      data,
      new Map([["source1", new Blob(["%PDF"], { type: "application/pdf" })]]),
    );
    const [body] = documentBodies(server);
    expect(new TextEncoder().encode(body).byteLength).toBeLessThan(200_000);
    expect(body).not.toContain("data:image");
  });
});
