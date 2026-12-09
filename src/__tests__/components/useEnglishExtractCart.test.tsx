import { Blob as NodeBlob } from "node:buffer";
import { webcrypto } from "node:crypto";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEnglishExtractCart } from "@/components/unified/useEnglishExtractCart";
import { englishExtractSample } from "../fixtures/englishExtractSheet";
import { privateServer } from "../fixtures/privateCloud";

/**
 * 영어 ④ 의 담은 목록 · 서식을 계정에(2026-12-08 원장님 승인) — 수학 시험지처럼 고칠 때마다 저장하고, 영어
 * «내 시험지»에서 골라 연다. 새 화면은 빈 시험지로 시작한다(수학 `autoResume: false` 와 같다). 대역 서버만 쓴다.
 */
let server: ReturnType<typeof privateServer>;
beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("crypto", webcrypto);
  server = privateServer();
  server.switchAccount("owner-a");
  vi.stubGlobal("fetch", server.transport);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const sheets = () =>
  [...server.documents.values()].filter((item) => item.kind === "englishDraft");

describe("영어 ④ 담은 목록 — 계정 저장", () => {
  it("빈 시험지는 저장하지 않고, 담으면 영어 시험지 하나로 저장 · 고칠 때마다 그 자료에 이어 저장한다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    expect(result.current.saveStatus).toBe("idle");
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(sheets()).toEqual([]);
    act(() => result.current.setSource("en-work"));
    act(() => result.current.add(englishExtractSample()));
    expect(result.current.saveStatus).toBe("saving");
    await waitFor(() => expect(result.current.saveStatus).toBe("saved"));
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0]).toMatchObject({
      id: result.current.documentId,
      title: "영어 시험지",
      problemCount: 4,
      revision: 1,
    });
    expect(sheets()[0].payload.workflow).toEqual({
      source: "extraction",
      step: "output",
      sourceDocumentId: "en-work",
    });
    act(() => result.current.changeTitle("1학기 중간 영어"));
    await waitFor(() => expect(sheets()[0].revision).toBe(2));
    expect(sheets()[0].title).toBe("1학기 중간 영어");
    act(() => result.current.remove(result.current.picked[0]!));
    await waitFor(() => expect(sheets()[0].revision).toBe(3));
    expect(sheets()[0].problemCount).toBe(3);
    // 뺀 기억도 같이 남는다(수학 시험지와 같다)
    expect(sheets()[0].payload.removed).toHaveLength(1);
    expect(result.current.saveStatus).toBe("saved");
  });

  it("영어 «내 시험지»에서 연 시험지는 그 목록 · 서식으로 바뀌고, 다시 저장하지 않은 채 «저장됨»이다", async () => {
    const seed = renderHook(() => useEnglishExtractCart("owner-a"));
    act(() => seed.result.current.add(englishExtractSample()));
    act(() => seed.result.current.changeOptions({ columns: 1 }));
    await waitFor(() => expect(seed.result.current.saveStatus).toBe("saved"));
    const id = seed.result.current.documentId;
    await waitFor(() =>
      expect(sheets()[0].payload.printOptions).toMatchObject({ columns: 1 }),
    );
    const revision = sheets()[0].revision;
    seed.unmount();

    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    expect(result.current.picked).toEqual([]);
    expect(result.current.documentId).not.toBe(id);
    await act(async () => {
      expect(await result.current.open(id)).toBe(true);
    });
    expect(result.current.documentId).toBe(id);
    expect(result.current.picked.map((item) => item.id)).toEqual([
      "sample-3",
      "sample-4",
      "sample-5",
      "sample-19",
    ]);
    expect(result.current.print.options.columns).toBe(1);
    expect(result.current.saveStatus).toBe("saved");
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(sheets()[0].revision).toBe(revision);
    // 연 뒤 고친 것은 그 자료에 이어 저장한다
    act(() => result.current.changeTitle("연 뒤 고친 제목"));
    await waitFor(() => expect(sheets()[0].revision).toBe(revision + 1));
    expect(sheets()).toHaveLength(1);
  });

  it("수학 시험지는 영어 ④ 로 열지 않는다 — 까닭을 던지고 지금 시험지는 그대로", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    act(() => result.current.add(englishExtractSample()));
    await waitFor(() => expect(result.current.saveStatus).toBe("saved"));
    const id = result.current.documentId;
    server.documents.set("owner-a:math-sheet", {
      id: "math-sheet",
      kind: "draft",
      title: "수학 시험지",
      problemCount: 0,
      revision: 1,
      createdAt: "2026-12-08T00:00:00Z",
      updatedAt: "2026-12-08T00:00:00Z",
      payload: { problems: [] },
    });
    await act(async () => {
      await expect(result.current.open("math-sheet")).rejects.toThrow(
        "영어 시험지가 아닙니다",
      );
    });
    expect(result.current.documentId).toBe(id);
    expect(result.current.picked).toHaveLength(4);
  });

  it("학원 계정의 «… 에 저장»이 고른 공개 범위로 저장한다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    act(() => result.current.add(englishExtractSample()));
    await act(async () => {
      expect(
        await result.current.saveNow({
          visibility: "branch",
          sharedBranchId: "branch-a",
        }),
      ).toBe(true);
    });
    expect(sheets()[0]).toMatchObject({
      visibility: "branch",
      sharedBranchId: "branch-a",
    });
    expect(result.current.visibility).toBe("branch");
  });

  it("지금 연 시험지를 내 시험지에서 지우면 빈 새 시험지로 돌아간다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    act(() => result.current.add(englishExtractSample()));
    await waitFor(() => expect(result.current.saveStatus).toBe("saved"));
    const id = result.current.documentId;
    act(() => result.current.forget("someone-else"));
    expect(result.current.documentId).toBe(id);
    act(() => result.current.forget(id));
    expect(result.current.documentId).not.toBe(id);
    expect(result.current.picked).toEqual([]);
    expect(result.current.saveStatus).toBe("idle");
  });

  it("계정 저장이 실패하면 «실패»로 남고 다시 저장하면 이어 간다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    server.fail(503);
    act(() => result.current.add(englishExtractSample()));
    await waitFor(() => expect(result.current.saveStatus).toBe("error"));
    expect(result.current.saveError).toBeTruthy();
    server.fail(0);
    await act(async () => {
      await result.current.saveNow();
    });
    expect(result.current.saveStatus).toBe("saved");
    expect(sheets()).toHaveLength(1);
  });

  it("새 시험지에 담았다 곧바로 다 빼면 자료를 만들지 않고 «저장 중»에 머물지 않는다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart("owner-a"));
    act(() => result.current.add(englishExtractSample()));
    expect(result.current.saveStatus).toBe("saving");
    act(() => result.current.removeAll());
    await waitFor(() => expect(result.current.saveStatus).toBe("idle"));
    expect(sheets()).toEqual([]);
  });

  it("로그인 없는 미리보기는 계정에 보내지 않는다", async () => {
    const { result } = renderHook(() => useEnglishExtractCart());
    act(() => result.current.add(englishExtractSample()));
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(server.transport).not.toHaveBeenCalled();
    expect(result.current.saveStatus).toBe("idle");
  });
});
