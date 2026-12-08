import { Blob as NodeBlob } from "node:buffer";
import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import {
  PrivateStudioSessionStore,
  forgetPrivateExtraction,
  studioRecoveryScope,
} from "@/components/unified/privateStudioSessionStore";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import {
  memoryRecovery,
  privateServer,
  sessionData,
} from "../fixtures/privateCloud";

/**
 * 오늘 영어 «문제 추출»의 작업을 계정에(2026-12-08 원장님 승인 «영어 작업도 계정에 저장»).
 * 수학과 같은 저장소(`PrivateStudioSessionStore`)를 영어 종류(`englishExtraction`)로 쓴다 — 수학 «추출한 자료» 목록 ·
 * 수학의 «지금 작업» 복구 사본과 섞이지 않는다. 그동안 이 브라우저(IndexedDB)에만 두던 영어 작업은 한 번 계정으로 옮긴다.
 * 네트워크 · DB 없음 — 계정 서버는 대역(`privateServer`)이다.
 */
beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("crypto", webcrypto);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ENGLISH = { autoResume: false, kind: "englishExtraction" } as const;
const originals = () =>
  new Map([["source1", new Blob(["옛 PDF"], { type: "application/pdf" })]]);
const englishWork = (name = "영진고.pdf"): StudioSessionData => ({
  ...sessionData(name),
  crops: [
    {
      id: "crop-1",
      sourceId: "source1",
      page: 1,
      rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.2 },
      content: "",
      english: { label: "1", key: "1", parts: [] },
    } as unknown as StudioSessionData["crops"][number],
  ],
});

describe("영어 «문제 추출» 작업 — 계정 저장", () => {
  it("영어 종류로 저장하고, 수학 «추출한 자료» 목록에는 서지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const store = new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      undefined,
      client,
      memoryRecovery(),
      ENGLISH,
    );
    // 수학처럼 고른 작업이 없으면 새 작업으로 시작한다(내 시험지에서 골라 연다)
    expect(await store.load()).toBeNull();
    await store.save(englishWork(), originals());
    const saved = [...server.documents.values()];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      kind: "englishExtraction",
      title: "영진고.pdf",
      problemCount: 1,
    });
    // 원본은 수학처럼 자산으로 따로 — 문서 본문에는 해시만
    expect(Object.values(saved[0].payload.assets as object)).toHaveLength(1);
    expect(await client.list("extraction")).toEqual([]);
    expect((await client.englishLibrary()).map((item) => item.id)).toEqual([
      store.documentId,
    ]);
    // 다른 기기 · 새 화면에서 고른 영어 작업을 연다(원본까지)
    const fresh = new PrivateStudioSessionStore(
      "owner-a",
      store.documentId,
      undefined,
      new PrivateCloudClient("owner-a", server.transport),
      memoryRecovery(),
      ENGLISH,
    );
    const restored = await fresh.load();
    expect(restored?.data.sources[0].name).toBe("영진고.pdf");
    expect(restored?.data.crops).toHaveLength(1);
    expect(restored?.originals.get("source1")?.size).toBe(
      new Blob(["옛 PDF"]).size,
    );
    // 수학 작업실은 영어 작업을 열지 않는다(반대도 같다)
    const math = new PrivateStudioSessionStore(
      "owner-a",
      store.documentId,
      undefined,
      new PrivateCloudClient("owner-a", server.transport),
      memoryRecovery(),
      { autoResume: false },
    );
    await expect(math.load()).rejects.toThrow("추출한 자료 형식");
  });

  it("③ 해설(크롭의 정답 · `englishSolution`)과 머리 해석(`english.headSolutions`)이 계정 저장 뒤에도 그대로다(2026-12-08)", async () => {
    const server = privateServer();
    const store = new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      undefined,
      new PrivateCloudClient("owner-a", server.transport),
      memoryRecovery(),
      ENGLISH,
    );
    await store.load();
    const englishSolution = {
      kind: "어법",
      translation: "",
      explanation: "따라서 가장 적절한 것은 ③이다.",
      evidence: ["Lions kept away."],
      distractors: [{ mark: "①", reason: "맞다." }],
      vocabulary: [{ term: "fence", meaning: "울타리" }],
      warnings: ['근거를 지문에서 찾지 못했습니다: "x"'],
      basis: '["read"]',
    };
    const headSolutions = {
      "h-1": {
        translation: "머리 해석.",
        vocabulary: [{ term: "torch", meaning: "횃불" }],
        warnings: [],
        basis: '["head"]',
      },
    };
    const work = englishWork();
    const data: StudioSessionData = {
      ...work,
      crops: work.crops.map((crop) => ({
        ...crop,
        answer: "③",
        englishSolution,
      })),
      english: { pages: {}, removed: [], heads: {}, headSolutions },
    };
    await store.save(data, originals());
    const restored = await new PrivateStudioSessionStore(
      "owner-a",
      store.documentId,
      undefined,
      new PrivateCloudClient("owner-a", server.transport),
      memoryRecovery(),
      ENGLISH,
    ).load();
    expect(restored?.data.crops[0]).toMatchObject({
      answer: "③",
      englishSolution,
    });
    expect(restored?.data.english?.headSolutions).toEqual(headSolutions);
  });

  it("이 브라우저의 복구 사본 이름이 수학과 다르다 — 수학 «지금 작업»을 건드리지 않는다", () => {
    expect(studioRecoveryScope("owner-a")).toBe("owner-a");
    expect(studioRecoveryScope("owner-a", "extraction")).toBe("owner-a");
    expect(studioRecoveryScope("owner-a", "englishExtraction")).not.toBe(
      "owner-a",
    );
  });

  it("지운 영어 작업은 영어 복구 사본에서 잊는다", async () => {
    const server = privateServer();
    const recovery = memoryRecovery();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const store = new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      undefined,
      client,
      recovery,
      ENGLISH,
    );
    await store.load();
    await store.save(englishWork(), originals());
    const id = store.documentId!;
    await client.remove(id, 1);
    await forgetPrivateExtraction("owner-a", id, recovery);
    await expect(
      new PrivateStudioSessionStore(
        "owner-a",
        id,
        undefined,
        client,
        recovery,
        ENGLISH,
      ).load(),
    ).rejects.toThrow("삭제한 자료");
  });
});

describe("이 브라우저에만 있던 영어 작업을 한 번 계정으로 옮긴다", () => {
  const legacyWork = () => ({
    data: englishWork("옛 영어 시험지.pdf"),
    originals: originals(),
  });
  const open = (
    server: ReturnType<typeof privateServer>,
    recovery: ReturnType<typeof memoryRecovery>,
    legacy: () => Promise<ReturnType<typeof legacyWork> | null>,
  ) =>
    new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      legacy,
      new PrivateCloudClient("owner-a", server.transport),
      recovery,
      { ...ENGLISH, importLegacyOnce: true },
    );

  it("원본 · 크롭까지 계정 자료 하나로 옮겨 그 작업으로 열고, 다시 들어와도 또 옮기지 않는다", async () => {
    const server = privateServer();
    const recovery = memoryRecovery();
    const legacy = vi.fn(async () => legacyWork());
    const first = open(server, recovery, legacy);
    const restored = await first.load();
    expect(restored?.data.sources[0].name).toBe("옛 영어 시험지.pdf");
    expect(restored?.data.crops).toHaveLength(1);
    const saved = [...server.documents.values()];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: first.documentId,
      kind: "englishExtraction",
      title: "옛 영어 시험지.pdf",
      problemCount: 1,
    });
    expect(server.assets.size).toBe(1);
    // 옮긴 뒤 고친 것은 그 자료에 이어 저장된다
    await first.save({ ...restored!.data, pageNumber: 2 }, restored!.originals);
    expect([...server.documents.values()][0].revision).toBe(2);
    // 새 화면 — 옮긴 표시가 있어 옛 저장소를 다시 읽지도 않고 새 작업으로 시작한다
    const again = open(server, recovery, legacy);
    expect(await again.load()).toBeNull();
    expect(legacy).toHaveBeenCalledTimes(1);
    expect(server.documents.size).toBe(1);
  });

  it("계정 저장이 실패하면 옮김 표시를 남기지 않고, 다시 시도는 같은 자료 하나로 옮긴다", async () => {
    const server = privateServer();
    const recovery = memoryRecovery();
    const legacy = vi.fn(async () => legacyWork());
    server.fail(503);
    await expect(open(server, recovery, legacy).load()).rejects.toThrow();
    expect(server.documents.size).toBe(0);
    server.fail(0);
    const retry = open(server, recovery, legacy);
    expect((await retry.load())?.data.sources[0].name).toBe(
      "옛 영어 시험지.pdf",
    );
    expect(server.documents.size).toBe(1);
    expect(await open(server, recovery, legacy).load()).toBeNull();
    expect(server.documents.size).toBe(1);
  });

  it("옮길 것이 없으면(옛 저장소가 비었다) 자료를 만들지 않고, 옛 저장소를 못 읽으면 다음에 다시 본다", async () => {
    const server = privateServer();
    const recovery = memoryRecovery();
    const empty = vi.fn(async () => null);
    expect(await open(server, recovery, empty).load()).toBeNull();
    expect(server.documents.size).toBe(0);
    const broken = vi.fn(async () => {
      throw new Error("저장된 문제 추출 원본을 읽지 못했습니다.");
    });
    const other = memoryRecovery();
    expect(await open(server, other, broken).load()).toBeNull();
    expect(await open(server, other, broken).load()).toBeNull();
    // 읽지 못한 것은 «옮김»으로 치지 않는다 — 다음에 다시 읽어 본다(옛 저장소는 지우지 않는다)
    expect(broken).toHaveBeenCalledTimes(2);
    expect(server.documents.size).toBe(0);
  });

  it("고른 작업을 열 때는 옛 작업을 옮기지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const seed = new PrivateStudioSessionStore(
      "owner-a",
      undefined,
      undefined,
      client,
      memoryRecovery(),
      ENGLISH,
    );
    await seed.load();
    await seed.save(englishWork("고른 것.pdf"), originals());
    const legacy = vi.fn(async () => legacyWork());
    const chosen = new PrivateStudioSessionStore(
      "owner-a",
      seed.documentId,
      legacy,
      client,
      memoryRecovery(),
      { ...ENGLISH, importLegacyOnce: true },
    );
    expect((await chosen.load())?.data.sources[0].name).toBe("고른 것.pdf");
    expect(legacy).not.toHaveBeenCalled();
    expect(server.documents.size).toBe(1);
  });
});
