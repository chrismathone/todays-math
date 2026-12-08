/**
 * 순서 바꾸기 공용 셈 — 원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 — 하나로 합쳐».
 *
 * 끄는 자리(① 쪽 순서 · ④ 문제 순서 · ④ 미리보기 · 시험지 만들기 · 총평 블록)가 모두 이 셈 하나를 쓴다:
 * 놓은 자리(반으로 앞 · 뒤) → 틈 → 칸 수, 제자리 틈은 할 일 없음.
 */
import { describe, expect, it } from "vitest";
import {
  dropAt,
  dropBar,
  dropGap,
  dropOffset,
  moveItem,
  reorderKeyStep,
  type ReorderBox,
} from "@/components/reorder/reorderMath";

const r = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

describe("moveItem · dropGap · dropOffset", () => {
  it("moveItem 은 한 항목을 몇 칸 옮기고 사이를 민다 — 제자리 · 범위 밖은 같은 참조", () => {
    const list = ["a", "b", "c", "d"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, -3)).toEqual(["d", "a", "b", "c"]);
    expect(moveItem(list, 1, 0)).toBe(list);
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 3, 1)).toBe(list);
  });
  it("dropGap 은 놓은 틈 — 제 앞 · 제 뒤 틈이면 null", () => {
    expect(dropGap(0, 2, true)).toBe(3);
    expect(dropGap(0, 2, false)).toBe(2);
    expect(dropGap(2, 2, false)).toBeNull();
    expect(dropGap(2, 2, true)).toBeNull();
    expect(dropGap(2, 1, true)).toBeNull();
    expect(dropGap(2, 3, false)).toBeNull();
  });
  it("dropOffset 은 틈까지의 칸 수 — 옮긴 결과가 놓은 자리와 같다", () => {
    const list = ["a", "b", "c", "d", "e"];
    for (let from = 0; from < list.length; from++)
      for (let target = 0; target < list.length; target++)
        for (const after of [false, true]) {
          const offset = dropOffset(from, target, after);
          if (offset === null) {
            expect(dropGap(from, target, after)).toBeNull();
            continue;
          }
          const next = moveItem(list, from, offset);
          expect(next.indexOf(list[from]) - next.indexOf(list[target])).toBe(
            after ? 1 : -1,
          );
        }
  });
});

describe("dropAt — 포인터 자리 → 어느 항목의 앞 · 뒤", () => {
  // 세로 목록: 0(0~30) 1(34~64) 2(68~98), 가로 0~200
  const list: ReorderBox[] = [0, 1, 2].map((index) => ({
    index,
    rect: r(0, index * 34, 200, index * 34 + 30),
  }));
  it("세로 목록은 항목의 위 · 아래 반으로 가른다", () => {
    expect(dropAt(list, 50, 40, "y")).toMatchObject({
      index: 1,
      edge: "before",
    });
    expect(dropAt(list, 50, 60, "y")).toMatchObject({
      index: 1,
      edge: "after",
    });
  });
  it("틈 · 여백은 같은 줄(가로가 겹치는)의 가장 가까운 항목", () => {
    expect(dropAt(list, 50, 32, "y")).toMatchObject({
      index: 0,
      edge: "after",
    });
    expect(dropAt(list, 50, 120, "y")).toMatchObject({
      index: 2,
      edge: "after",
    });
    expect(dropAt(list, 50, -10, "y")).toMatchObject({
      index: 0,
      edge: "before",
    });
    // 같은 줄이 없으면(목록 옆) 놓을 곳이 없다
    expect(dropAt(list, 260, 40, "y")).toBeNull();
  });
  it("가로 띠 · 격자는 왼쪽 · 오른쪽 반으로, 줄 사이 틈은 없다", () => {
    const grid: ReorderBox[] = [
      { index: 0, rect: r(0, 0, 100, 140) },
      { index: 1, rect: r(114, 0, 214, 140) },
      { index: 2, rect: r(0, 154, 100, 294) },
    ];
    expect(dropAt(grid, 130, 50, "x")).toMatchObject({
      index: 1,
      edge: "before",
    });
    expect(dropAt(grid, 200, 50, "x")).toMatchObject({
      index: 1,
      edge: "after",
    });
    expect(dropAt(grid, 107, 50, "x")).toMatchObject({
      index: 0,
      edge: "after",
    });
    expect(dropAt(grid, 50, 147, "x")).toBeNull();
  });
  it("쪼개진 항목은 첫 조각이 «앞», 뒷 조각이 «뒤»", () => {
    const pieces: ReorderBox[] = [
      { index: 0, rect: r(0, 0, 100, 50) },
      { index: 1, rect: r(0, 60, 100, 200), first: true, last: false },
      { index: 1, rect: r(120, 0, 220, 80), first: false, last: true },
      { index: 2, rect: r(120, 90, 220, 150) },
    ];
    expect(dropAt(pieces, 50, 190, "y")).toMatchObject({
      index: 1,
      edge: "before",
    });
    expect(dropAt(pieces, 150, 5, "y")).toMatchObject({
      index: 1,
      edge: "after",
    });
  });
});

describe("dropBar — 놓을 자리 막대(① «쪽 순서»의 꼴: 4px · 틈 가운데)", () => {
  it("세로 목록은 위 · 아래 틈의 가운데에 가로 막대, 양 끝 4px 안으로", () => {
    const list: ReorderBox[] = [
      { index: 0, rect: r(0, 0, 200, 30) },
      { index: 1, rect: r(0, 34, 200, 64) },
    ];
    expect(dropBar(list, 1, "before", "y")).toEqual(r(4, 30, 196, 34));
    // 아래 이웃이 없으면 반대쪽 틈만큼 띄운다
    expect(dropBar(list, 1, "after", "y")).toEqual(r(4, 64, 196, 68));
  });
  it("가로 격자는 왼쪽 · 오른쪽 틈의 가운데에 세로 막대", () => {
    const grid: ReorderBox[] = [
      { index: 0, rect: r(0, 0, 100, 140) },
      { index: 1, rect: r(114, 0, 214, 140) },
    ];
    expect(dropBar(grid, 1, "before", "x")).toEqual(r(105, 4, 109, 136));
    expect(dropBar(grid, 0, "before", "x")).toEqual(r(-9, 4, -5, 136));
  });
  it("쪼개진 항목은 첫 조각 위 · 마지막 조각 아래", () => {
    const pieces: ReorderBox[] = [
      { index: 1, rect: r(0, 60, 100, 200), first: true, last: false },
      { index: 1, rect: r(120, 0, 220, 80), first: false, last: true },
    ];
    expect(dropBar(pieces, 1, "before", "y")).toEqual(r(4, 58, 96, 62));
    expect(dropBar(pieces, 1, "after", "y")).toEqual(r(124, 78, 216, 82));
  });
});

describe("reorderKeyStep — 키보드는 한 꼴: Alt+방향키 한 칸", () => {
  const key = (key: string, extra: Record<string, unknown> = {}) => ({
    key,
    altKey: true,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...extra,
  });
  it("목록은 Alt+↑ ↓, 가로 띠는 Alt+← →", () => {
    expect(reorderKeyStep(key("ArrowUp"), "y")).toBe(-1);
    expect(reorderKeyStep(key("ArrowDown"), "y")).toBe(1);
    expect(reorderKeyStep(key("ArrowLeft"), "x")).toBe(-1);
    expect(reorderKeyStep(key("ArrowRight"), "x")).toBe(1);
    expect(reorderKeyStep(key("ArrowLeft"), "y")).toBeNull();
    expect(reorderKeyStep(key("ArrowUp"), "x")).toBeNull();
  });
  it("Alt 없음 · 다른 조합키 · 글자 조합 중이면 null", () => {
    expect(reorderKeyStep(key("ArrowDown", { altKey: false }), "y")).toBeNull();
    expect(reorderKeyStep(key("ArrowDown", { ctrlKey: true }), "y")).toBeNull();
    expect(reorderKeyStep(key("ArrowDown", { shiftKey: true }), "y")).toBeNull();
    expect(reorderKeyStep(key("ArrowDown", { isComposing: true }), "y")).toBeNull();
    expect(
      reorderKeyStep(key("ArrowDown", { nativeEvent: { isComposing: true } }), "y"),
    ).toBeNull();
    expect(reorderKeyStep(key(" "), "y")).toBeNull();
  });
});
