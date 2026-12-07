/**
 * 오늘 영어 «문제 추출» — 수학 작업실(`StudioView`)의 영어판이 쓰는 순수 함수(2026-12-07 원장님
 * «수학하고 같은 디자인하면되잖아»). 화면은 수학 그대로이고 다른 것은 셋이다.
 *  ⑴ 쪽 인식은 `POST /api/english/extract/page` — 쪽마다 영역(문항 · 같이 쓰는 머리)을 받는다.
 *  ⑵ 묶기 — 살아 있는 쪽 차례대로 인식이 끝난 쪽을 `assembleEnglishExam` 에 넣어 문항 하나 = 크롭 하나.
 *  ⑶ 크롭 그림 — 머리 조각들 + 본문 조각들을 위에서 아래로 이어 붙인 한 장(흰 띠 24px · 폭은 가장 넓은 조각).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  EnglishExtractPageRegions,
  EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";
import { studioPageKey } from "@/components/unified/studioPageOrder";
import type { StudioCrop } from "@/components/unified/studioHelpers";
import {
  drawStudioEnglishStitch,
  ENGLISH_EXTRACT_PAGE_ENDPOINT,
  requestStudioEnglishPage,
  studioEnglishCrops,
  studioEnglishExam,
  studioEnglishGroupLabel,
  studioEnglishMergePage,
  studioEnglishMoveRegion,
  studioEnglishQuestions,
  studioEnglishStitchLayout,
  type StudioEnglishRegion,
  type StudioEnglishWork,
} from "@/components/unified/studioEnglishExtract";

const fixture = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../fixtures/english-extract/yeongjin-g1-regions.json",
    ),
    "utf8",
  ),
) as { pages: EnglishExtractPageRegions[] };

/** 픽스처의 "yj:3" → 원본 yj 의 3쪽 */
const live = fixture.pages.map((item) => ({
  sourceId: "yj",
  page: Number(item.pageKey.split(":")[1]),
}));
const withImages = (
  regions: readonly EnglishExtractRegion[],
  page: number,
): StudioEnglishRegion[] =>
  regions.map((region, index) => ({
    ...region,
    image: `data:image/png;base64,${page}-${index}`,
  }));
const allPages = (): StudioEnglishWork["pages"] =>
  Object.fromEntries(
    fixture.pages.map((item, index) => [
      studioPageKey(live[index]),
      withImages(item.regions, live[index].page),
    ]),
  );
const source = () => ({
  name: "영진고.pdf",
  grade: "고1",
  level: "secondary" as const,
});

const region = (
  patch: Partial<EnglishExtractRegion> = {},
): EnglishExtractRegion => ({
  kind: "question",
  label: "1",
  from: null,
  to: null,
  continues: false,
  lines: null,
  attachedLines: 0,
  box: { left: 60, top: 100, width: 420, height: 200 },
  ...patch,
});

describe("묶기 — 살아 있는 쪽 차례대로", () => {
  it("영진고 8쪽: 29문항이 «1 … 24 · 서술형 1 … 5» 차례로 서고, 6번은 본문 조각 둘 · 3번은 머리 + 본문", () => {
    const pages = allPages();
    const questions = studioEnglishQuestions(
      studioEnglishExam(live, pages),
      pages,
      [],
    );
    expect(questions.map((item) => item.label)).toEqual([
      ...Array.from({ length: 24 }, (_, index) => String(index + 1)),
      ...Array.from({ length: 5 }, (_, index) => `서술형 ${index + 1}`),
    ]);
    const six = questions.find((item) => item.label === "6")!;
    expect(six.parts.map((part) => `${part.role}@${part.page}`)).toEqual([
      "group@2",
      "own@2",
      "own@2",
    ]);
    const three = questions.find((item) => item.label === "3")!;
    expect(three.parts.map((part) => `${part.role}@${part.page}`)).toEqual([
      "group@1",
      "own@1",
    ]);
    // 조각은 영역 열쇠 · 쪽 좌표(0~1) · 잘라 둔 그림을 안다
    expect(three.parts[0]).toMatchObject({
      key: `${studioPageKey({ sourceId: "yj", page: 1 })}#0`,
      sourceId: "yj",
      page: 1,
      group: three.groupKeys[0],
      image: "data:image/png;base64,1-0",
    });
    expect(three.parts[0].rect.x).toBeCloseTo(0.5039);
    expect(three.parts[0].rect.height).toBeCloseTo(0.0373);
    // 같이 쓰는 머리 조각은 4번과 같은 열쇠다 — 고치면 둘 다 다시 만든다
    const four = questions.find((item) => item.label === "4")!;
    expect(four.parts[0].key).toBe(three.parts[0].key);
  });

  it("아직 안 끝난 쪽을 건너 «이어지는» 영역을 앞 쪽 문항에 붙이지 않는다 — 이름 없는 문항으로 둔다", () => {
    const pages = allPages();
    delete pages[studioPageKey(live[0])]; // 1쪽 아직 인식 중
    delete pages[studioPageKey(live[2])]; // 3쪽 아직 인식 중
    const questions = studioEnglishQuestions(
      studioEnglishExam(live, pages),
      pages,
      [],
    );
    // 2쪽만으로 묶인 것 + 4쪽부터 묶인 것 — 1 · 3쪽 문항은 없다
    expect(questions.map((item) => item.label).slice(0, 5)).toEqual([
      "5",
      "6",
      "7",
      "12",
      "13",
    ]);
    expect(questions.find((item) => item.label === "8")).toBeUndefined();

    // 쪽 머리가 «이어지는» 영역이면 — 빈 쪽(2쪽)을 건너 1쪽 4번에 붙이지 않는다
    const gap = allPages();
    delete gap[studioPageKey(live[1])];
    const third = studioPageKey(live[2]);
    gap[third] = gap[third].map((region) =>
      region.label === "8" ? { ...region, label: "", continues: true } : region,
    );
    const split = studioEnglishQuestions(studioEnglishExam(live, gap), gap, []);
    const four = split.find((item) => item.label === "4")!;
    expect(four.parts.map((part) => part.page)).toEqual([1, 1]);
    const loose = split.find((item) => item.label === "")!;
    expect(loose.parts.map((part) => [part.page, part.role])).toEqual([
      [3, "own"],
    ]);
  });

  it("지운 문항은 다시 묶어도 되살리지 않고, 지운 머리는 문항에서 뗀다", () => {
    const pages = allPages();
    const exam = studioEnglishExam(live, pages);
    const three = exam.questions.find((item) => item.label === "3")!;
    const head = exam.groups[0];
    const questions = studioEnglishQuestions(exam, pages, [
      exam.questions.find((item) => item.label === "1")!.key,
      head.key,
    ]);
    expect(questions.map((item) => item.label).slice(0, 3)).toEqual([
      "2",
      "3",
      "4",
    ]);
    const after = questions.find((item) => item.key === three.key)!;
    expect(after.groupKeys).toEqual([]);
    expect(after.parts.map((part) => part.role)).toEqual(["own"]);
  });
});

describe("크롭 — 문항 하나 = 크롭 하나", () => {
  it("page · rect 는 첫 본문 조각이고, 그림은 이어 붙이기 전까지 첫 본문 조각을 둔다", () => {
    const pages = allPages();
    const questions = studioEnglishQuestions(
      studioEnglishExam(live, pages),
      pages,
      [],
    );
    const { crops, stitch } = studioEnglishCrops([], questions, source);
    expect(crops).toHaveLength(29);
    const three = crops.find((crop) => crop.english?.label === "3")!;
    expect(three).toMatchObject({
      sourceId: "yj",
      sourceLabel: "영진고.pdf",
      page: 1,
      grade: "고1",
      level: "secondary",
      mode: "image",
      content: "",
      image: "data:image/png;base64,1-3",
    });
    expect(three.rect.y).toBeCloseTo(0.2318);
    expect(three.english!.parts.map((part) => part.role)).toEqual([
      "group",
      "own",
    ]);
    // 조각 하나짜리도 머리가 붙었으면 이어 붙인다 — 머리 없는 조각 하나는 그대로
    expect(stitch.map((crop) => crop.english?.label)).toContain("3");
    expect(stitch.map((crop) => crop.english?.label)).not.toContain("1");
  });

  it("같은 조각이면 그 크롭을 그대로 두고(그림 · 검수 유지), 손으로 그린 문항은 남긴다", () => {
    const pages = allPages();
    const questions = studioEnglishQuestions(
      studioEnglishExam(live, pages),
      pages,
      [],
    );
    const first = studioEnglishCrops([], questions, source).crops.map(
      (crop) => ({ ...crop, image: `stitched:${crop.id}`, reviewed: true }),
    );
    const manual: StudioCrop = {
      ...first[0],
      id: "manual-1",
      english: {
        label: "",
        groupKeys: [],
        parts: [
          {
            key: "manual-1",
            sourceId: "yj",
            page: 8,
            rect: { x: 0.1, y: 0.9, width: 0.3, height: 0.05 },
            role: "own",
          },
        ],
      },
    };
    const again = studioEnglishCrops([...first, manual], questions, source);
    expect(again.stitch).toEqual([]);
    expect(again.crops.slice(0, 29)).toEqual(first);
    expect(again.crops.at(-1)).toBe(manual);
    // 아무것도 안 바뀌면 같은 배열 — 효과가 다시 그리지 않는다
    expect(studioEnglishCrops(again.crops, questions, source).crops).toBe(
      again.crops,
    );
  });
});

describe("고치기", () => {
  it("조각 상자를 옮기면 그 영역의 상자 · 그림을 바꾸고 «고침»을 단다 — 그 머리를 쓰는 문항이 모두 다시 이어 붙는다", () => {
    const pages = allPages();
    const work: StudioEnglishWork = { pages, removed: [] };
    const exam = studioEnglishExam(live, pages);
    const before = studioEnglishCrops(
      [],
      studioEnglishQuestions(exam, pages, []),
      source,
    ).crops;
    const head = exam.groups[0];
    const moved = studioEnglishMoveRegion(
      work,
      head.key,
      { x: 0.5, y: 0.17, width: 0.43, height: 0.05 },
      "data:image/png;base64,moved",
    );
    const region = moved.pages[studioPageKey(live[0])][0];
    expect(region).toMatchObject({
      edited: true,
      image: "data:image/png;base64,moved",
    });
    expect(region.box.top).toBeCloseTo(170);
    expect(region.box.height).toBeCloseTo(50);
    const after = studioEnglishCrops(
      before,
      studioEnglishQuestions(
        studioEnglishExam(live, moved.pages),
        moved.pages,
        [],
      ),
      source,
    );
    expect(after.stitch.map((crop) => crop.english?.label)).toEqual(["3", "4"]);
  });

  it("쪽을 다시 인식하면 고친 영역 · 손으로 그린 영역은 지키고, 그와 겹치는 새 영역은 버린다", () => {
    const kept = {
      ...region({
        label: "1",
        box: { left: 60, top: 100, width: 420, height: 200 },
      }),
      image: "old-1",
      edited: true,
    };
    const replaced = {
      ...region({
        label: "2",
        box: { left: 60, top: 400, width: 420, height: 200 },
      }),
      image: "old-2",
    };
    const next = [
      {
        ...region({
          label: "1",
          box: { left: 62, top: 102, width: 418, height: 198 },
        }),
        image: "new-1",
      },
      {
        ...region({
          label: "2",
          box: { left: 60, top: 420, width: 420, height: 180 },
        }),
        image: "new-2",
      },
      {
        ...region({
          label: "3",
          box: { left: 510, top: 100, width: 420, height: 200 },
        }),
        image: "new-3",
      },
    ];
    const merged = studioEnglishMergePage([kept, replaced], next, [
      { x: 0.51, y: 0.1, width: 0.42, height: 0.2 },
    ]);
    expect(merged.map((item) => item.image)).toEqual(["old-1", "new-2"]);
  });

  it("머리 이름표 — «[3~4]» · 범위가 안 인쇄된 ※ 안내는 «[서술형 1~]»", () => {
    expect(studioEnglishGroupLabel("3", "4")).toBe("[3~4]");
    expect(studioEnglishGroupLabel("서술형 1", "서술형 5")).toBe(
      "[서술형 1~5]",
    );
    expect(studioEnglishGroupLabel("서술형 1", null)).toBe("[서술형 1~]");
  });
});

describe("이어 붙이기 — 조각 사이 흰 띠 24px · 폭은 가장 넓은 조각", () => {
  it("자리를 순수 함수로 셈한다", () => {
    expect(
      studioEnglishStitchLayout([
        { width: 400, height: 30 },
        { width: 420, height: 200 },
        { width: 410, height: 100 },
      ]),
    ).toEqual({
      width: 420,
      height: 30 + 24 + 200 + 24 + 100,
      tops: [0, 54, 278],
    });
    expect(studioEnglishStitchLayout([{ width: 400, height: 30 }])).toEqual({
      width: 400,
      height: 30,
      tops: [0],
    });
  });

  it("흰 바탕을 깔고 조각을 왼쪽에 맞춰 위에서 아래로 그린다", () => {
    const calls: unknown[][] = [];
    const context = new Proxy(
      {},
      {
        get: (_target, name) =>
          name === "fillStyle"
            ? "#fff"
            : (...args: unknown[]) => calls.push([name, ...args]),
        set: (_target, name, value) => {
          calls.push(["set", name, value]);
          return true;
        },
      },
    ) as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,c3RpdGNo",
    );
    const piece = (width: number, height: number) =>
      Object.assign(document.createElement("canvas"), { width, height });
    const head = piece(400, 30);
    const body = piece(420, 200);
    expect(drawStudioEnglishStitch([head, body])).toBe(
      "data:image/png;base64,c3RpdGNo",
    );
    expect(calls).toEqual([
      ["set", "fillStyle", "#fff"],
      ["fillRect", 0, 0, 420, 254],
      ["drawImage", head, 0, 0],
      ["drawImage", body, 0, 54],
    ]);
  });
});

describe("쪽 인식 요청 — 계약 꼴", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("쪽 그림과 원본 이름만 보내고, 계약대로 읽는다", async () => {
    const body = {
      regions: [region()],
      columns: 2,
      detectedGrade: null,
      warnings: [],
    };
    const fetch = vi.fn(async () => Response.json(body));
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    await expect(
      requestStudioEnglishPage(
        { imageDataUrl: "data:image/png;base64,cGFnZQ==", sourceName: "a.pdf" },
        signal,
      ),
    ).resolves.toEqual(body);
    expect(ENGLISH_EXTRACT_PAGE_ENDPOINT).toBe("/api/english/extract/page");
    expect(fetch).toHaveBeenCalledWith(
      "/api/english/extract/page",
      expect.objectContaining({ method: "POST", signal }),
    );
    expect(
      JSON.parse(
        (fetch.mock.calls[0] as unknown as [string, RequestInit])[1]
          .body as string,
      ),
    ).toEqual({
      imageDataUrl: "data:image/png;base64,cGFnZQ==",
      sourceName: "a.pdf",
    });
  });

  it("계약과 다른 답은 쪽 오류로 — 서버 문구가 있으면 그대로", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ regions: "x" })),
    );
    await expect(
      requestStudioEnglishPage(
        { imageDataUrl: "data:image/png;base64,cGFnZQ==", sourceName: null },
        new AbortController().signal,
      ),
    ).rejects.toThrow("쪽 인식 결과를 확인하지 못했습니다.");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "쪽 그림을 읽지 못했습니다." }, { status: 422 }),
      ),
    );
    await expect(
      requestStudioEnglishPage(
        { imageDataUrl: "data:image/png;base64,cGFnZQ==", sourceName: null },
        new AbortController().signal,
      ),
    ).rejects.toThrow("쪽 그림을 읽지 못했습니다.");
  });
});
