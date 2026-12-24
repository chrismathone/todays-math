/**
 * HC20103 «선분의 내분점»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 *
 * - 글: 분수 · 점의 좌표 · 점 이름(교정이 `\mathrm` 으로 바꾸므로 처음부터 그렇게 적는다).
 * - 같은 수 열쇠: 점의 배치를 평행이동 · 축 대칭 · x↔y · 90° 회전(정사각형의 대칭 여덟)으로 맞춘 «표준 꼴».
 * - 내분점: 정수 좌표에서 유리수까지.
 */
import { spread } from "../../common1/grid";
import { plot, type Dot, type Pt } from "../../plot";

/**
 * 후보를 고루 섞어 앞의 3,000개만 낸다(common1 x05 · x06 과 같은 길). 고르는 쪽은 `test` 를 지난 후보마다 문항을 지어 보므로
 * 좌표평면의 후보(수만 ~ 수십만)를 다 내면 차시 하나를 짓는 데 시험의 시간 한도(20초)를 넘는다. 같은 수 열쇠가 비와 방향뿐이라
 * 3,000개면 열쇠가 고루 남는다.
 */
export const pick = <T>(list: readonly T[], salt: string): T[] =>
  spread(list, salt).slice(0, 3000);

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
/** 점 이름 A → `\mathrm{A}`, 선분 AB → `\overline{\mathrm{AB}}` */
export const P = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;

/** 분모가 작은 유리수의 분모(정수면 1). 분모 1000 까지 찾는다. */
export function denOf(v: number): number {
  for (let d = 1; d <= 1000; d++)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d;
  throw Error(`유리수가 아닙니다: ${v}`);
}
/** 수의 글: 정수 그대로, 분수는 `\dfrac{a}{b}`(음수는 앞에 −) */
export function ft(v: number): string {
  const d = denOf(v);
  const u = Math.round(v * d);
  if (d === 1) return `${u}`;
  return `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${d}}`;
}
/** 곱셈 · 덧셈 자리의 수: 음수는 괄호 */
export const wr = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));
/** 점의 좌표 글 `(x, y)` */
export const xy = (x: number, y: number) => `(${ft(x)}, ${ft(y)})`;
/** 같은 수인가(실수 비교) */
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** 선분 AB 를 m:n 으로 내분하는 점(수직선 · 좌표 하나) */
export const cut = (a: number, b: number, m: number, n: number) =>
  (m * b + n * a) / (m + n);
/** 좌표평면의 내분점 */
export const cut2 = (A: Pt, B: Pt, m: number, n: number): Pt => [
  cut(A[0], B[0], m, n),
  cut(A[1], B[1], m, n),
];

/**
 * 비 m:n 으로 내분한 점이 격자점인 두 끝점 `[ax, ay, bx, by, m, n]`. 좌표마다 먼저 걸러 후보 수를 줄인다
 * (16⁴ × 비를 다 내면 차시 전체를 짓는 데 시험의 시간 한도를 넘는다). 축에 나란한 선분(같은 좌표)과 차가 `gap` 를 넘는 쌍은 뺀다.
 */
export function latticePairs(
  R: readonly number[],
  ratios: readonly (readonly [number, number])[],
  gap = Infinity,
) {
  const out: [number, number, number, number, number, number][] = [];
  for (const [m, n] of ratios) {
    const ok = R.flatMap((a) =>
      R.filter(
        (b) =>
          b !== a && Math.abs(b - a) <= gap && (m * b + n * a) % (m + n) === 0,
      ).map((b) => [a, b] as const),
    );
    for (const [ax, bx] of ok)
      for (const [ay, by] of ok) out.push([ax, ay, bx, by, m, n]);
  }
  return out;
}

/** 정사각형의 대칭 여덟(평행이동은 따로 지운다) */
const SYM: readonly ((p: Pt) => Pt)[] = [
  ([x, y]) => [x, y],
  ([x, y]) => [-x, y],
  ([x, y]) => [x, -y],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, x],
  ([x, y]) => [y, -x],
  ([x, y]) => [-y, -x],
];
/**
 * 점의 배치의 표준 꼴. 차례가 뜻이 있는 점의 목록(A, B, …)을 대칭 여덟으로 돌리고 첫 점을 원점으로 옮겨 가장 작은 글을
 * 고른다. `scale` 이면 좌표의 차를 공약수로 나눈다(배수를 지움). `orders` 는 맞바꾸어도 같은 문항이 되는 점의 차례들
 * (예: 선분의 두 끝점 [[0, 1], [1, 0]]).
 */
export function shapeKey(
  points: readonly Pt[],
  opt: { scale?: boolean; orders?: readonly (readonly number[])[] } = {},
): string {
  const orders = opt.orders ?? [points.map((_, i) => i)];
  let best: string | null = null;
  for (const order of orders) {
    const ps = order.map((i) => points[i]);
    for (const f of SYM) {
      const q = ps.map(f);
      const [ox, oy] = q[0];
      let d = q.map(([x, y]) => [x - ox, y - oy] as const);
      if (opt.scale) {
        const g =
          d.reduce(
            (s, [x, y]) =>
              gcd(gcd(s, Math.round(x * 1e6)), Math.round(y * 1e6)),
            0,
          ) / 1e6 || 1;
        d = d.map(([x, y]) => [x / g, y / g] as const);
      }
      const t = d
        .map(([x, y]) => `${+x.toFixed(6)},${+y.toFixed(6)}`)
        .join(";");
      if (best === null || t < best) best = t;
    }
  }
  return best!;
}

/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 점선 */
export function figure(opt: {
  dots: readonly { at: Pt; name: string; guide?: boolean }[];
  lines?: readonly (readonly [Pt, Pt])[];
  dashed?: readonly (readonly [Pt, Pt])[];
  polygons?: readonly (readonly Pt[])[];
}) {
  const dots: Dot[] = opt.dots.map((d) => ({
    at: d.at,
    name: d.name,
    ...(d.guide === false ? {} : { guide: "xy" as const }),
  }));
  const read = opt.dots.filter((d) => d.guide !== false);
  return plot({
    equal: true,
    x: [...new Set(read.map((d) => d.at[0]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
    y: [...new Set(read.map((d) => d.at[1]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
    dots,
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.dashed ? { dashed: opt.dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  });
}
/** `figure` 와 같은 것을 검산 쪽에서 다시 적는다(`withGraph` 의 `Drawn`) */
export function drawnOf(opt: {
  dots: readonly { at: Pt; name: string; guide?: boolean }[];
  lines?: readonly (readonly [Pt, Pt])[];
  dashed?: readonly (readonly [Pt, Pt])[];
  polygons?: readonly (readonly Pt[])[];
}) {
  const read = opt.dots.filter((d) => d.guide !== false);
  return {
    equal: true,
    x: [...new Set(read.map((d) => d.at[0]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
    y: [...new Set(read.map((d) => d.at[1]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
    dots: opt.dots.map((d) => ({ at: d.at, name: d.name })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.dashed ? { dashed: opt.dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  } as const;
}
