/**
 * 영어 «내 시험지»의 듣기 세트 줄(2026-12-09 «모든 담은 시험지들을 각 과목의 내 시험지에서»).
 * 자료은행에서 담아 만든 듣기 시험지 · 영어듣기 세트(`english_listening_set`)를 이미 있는 목록 API 로 읽어 같은 목록에 싣는다.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useListeningLibrarySource } from "@/components/english/listening/useListeningLibrarySource";

import { useTestLibrarySource } from "@/components/unified/useTestLibrarySource";
afterEach(() => vi.unstubAllGlobals());
for (const hook of [useListeningLibrarySource, useTestLibrarySource]) {
  it(
    hook.name + " 첫 응답을 기다리다가 지점을 바꿔도 새 목록을 읽는다",
    async () => {
      const read = vi
        .fn()
        .mockImplementationOnce(() => new Promise(() => {}))
        .mockResolvedValueOnce(
          Response.json({
            data:
              hook === useListeningLibrarySource ? [] : { items: [], total: 0 },
          }),
        );
      vi.stubGlobal("fetch", read);
      const { result, rerender } = renderHook(
        (scope: string) => hook({ scope, active: true, onOpen: vi.fn() }),
        { initialProps: "A" },
      );
      expect(read).toHaveBeenCalledTimes(1);
      rerender("B");
      await act(async () => {});
      expect(read.mock.calls[0][1].signal.aborted).toBe(true);
      expect(read).toHaveBeenCalledTimes(2);
      expect(result.current?.loading).toBe(false);
      expect(result.current?.error).toBeUndefined();
    },
  );
}

const summary = {
  id: "ls-1",
  revision: 2,
  title: "중2 듣기 1회",
  level: "중2",
  groupCount: 20,
  publicationCount: 1,
  updatedAt: "2026-12-05T00:00:00.000Z",
};

describe("useListeningLibrarySource", () => {
  it("다른 지점으로 옮기면 듣기 세트 줄은 새로 읽는다", async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ data: [summary] }))
      .mockResolvedValueOnce(Response.json({ data: [] }));
    vi.stubGlobal("fetch", read);
    const { result, rerender } = renderHook(
      (scope) =>
        useListeningLibrarySource({ active: true, scope, onOpen: vi.fn() }),
      { initialProps: "owner:a" },
    );
    await waitFor(() => expect(result.current?.rows).toHaveLength(1));
    rerender("owner:b");
    expect(result.current?.rows).toEqual([]);
    await waitFor(() => expect(result.current?.loading).toBe(false));
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("보일 때만 목록을 읽고, 줄을 누르면 그 세트를 연다 · 새로고침은 다시 읽는다", async () => {
    const fetchSpy = vi.fn<(url: RequestInfo | URL) => Promise<Response>>(
      async () => Response.json({ data: [summary] }),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const onOpen = vi.fn();
    const { result, rerender } = renderHook(
      ({ active }) => useListeningLibrarySource({ active, onOpen }),
      { initialProps: { active: false } },
    );
    expect(result.current).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
    rerender({ active: true });
    await waitFor(() => expect(result.current?.rows).toHaveLength(1));
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe(
      "/api/english/listening/sets",
    );
    const source = result.current!;
    expect(source.kind).toEqual({ id: "englishListening", label: "듣기 세트" });
    expect(source.rows[0]).toMatchObject({
      key: "ls-1",
      title: "중2 듣기 1회",
      problemCount: 20,
      context: "중2",
    });
    // 요약에 담은 곳이 없다 — 표지를 지어내지 않는다
    expect(source.rows[0].origin).toBeUndefined();
    source.rows[0].onOpen?.();
    expect(onOpen).toHaveBeenCalledWith("ls-1");
    act(() => source.onRefresh());
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
  });

  it("못 읽으면 까닭을 알린다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { error: { code: "X", message: "실패" } },
          { status: 500 },
        ),
      ),
    );
    const { result } = renderHook(() =>
      useListeningLibrarySource({ active: true, onOpen: vi.fn() }),
    );
    await waitFor(() =>
      expect(result.current?.error).toBe(
        "듣기 세트를 불러오지 못했습니다. 새로고침해 주세요.",
      ),
    );
  });
});
