/**
 * 쪽 인식이 준 문제 영역을 «이웃 문항을 삼킬 수 없는 쪽»으로만 넓힌다 — 원장님 2026-12-04 «16번».
 *
 * 왼쪽 단의 마지막 문제(16번)는 아래에 경계가 될 문제가 없어 모델 영역이 «④ 11»에서 끝났고 «⑤ 12»가
 * 잘렸다. 오른쪽 끝 글자(«f(x)에»)도 살짝 잘렸다. 모델을 다시 부르지 않고 크롭 전에 고친다.
 *
 * 규칙(좌표는 쪽 전체 0~1000):
 * 1. 아래 — 같은 가로 범위에서 이 영역보다 아래에 시작하는 다른 영역이 하나도 없을 때(단의 마지막 문제)만.
 *    영역 아래 끝에서 잉크가 이어지는 데까지(빈 줄이 `BLANK_Y` 넘게 이어지면 멈춤) 넓히고,
 *    `PAGE_CONTENT_BOTTOM`(쪽 아래 6% — 쪽 번호·꼬리말 자리)을 넘지 않는다.
 * 2. 옆 — 두 단 지면(양쪽 단에 영역이 있음)에서 단 사이 홈 쪽 끝만. 잘린 글자의 잉크가 이어지는 데까지,
 *    홈의 가운데와 옆 단 영역의 가장 가까운 끝(−`GAP`) 앞에서 멈춘다. 한 단 지면 · 가로 전체 영역은 옆으로 안 넓힌다.
 * 3. 넓힌 영역이 다른 영역(새로 찾은 것 · 이미 있는 크롭)과 원래보다 더 겹치게 되면 원래 영역으로 되돌린다.
 * 4. `fixed`(이미 있는 크롭 — 원장님이 고친 영역 포함)는 바꾸지 않고 장애물로만 쓴다.
 * 5. 잉크를 못 읽으면(`ink: null`) 아무것도 넓히지 않는다 — 넓힐 근거가 없다.
 */
export interface PageBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 쪽 좌표(0~1000) 사각형 [x0,x1)×[y0,y1) 안에 어두운 잉크가 있는가. */
export type InkProbe = (
  x0: number,
  x1: number,
  y0: number,
  y1: number,
) => boolean;

/** 이 아래는 쪽 번호·꼬리말 자리 — 아래로 넓혀도 여기를 넘지 않는다. */
export const PAGE_CONTENT_BOTTOM = 940;
const GAP = 5;
const BLANK_Y = 30;
const PAD_Y = 6;
const BLANK_X = 8;
const PAD_X = 3;
const CENTER = 500;
const FULL_SPAN = 50;

const right = (b: PageBox) => b.left + b.width;
const bottom = (b: PageBox) => b.top + b.height;
const fromEdges = (l: number, t: number, r: number, btm: number): PageBox => ({
  left: l,
  top: t,
  width: r - l,
  height: btm - t,
});
const intersection = (a: PageBox, b: PageBox) =>
  Math.max(0, Math.min(right(a), right(b)) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(bottom(a), bottom(b)) - Math.max(a.top, b.top));
const valid = (b: PageBox | null | undefined): b is PageBox =>
  !!b &&
  [b.left, b.top, b.width, b.height].every(Number.isFinite) &&
  b.width > 0 &&
  b.height > 0;

type Column = "left" | "right" | "full";
const columnOf = (b: PageBox): Column =>
  b.left < CENTER - FULL_SPAN && right(b) > CENTER + FULL_SPAN
    ? "full"
    : b.left + b.width / 2 < CENTER
      ? "left"
      : "right";

/** start 에서 한 칸씩 limit 쪽으로 — 잉크가 이어진 마지막 자리(없으면 start). */
function inkRun(
  start: number,
  limit: number,
  blank: number,
  hasInk: (at: number) => boolean,
): number {
  const step = limit >= start ? 1 : -1;
  let last = start;
  for (let at = start; step > 0 ? at < limit : at > limit; at += step) {
    const probe = step > 0 ? at : at - 1;
    if (hasInk(probe)) last = step > 0 ? probe + 1 : probe;
    else if (Math.abs(at + step - last) >= blank) break;
  }
  return last;
}

export function growPageBoxes(
  boxes: PageBox[],
  options: { ink: InkProbe | null; fixed?: PageBox[] },
): PageBox[] {
  const { ink } = options;
  if (!ink) return boxes;
  const fixed = (options.fixed ?? []).filter(valid);
  const all = [...boxes.filter(valid), ...fixed];

  // 두 단 지면의 홈: 왼쪽 단 영역의 가장 오른쪽 끝과 오른쪽 단 영역의 가장 왼쪽 끝 사이.
  const lefts = all.filter((b) => columnOf(b) === "left");
  const rights = all.filter((b) => columnOf(b) === "right");
  const gutter =
    lefts.length && rights.length
      ? {
          leftMax: Math.max(...lefts.map(right)),
          rightMin: Math.min(...rights.map((b) => b.left)),
        }
      : null;
  const usableGutter =
    gutter && gutter.rightMin - gutter.leftMax >= 2 * GAP ? gutter : null;

  const result = [...boxes];
  boxes.forEach((original, index) => {
    if (!valid(original)) return;
    const others = [
      ...result.filter((b, i) => i !== index && valid(b)),
      ...fixed,
    ];
    let l = original.left;
    const t = original.top;
    let r = right(original);
    let btm = bottom(original);

    // 1. 아래 — 단의 마지막 문제만
    const below = others.some((o) => o.left < r && right(o) > l && o.top > t);
    if (!below && btm < PAGE_CONTENT_BOTTOM) {
      const last = inkRun(btm, PAGE_CONTENT_BOTTOM, BLANK_Y, (y) =>
        ink(l, r, y, y + 1),
      );
      if (last > btm) btm = Math.min(PAGE_CONTENT_BOTTOM, last + PAD_Y);
    }

    // 2. 옆 — 두 단 지면의 홈 쪽 끝만
    const column = columnOf(original);
    if (usableGutter && column !== "full") {
      const mid = (usableGutter.leftMax + usableGutter.rightMin) / 2;
      if (column === "left") {
        const limit = Math.min(mid - 2, usableGutter.rightMin - GAP);
        if (limit > r) {
          const last = inkRun(r, limit, BLANK_X, (x) => ink(x, x + 1, t, btm));
          if (last > r) r = Math.min(limit, last + PAD_X);
        }
      } else {
        const limit = Math.max(mid + 2, usableGutter.leftMax + GAP);
        if (limit < l) {
          const last = inkRun(l, limit, BLANK_X, (x) => ink(x, x + 1, t, btm));
          if (last < l) l = Math.max(limit, last - PAD_X);
        }
      }
    }

    const grown = fromEdges(l, t, r, btm);
    // 3. 원래보다 더 겹치게 되면 되돌린다
    const crosses = others.some(
      (o) => intersection(grown, o) > intersection(original, o),
    );
    result[index] = crosses ? original : grown;
  });
  return result;
}

/**
 * 어두운 정도(0=검정 · 255=흰색)를 한 칸에 하나씩 담은 쪽 그림에서 `InkProbe` 를 만든다.
 * 문턱은 크롭 잉크 검사(`ocrCropQuality.ts`)와 같은 128.
 */
export function inkProbeFromGrey(
  grey: ArrayLike<number>,
  width: number,
  height: number,
  stride = 1,
): InkProbe {
  const span = (a: number, b: number, size: number) => {
    const from = Math.max(0, Math.min(size - 1, Math.floor((a * size) / 1000)));
    const to = Math.max(from + 1, Math.min(size, Math.ceil((b * size) / 1000)));
    return [from, to] as const;
  };
  return (x0, x1, y0, y1) => {
    const [xa, xb] = span(x0, x1, width);
    const [ya, yb] = span(y0, y1, height);
    for (let y = ya; y < yb; y++)
      for (let x = xa; x < xb; x++)
        if (grey[(y * width + x) * stride] < 128) return true;
    return false;
  };
}
