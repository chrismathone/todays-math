/**
 * 순서 바꾸기 공용 셈 — 원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 — 하나로 합쳐».
 *
 * 끄는 자리마다 따로 두지 않는다. ① «쪽 순서» · ④ «문제 순서» 목록 · ④ 미리보기 · 시험지 만들기 · 총평 블록이
 * 모두 이 함수들로 «놓은 자리 → 몇 칸»을 셈한다(끄는 장치는 `useReorder`).
 *
 * - 놓은 자리는 항목의 반으로 앞 · 뒤를 가른다(세로 목록은 위 · 아래, 가로 띠 · 격자는 왼쪽 · 오른쪽).
 * - 제 앞 · 제 뒤 틈은 할 일이 없다 — 놓을 자리도 그리지 않는다.
 * - 옮기기는 사이 항목을 한 칸씩 민다(맞바꾸지 않는다).
 */

export type ReorderAxis = "x" | "y";
export type ReorderEdge = "before" | "after";
export type ReorderRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
/** 항목 하나의 상자. 쪼개져 여러 쪽에 걸친 항목은 조각마다 한 상자 — 첫 조각 `first`, 마지막 조각 `last`. */
export type ReorderBox = {
  index: number;
  rect: ReorderRect;
  first?: boolean;
  last?: boolean;
};

/**
 * `index` 의 항목을 `offset` 칸 옮긴다. 사이 항목은 한 칸씩 밀린다. ±1 이면 이웃과 맞바꾸기와 같다.
 * 제자리 · 범위 밖이면 받은 목록을 그대로 돌려준다(같은 참조 — 바뀐 것이 없다).
 */
export function moveItem<T>(
  list: readonly T[],
  index: number,
  offset: number,
): T[] {
  const to = index + offset;
  if (
    offset === 0 ||
    index < 0 ||
    index >= list.length ||
    to < 0 ||
    to >= list.length
  )
    return list as T[];
  const next = [...list];
  const [moving] = next.splice(index, 1);
  next.splice(to, 0, moving);
  return next;
}

/** `from` 을 `target` 의 앞(`after` 거짓) · 뒤에 놓을 때의 틈(0 = 맨 앞). 제 앞 · 제 뒤 틈이면 `null`. */
export function dropGap(
  from: number,
  target: number,
  after: boolean,
): number | null {
  const gap = after ? target + 1 : target;
  return gap === from || gap === from + 1 ? null : gap;
}

/** 틈 → 옮긴 뒤의 자리. */
export function gapIndex(from: number, gap: number) {
  return gap > from ? gap - 1 : gap;
}

/** 끌어 놓은 자리 → `moveItem` 에 넘길 칸 수. 제자리면 `null`. */
export function dropOffset(
  from: number,
  target: number,
  after: boolean,
): number | null {
  const gap = dropGap(from, target, after);
  return gap === null ? null : gapIndex(from, gap) - from;
}

const span = (rect: ReorderRect, axis: ReorderAxis) =>
  axis === "y" ? [rect.top, rect.bottom] : [rect.left, rect.right];
const cross = (rect: ReorderRect, axis: ReorderAxis) =>
  span(rect, axis === "y" ? "x" : "y");

function edgeOf(box: ReorderBox, at: number, axis: ReorderAxis): ReorderEdge {
  const first = box.first ?? true;
  const last = box.last ?? true;
  if (first && !last) return "before";
  if (last && !first) return "after";
  const [start, end] = span(box.rect, axis);
  return at < (start + end) / 2 ? "before" : "after";
}

/**
 * 포인터 자리 → 어느 항목의 앞 · 뒤인가. 항목 위면 그 항목의 반으로, 틈 · 여백이면 같은 줄(가로로 겹치는 —
 * 가로 띠면 세로로 겹치는) 가장 가까운 항목으로. 같은 줄이 없으면 `null`. 쪼개진 항목은 첫 조각이 «앞», 뒷 조각이 «뒤».
 */
export function dropAt(
  boxes: readonly ReorderBox[],
  x: number,
  y: number,
  axis: ReorderAxis,
): { index: number; edge: ReorderEdge; box: ReorderBox } | null {
  const at = axis === "y" ? y : x;
  const across = axis === "y" ? x : y;
  const hit = boxes.find(
    ({ rect }) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
  );
  if (hit) return { index: hit.index, edge: edgeOf(hit, at, axis), box: hit };
  let near: { box: ReorderBox; distance: number } | null = null;
  for (const box of boxes) {
    const [crossStart, crossEnd] = cross(box.rect, axis);
    if (across < crossStart || across > crossEnd) continue;
    const [start, end] = span(box.rect, axis);
    const distance = at < start ? start - at : at - end;
    if (!near || distance < near.distance) near = { box, distance };
  }
  if (!near) return null;
  const { box } = near;
  const [start] = span(box.rect, axis);
  const first = box.first ?? true;
  const last = box.last ?? true;
  const edge: ReorderEdge =
    first && last ? (at < start ? "before" : "after") : first ? "before" : "after";
  return { index: box.index, edge, box };
}

/** 막대를 틈 가운데에 세울 때 «틈»으로 볼 가장 큰 거리 — 지면의 넓은 여백은 틈이 아니라 막대를 가장자리에 둔다. */
const MAX_GAP = 32;
const BAR = 4;
const INSET = 4;

/**
 * 놓을 자리 막대의 상자(화면 좌표) — ① «쪽 순서»의 꼴: 4px 막대를 그 항목과 이웃의 틈 가운데에, 양 끝은 4px 안으로.
 * 이웃이 없으면 반대쪽 틈만큼 띄운다(첫 카드의 왼쪽 막대가 오른쪽 틈과 같은 거리에 선다).
 * 쪼개진 항목은 «앞»이면 첫 조각, «뒤»면 마지막 조각에 선다.
 */
export function dropBar(
  boxes: readonly ReorderBox[],
  index: number,
  edge: ReorderEdge,
  axis: ReorderAxis,
): ReorderRect | null {
  const pieces = boxes.filter((box) => box.index === index);
  if (!pieces.length) return null;
  const box = edge === "before" ? pieces[0] : pieces[pieces.length - 1];
  const [start, end] = span(box.rect, axis);
  const [crossStart, crossEnd] = cross(box.rect, axis);
  const lane = boxes.filter((other) => {
    if (other.index === index) return false;
    const [otherStart, otherEnd] = cross(other.rect, axis);
    return otherStart < crossEnd && otherEnd > crossStart;
  });
  const gapBefore = Math.min(
    Infinity,
    ...lane
      .map((other) => start - span(other.rect, axis)[1])
      .filter((gap) => gap >= -1),
  );
  const gapAfter = Math.min(
    Infinity,
    ...lane
      .map((other) => span(other.rect, axis)[0] - end)
      .filter((gap) => gap >= -1),
  );
  const near = (gap: number) => gap >= -1 && gap <= MAX_GAP;
  const [own, other] =
    edge === "before" ? [gapBefore, gapAfter] : [gapAfter, gapBefore];
  const gap = Math.max(0, near(own) ? own : near(other) ? other : 0);
  const center = edge === "before" ? start - gap / 2 : end + gap / 2;
  const inset = crossEnd - crossStart > INSET * 4 ? INSET : 0;
  const along = [center - BAR / 2, center + BAR / 2];
  const sides = [crossStart + inset, crossEnd - inset];
  return axis === "y"
    ? { left: sides[0], top: along[0], right: sides[1], bottom: along[1] }
    : { left: along[0], top: sides[0], right: along[1], bottom: sides[1] };
}

type KeyLike = {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: { isComposing?: boolean };
};

/** 키보드는 한 꼴 — 손잡이(또는 항목)에서 Alt+방향키로 한 칸. 목록은 ↑ ↓, 가로 띠는 ← →. 아니면 `null`. */
export function reorderKeyStep(
  event: KeyLike,
  axis: ReorderAxis,
): -1 | 1 | null {
  if (
    !event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing ||
    event.nativeEvent?.isComposing ||
    event.keyCode === 229
  )
    return null;
  const [back, forward] =
    axis === "y" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
  return event.key === back ? -1 : event.key === forward ? 1 : null;
}
