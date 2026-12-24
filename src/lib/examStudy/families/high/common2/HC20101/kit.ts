/**
 * HC20101 «두 점 사이의 거리(1)»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 *
 * - 글: 점 이름(교정이 `\mathrm` 으로 바꾸므로 처음부터 그렇게 적는다) · 분수 · 근호(`a\sqrt{b}` 로 정리).
 * - 같은 수 열쇠: 점의 배치를 평행이동 · 축 대칭 · x↔y · 90° 회전(정사각형의 대칭 여덟) · 배수로 맞춘 «표준 꼴».
 * - 그림: 좌표를 읽는 점선의 이름표가 다른 점선 · 다른 축의 수에 붙지 않게 좌표를 거른다(`clear`).
 */
import { spread } from "../../common1/grid";
import { plot, type Pt } from "../../plot";

/** 후보를 고루 섞어 앞의 `cap` 개만 낸다(좌표평면의 후보를 다 내면 시험의 시간 한도를 넘는다). */
export const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] =>
  spread(list, salt).slice(0, cap);

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
/** 점 이름 A → `\mathrm{A}`, 선분 AB → `\overline{\mathrm{AB}}` */
export const P = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;
/** 곱셈 · 덧셈 자리의 수: 음수는 괄호 */
export const wr = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 점의 좌표 글 `(x, y)` */
export const xy = (x: number, y: number) => `(${x}, ${y})`;
/** 거리의 제곱 */
export const d2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** 제곱근 정리: √n = c√r (r 은 제곱 인수가 없는 수) */
export function rootParts(v: number): [c: number, r: number] {
  let c = 1;
  let r = v;
  for (let k = 2; k * k <= r; k++)
    while (r % (k * k) === 0) {
      r /= k * k;
      c *= k;
    }
  return [c, r];
}
/** √n 의 글(정리한 꼴) */
export function rt(v: number): string {
  if (v === 0) return "0";
  const [c, r] = rootParts(v);
  if (r === 1) return `${c}`;
  return `${c === 1 ? "" : c}\\sqrt{${r}}`;
}
/** 정리하지 않은 √n 의 글(제곱수면 정수) */
export const rawRoot = (v: number) => {
  const s = Math.round(Math.sqrt(v));
  return s * s === v ? `${s}` : `\\sqrt{${v}}`;
};
/** √n 이 정수인가 */
export const isSquare = (v: number) =>
  v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;
/**
 * 거리의 제곱 여럿의 합 √a+√b+… 을 정리한 글(정수 부분이 앞, 근호는 안의 수가 작은 것부터). 같은 근호는 묶는다.
 */
export function rootSum(vs: readonly number[]): string {
  let whole = 0;
  const byR = new Map<number, number>();
  for (const v of vs) {
    const [c, r] = rootParts(v);
    if (r === 1) whole += c;
    else byR.set(r, (byR.get(r) ?? 0) + c);
  }
  const parts = [
    ...(whole ? [`${whole}`] : []),
    ...[...byR.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([r, c]) => `${c === 1 ? "" : c}\\sqrt{${r}}`),
  ];
  return parts.join("+");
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
/** 차례를 모두 바꾼 목록 */
export function orders(k: number): number[][] {
  if (k === 1) return [[0]];
  return orders(k - 1).flatMap((o) =>
    Array.from({ length: k }, (_, i) => [...o.slice(0, i), k - 1, ...o.slice(i)]),
  );
}
/**
 * 점의 배치의 표준 꼴. 점의 목록을 대칭 여덟으로 돌리고 첫 점을 원점으로 옮겨 가장 작은 글을 고른다. `scale` 이면 좌표의
 * 차를 공약수로 나눈다(배수를 지움). `perm` 은 맞바꾸어도 같은 문항이 되는 점의 차례들.
 */
export function shapeKey(
  points: readonly Pt[],
  opt: { scale?: boolean; perm?: readonly (readonly number[])[] } = {},
): string {
  const perm = opt.perm ?? [points.map((_, i) => i)];
  let best: string | null = null;
  for (const order of perm) {
    const ps = order.map((i) => points[i]!);
    for (const f of SYM) {
      const q = ps.map(f);
      const [ox, oy] = q[0]!;
      let d = q.map(([x, y]) => [x - ox, y - oy] as const);
      if (opt.scale) {
        const g = d.reduce((s, [x, y]) => gcd(gcd(s, x), y), 0) || 1;
        d = d.map(([x, y]) => [x / g, y / g] as const);
      }
      const t = d.map(([x, y]) => `${x},${y}`).join(";");
      if (best === null || t < best) best = t;
    }
  }
  return best!;
}
/** 세 꼭짓점의 삼각형 열쇠(꼭짓점의 이름 · 차례 · 대칭 · 평행이동 · 배수를 지움) — 삼각형을 주는 유형이 함께 쓴다. */
export const triKey = (ps: readonly Pt[]) =>
  `tri:${shapeKey(ps, { scale: true, perm: orders(3) })}`;

/**
 * 그림의 좌표 이름표가 모호하지 않은가: 점의 좌표는 0 이 아니고 절댓값 2 이상, 서로 다른 x좌표끼리 · y좌표끼리 2 이상
 * 떨어져 있다(이름표가 이웃한 점선이나 축의 수에 붙지 않게 — HC20103 검토 2-15).
 */
export function clear(ps: readonly Pt[]): boolean {
  const xs = [...new Set(ps.map((p) => p[0]))].sort((a, b) => a - b);
  const ys = [...new Set(ps.map((p) => p[1]))].sort((a, b) => a - b);
  const ok = (vs: number[]) =>
    vs.every((v) => v === 0 || Math.abs(v) >= 2) &&
    vs.every((v, i) => i === 0 || v - vs[i - 1]! >= 2);
  return ok(xs) && ok(ys);
}

type Dots = readonly { at: Pt; name: string; guide?: boolean }[];
type Fig = {
  dots: Dots;
  lines?: readonly (readonly [Pt, Pt])[];
  polygons?: readonly (readonly Pt[])[];
};
const axisNums = (dots: Dots, i: 0 | 1) =>
  [
    ...new Set(
      dots.filter((d) => d.guide !== false).map((d) => d.at[i]),
    ),
  ]
    .filter((v) => v !== 0)
    .sort((a, b) => a - b);
/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 다각형. 같은 축척. */
export function figure(opt: Fig) {
  return plot({
    equal: true,
    x: axisNums(opt.dots, 0),
    y: axisNums(opt.dots, 1),
    dots: opt.dots.map((d) => ({
      at: d.at,
      name: d.name,
      ...(d.guide === false ? {} : { guide: "xy" as const }),
    })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  });
}
/** `figure` 와 같은 것을 검산 쪽에서 다시 적는다(`withGraph` 의 `Drawn`) */
export function drawnOf(opt: Fig) {
  return {
    equal: true,
    x: axisNums(opt.dots, 0),
    y: axisNums(opt.dots, 1),
    dots: opt.dots.map((d) => ({ at: d.at, name: d.name })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  } as const;
}
