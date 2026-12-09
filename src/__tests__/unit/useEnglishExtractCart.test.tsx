/**
 * 영어 «문제 추출»의 담은 목록(④ — 2026-12-08) — 셸이 수학 시험지와 **따로** 둔다. 규칙은 수학 담은 목록과 같은 함수
 * (`studioCart.ts` — 같은 id 는 제자리에서 갈기 · 뺀 자리 기억 · 다시 담기 · 모두 빼기 · 쪽 빼기)를 쓴다.
 */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useEnglishExtractCart } from "@/components/unified/useEnglishExtractCart";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

describe("영어 담은 목록", () => {
  it("담기는 뒤에 붙이고 같은 문항은 제자리에서 간다 · 빼면 자리를 기억해 다시 담기가 그 자리로 돌린다", () => {
    const [three, four, five, nineteen] = englishExtractSample();
    const { result } = renderHook(() => useEnglishExtractCart());
    act(() => result.current.add([three!, four!, five!]));
    act(() =>
      result.current.add([{ ...four!, sourceLabel: "새 판" }, nineteen!]),
    );
    expect(result.current.picked.map((problem) => problem.id)).toEqual([
      "sample-3",
      "sample-4",
      "sample-5",
      "sample-19",
    ]);
    expect(result.current.picked[1]!.sourceLabel).toBe("새 판");

    act(() => result.current.remove(four!));
    expect(result.current.picked.map((problem) => problem.id)).toEqual([
      "sample-3",
      "sample-5",
      "sample-19",
    ]);
    expect(result.current.removed.map((item) => item.problem.id)).toEqual([
      "sample-4",
    ]);
    act(() => result.current.restore(four!));
    expect(result.current.picked.map((problem) => problem.id)).toEqual([
      "sample-3",
      "sample-4",
      "sample-5",
      "sample-19",
    ]);
    expect(result.current.removed).toEqual([]);
  });

  it("모두 빼기 · 차례 바꾸기 · 쪽을 빼면 그 쪽 문항이 빠진다", () => {
    const sample = englishExtractSample();
    const { result } = renderHook(() => useEnglishExtractCart());
    act(() => result.current.add(sample));
    act(() => result.current.reorder([...sample].reverse()));
    expect(result.current.picked[0]!.id).toBe("sample-19");
    act(() =>
      result.current.pageOrderChange(
        [
          { sourceId: "sample", page: 1, out: false },
          { sourceId: "sample", page: 2, out: true },
        ],
        [],
      ),
    );
    expect(result.current.picked.map((problem) => problem.id)).not.toContain(
      "sample-19",
    );
    act(() => result.current.removeAll());
    expect(result.current.picked).toEqual([]);
    expect(result.current.removed).toHaveLength(4);
  });
});
