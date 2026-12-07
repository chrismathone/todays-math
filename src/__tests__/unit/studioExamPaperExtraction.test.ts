import { Blob as NodeBlob } from "node:buffer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PrivateStudioSessionStore,
  forgetPrivateExtraction,
} from "@/components/unified/privateStudioSessionStore";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { examPaperExtractionId } from "@/lib/exam-analysis/studioBridge";
import {
  memoryRecovery,
  privateServer,
  sessionData,
} from "../fixtures/privateCloud";

/**
 * 기출분석 시험지 → [문제 추출로 열기] — 시험지마다 정해진 자료 id(`exam-{시험지 id}`)를 연다.
 * 그 자료가 아직 없으면(처음 누름 · 내 시험지에서 지운 뒤) 그 id 로 새 «추출한 자료»를 시작한다(`createIfMissing`).
 * 있으면 전에 만든 자료를 그대로 연다 — 새 작업을 매번 만들지 않는다.
 */
const paperId = "cmb1x2y3z0000abcd1234efgh";
const documentId = examPaperExtractionId(paperId)!;
const sample = () => ({
  ...sessionData(),
  sources: [
    { id: "source1", name: "시험지", kind: "sample" as const, pages: 1 },
  ],
});

beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(
  client: PrivateCloudClient,
  recovery: ReturnType<typeof memoryRecovery>,
  createIfMissing = true,
) {
  return new PrivateStudioSessionStore(
    "owner-a",
    documentId,
    undefined,
    client,
    recovery,
    { autoResume: false, createIfMissing },
  );
}

describe("시험지에서 연 추출 자료 — 없으면 그 id 로 새로", () => {
  it("처음 누르면 빈 작업으로 열고, 첫 저장이 그 id 로 자료를 만든다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    const store = open(client, recovery);
    expect(await store.load()).toBeNull();
    expect(store.documentId).toBe(documentId);
    await store.save(sample(), new Map());
    const saved = server.documents.get(`owner-a:${documentId}`);
    expect(saved?.kind).toBe("extraction");
    expect(saved?.revision).toBe(1);
    expect(await recovery.get("current")).toEqual({ id: documentId });
    client.dispose();
  });

  it("다시 누르면 전에 만든 자료를 연다 — 새 자료를 만들지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    const first = open(client, recovery);
    await first.load();
    await first.save(sample(), new Map());
    const again = open(client, memoryRecovery());
    expect((await again.load())?.data).toEqual(sample());
    expect(again.documentId).toBe(documentId);
    await again.save({ ...sample(), step: "review" }, new Map());
    expect(server.documents.size).toBe(1);
    expect(server.documents.get(`owner-a:${documentId}`)?.revision).toBe(2);
    client.dispose();
  });

  it("내 시험지에서 지운 뒤 다시 누르면 같은 id 로 새로 시작한다 — 지운 표시가 저장을 막지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    const first = open(client, recovery);
    await first.load();
    await first.save(sample(), new Map());
    server.documents.delete(`owner-a:${documentId}`);
    await forgetPrivateExtraction("owner-a", documentId, recovery);

    const again = open(client, recovery);
    expect(await again.load()).toBeNull();
    expect(again.documentId).toBe(documentId);
    await again.save({ ...sample(), step: "review" }, new Map());
    expect(server.documents.get(`owner-a:${documentId}`)?.revision).toBe(1);
    expect(
      server.documents.get(`owner-a:${documentId}`)?.payload,
    ).toMatchObject({ data: { step: "review" } });
    client.dispose();
  });

  it("지운 표시가 남았어도 서버에 자료가 있으면(다른 기기에서 다시 만든 것) 그 자료를 연다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    const elsewhere = open(client, memoryRecovery());
    await elsewhere.load();
    await elsewhere.save(sample(), new Map());
    await forgetPrivateExtraction("owner-a", documentId, recovery);
    const store = open(client, recovery);
    expect((await store.load())?.data).toEqual(sample());
    client.dispose();
  });

  it("지운 자료의 이 브라우저 사본(보내지 못한 것)은 되살리지 않는다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    await recovery.put(documentId, {
      id: documentId,
      revision: 3,
      pending: true,
      title: "지운 자료",
      assets: {},
      data: sample(),
      originals: new Map(),
    });
    await forgetPrivateExtraction("owner-a", documentId, recovery);
    const store = open(client, recovery);
    expect(await store.load()).toBeNull();
    // 다음 판도 옛 사본을 읽지 않는다.
    expect(await open(client, recovery).load()).toBeNull();
    client.dispose();
  });

  it("보내지 못한 이 브라우저 사본이 있으면(지우지 않았으면) 그것을 이어 간다", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const recovery = memoryRecovery();
    const pending = {
      id: documentId,
      revision: null,
      pending: true,
      title: "시험지",
      assets: {},
      data: sample(),
      originals: new Map(),
    };
    await recovery.put(documentId, pending);
    const store = open(client, recovery);
    expect((await store.load())?.data).toEqual(sample());
    await store.save({ ...sample(), step: "review" }, new Map());
    expect(server.documents.get(`owner-a:${documentId}`)?.revision).toBe(1);
    client.dispose();
  });

  it("이 표시 없이 고른 자료가 없으면 지금처럼 알린다 — 다른 길의 동작은 그대로", async () => {
    const server = privateServer();
    const client = new PrivateCloudClient("owner-a", server.transport);
    const store = open(client, memoryRecovery(), false);
    await expect(store.load()).rejects.toMatchObject({ status: 404 });
    const recovery = memoryRecovery();
    await forgetPrivateExtraction("owner-a", documentId, recovery);
    await expect(open(client, recovery, false).load()).rejects.toThrow(
      "삭제한 자료입니다",
    );
    client.dispose();
  });
});
