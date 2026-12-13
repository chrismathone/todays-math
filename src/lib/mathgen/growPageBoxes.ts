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
 * 6. 쪽 아래 꼬리말 가로줄(원장님 2026-12-13 — 경명여고 폰 사진에서 3번 칸이 «2026학년도 … 경명여자고등학교»까지
 *    내려갔다): 쪽 높이 60% 아래에서 **쪽 폭**의 70% 넘게 가로지르는 줄. 한 단 안의 수직선 · 그래프 축은 쪽 폭에
 *    못 미쳐 걸리지 않는다. 그 줄 아래에서 시작하는 영역이 있으면 문항 사이 구분선이라 꼬리말로 보지 않는다.
 *    찾으면 아래로 넓혀도 그 줄을 넘지 않고, 줄을 넘어 내려온 영역은 줄에서 끊어 줄 위 마지막 잉크까지 걷는다.
 * 7. 손글씨(원장님 2026-12-13 «손글씨를 더 배제 · 본문까지 배제하지는 말고»): 아래로 넓힐 때는 `printInk`
 *    (색 잉크 — 볼펜 · 빨간펜을 뺀 것)만 근거로 쓰고, 보기 다섯이 다 읽힌 문제(`settled`)는 아래로 넓히지 않는다.
 *    줄여 걷는 일(6)은 모든 잉크(`ink`)로 잰다 — 색 인쇄 본문을 자르지 않는다.
 * 8. 넓힘은 «잘린 한두 줄»을 살리는 일이다(원장님 2026-12-13 «손글씨와 원본글씨를 구분 못한다» — 서술형 2 의
 *    연필 풀이가 쪽 아래까지 끌려왔다). 연필은 검은 잉크라 7 로 못 거른다 — 아래 잉크가 `GROW_MAX_Y` 넘게 이어지면
 *    잘린 인쇄 줄이 아니라 그 아래 풀이 · 낙서 덩어리로 보고 넓히지 않는다.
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
/** 아래로 넓힐 수 있는 최대 — 쪽 높이의 6%(인쇄 두세 줄). 이보다 길게 이어지는 잉크는 손글씨 덩어리(8) */
export const GROW_MAX_Y = 60;
const PAD_Y = 6;
const BLANK_X = 8;
const PAD_X = 3;
const CENTER = 500;
const FULL_SPAN = 50;
/** 꼬리말 줄을 찾는 쪽 아래 범위 · 쪽 폭 덮음 · 기울어진 사진을 견디는 띠 두께 · 줄 위 빈 띠 */
const RULE_FROM = 600;
const RULE_COVER = 0.7;
const RULE_BAND = 8;
const RULE_CLEAR = { from: 14, to: 6, cover: 0.1 };
const RULE_STEP = 2;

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

/** 쪽 폭 [20, 980) 가운데 y 띠에 잉크가 있는 비율 */
function pageCover(ink: InkProbe, y0: number, y1: number) {
  let hit = 0;
  let total = 0;
  for (let x = 20; x < 980; x += RULE_STEP) {
    total++;
    if (ink(x, x + RULE_STEP, y0, y1)) hit++;
  }
  return hit / total;
}

/**
 * 쪽 아래 꼬리말 위의 가로줄 y — 없으면 null(6). 줄 위가 비어 있어야 한다(표의 아랫선 · 글줄과 가른다).
 * 줄 아래에서 시작하는 영역이 있으면 문항 사이 구분선이다.
 */
export function footerRuleY(ink: InkProbe, boxes: PageBox[]): number | null {
  for (let y = RULE_FROM; y < 1000 - RULE_BAND; y++) {
    if (pageCover(ink, y, y + RULE_BAND) < RULE_COVER) continue;
    // 첫 덮인 띠의 위쪽 끝 — 띠 안에서 줄이 처음 걸리는 행
    let top = y;
    while (top < y + RULE_BAND && pageCover(ink, top, top + 1) < 0.05) top++;
    const clear =
      pageCover(ink, top - RULE_CLEAR.from, top - RULE_CLEAR.to) <=
      RULE_CLEAR.cover;
    if (!clear) {
      y += RULE_BAND;
      continue;
    }
    if (boxes.some((b) => b.top >= top)) return null;
    return top;
  }
  return null;
}

export function growPageBoxes(
  boxes: PageBox[],
  options: {
    ink: InkProbe | null;
    /** 손글씨(색 잉크)를 뺀 잉크 — 아래로 넓힐 근거(7). 없으면 `ink` */
    printInk?: InkProbe | null;
    /** 아래로 넓히지 않을 영역(보기 다섯이 다 읽힌 객관식 — 7) */
    settled?: readonly boolean[];
    fixed?: PageBox[];
  },
): PageBox[] {
  const { ink } = options;
  if (!ink) return boxes;
  const growInk = options.printInk ?? ink;
  const fixed = (options.fixed ?? []).filter(valid);
  const all = [...boxes.filter(valid), ...fixed];
  const rule = footerRuleY(ink, all);
  const floor =
    rule === null ? PAGE_CONTENT_BOTTOM : Math.min(PAGE_CONTENT_BOTTOM, rule);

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

    // 6. 꼬리말 줄을 넘어 내려온 영역 — 줄에서 끊고 줄 위 마지막 잉크(모든 잉크)까지 걷는다
    if (rule !== null && t < rule && btm > rule) {
      let last = t;
      for (let y = rule - 1; y > t; y--)
        if (ink(l, r, y, y + 1)) {
          last = y + 1;
          break;
        }
      btm = last > t ? Math.min(rule, last + PAD_Y) : rule;
    }

    // 1. 아래 — 단의 마지막 문제만(보기 다섯이 다 읽힌 문제는 넓히지 않는다 — 7)
    const below = others.some((o) => o.left < r && right(o) > l && o.top > t);
    if (!below && !options.settled?.[index] && btm < floor) {
      const last = inkRun(btm, floor, BLANK_Y, (y) => growInk(l, r, y, y + 1));
      if (last > btm && last - btm <= GROW_MAX_Y)
        btm = Math.min(floor, last + PAD_Y);
    }

    // 2. 옆 — 두 단 지면의 홈 쪽 끝만
    const column = columnOf(original);
    if (usableGutter && column !== "full") {
      const mid = (usableGutter.leftMax + usableGutter.rightMin) / 2;
      if (column === "left") {
        const limit = Math.min(mid - 2, usableGutter.rightMin - GAP);
        if (limit > r) {
          const last = inkRun(r, limit, BLANK_X, (x) =>
            growInk(x, x + 1, t, btm),
          );
          if (last > r) r = Math.min(limit, last + PAD_X);
        }
      } else {
        const limit = Math.max(mid + 2, usableGutter.leftMax + GAP);
        if (limit < l) {
          const last = inkRun(l, limit, BLANK_X, (x) =>
            growInk(x, x + 1, t, btm),
          );
          if (last < l) l = Math.max(limit, last - PAD_X);
        }
      }
    }

    const grown = fromEdges(l, t, r, btm);
    // 3. 원래보다 더 겹치게 되면 되돌린다(꼬리말에서 끊은 것은 겹침을 늘리지 않는다)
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

/**
 * 사진 쪽의 잉크 탐침 — 그림자 · 고르지 않은 조명을 견딘다(원장님 2026-12-13). 칸마다 둘레(긴 변의 1/40 반경)의
 * 평균 밝기에 견주어 그 절반보다 어두우면 잉크다(밝기 문턱을 둘레에 견준다 — 20번 문서 2026-11-25).
 * 흰 스캔에서는 고정 문턱 128 과 거의 같다. `chroma`(칸마다 채도 0~255)를 주면 채도 높은 칸(볼펜 · 빨간펜 손글씨)을
 * 잉크에서 뺀다 — 시험지 인쇄는 검정 · 회색이다.
 */
export function inkProbeFromPhoto(
  grey: ArrayLike<number>,
  width: number,
  height: number,
  chroma?: ArrayLike<number>,
): InkProbe {
  const radius = Math.max(4, Math.round(Math.max(width, height) / 40));
  // 적분 영상으로 칸마다 둘레 평균
  const W = width + 1;
  const sum = new Float64Array(W * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += grey[y * width + x];
      sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
    }
  }
  const mark = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width, x + radius + 1);
      const area = (y1 - y0) * (x1 - x0);
      const mean =
        (sum[y1 * W + x1] -
          sum[y0 * W + x1] -
          sum[y1 * W + x0] +
          sum[y0 * W + x0]) /
        area;
      const g = grey[y * width + x];
      const dark = g < 160 && g * 2 < mean;
      const colored = chroma ? chroma[y * width + x] > CHROMA_PEN : false;
      mark[y * width + x] = dark && !colored ? 0 : 255;
    }
  }
  return inkProbeFromGrey(mark, width, height);
}
/** 이 채도를 넘으면 색 잉크(볼펜 · 빨간펜) — 회색 인쇄는 10 남짓, 파란 볼펜은 60 넘게 */
export const CHROMA_PEN = 45;
