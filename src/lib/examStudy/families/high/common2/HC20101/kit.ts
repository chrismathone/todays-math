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
/**
 * 좌표를 읽는 점선이 규칙에 맞는가(총괄 결정 — 좌표평면 그림의 점선 규칙 1 · 2):
 * 1. 같은 직선 위에 점선이 둘 없다(같은 쪽이면 겹치고, 양쪽이면 이어져 한 선분으로 읽힌다).
 * 2. 실선(변 · 선분)과 겹치는 점선이 없다.
 */
export function guidesOk(dots: Dots, solid: readonly (readonly [Pt, Pt])[]) {
  type G = { at: Pt; dir: 0 | 1 };
  // dir 0: 세로 점선(x 를 읽음, (x, y) → (x, 0)) · dir 1: 가로 점선(y 를 읽음, (x, y) → (0, y))
  const all: G[] = dots.flatMap((d) =>
    d.guide === false ? [] : ([0, 1] as const).filter((k) => d.at[1 - k] !== 0).map((dir) => ({ at: d.at, dir })),
  );
  const line = (g: G) => g.at[g.dir]; // 점선이 놓인 직선(x = c 또는 y = c)
  const span = (g: G): [number, number] => {
    const v = g.at[1 - g.dir];
    return v < 0 ? [v, 0] : [0, v];
  };
  // 검산의 그림 읽기는 점마다 두 축에 닿는 제 점선이 있어야 그 점을 읽는다(`graph.ts`). 그래서 점선을 빼지 않고,
  // 빼야 할 자리가 생기면 그 조건을 버린다(false).
  for (const g of all) {
    const [lo, hi] = span(g);
    // 규칙 1: 같은 직선 위에 다른 점선이 있으면 버린다 — 같은 쪽이면 겹치고, 축의 양쪽이면 축에서 이어져 두 점을 잇는
    // 한 선분처럼 읽힌다(B(−3, −6) · A(5, −6) 의 가로 점선 둘).
    const twin = all.some((h) => h !== g && h.dir === g.dir && line(h) === line(g));
    if (twin) return false;
    // 규칙 2: 같은 직선 위의 실선과 길이가 있게 겹친다
    for (const [p, q] of solid) {
      if (p[g.dir] !== line(g) || q[g.dir] !== line(g)) continue;
      const k = 1 - g.dir;
      const [a, b] = [Math.min(p[k], q[k]), Math.max(p[k], q[k])];
      if (Math.min(b, hi) - Math.max(a, lo) > 0) return false;
    }
  }
  return true;
}
/**
 * 규칙 3: 축의 수는 제 점선의 끝에 — x좌표의 수는 x축 아래, y좌표의 수는 y축 왼쪽. 그렇지 못한 그림은 버린다
 * (제 점선을 피해 그 끝 옆으로 비킨 것은 받는다).
 */
export function labelsOk(spec: unknown): boolean {
  const labels = (spec as { labels?: { at: Pt; text: string; dy: number; anchor: string }[] }).labels ?? [];
  for (const { at, text, dy, anchor } of labels) {
    const m = /^\$(-?\d+)\$$/.exec(text);
    if (!m) continue;
    const v = Number(m[1]);
    if (at[1] === 0 && at[0] === v) {
      // x축 아래면 된다 — 옆으로 비킨 것(dx ±11 · ±17)은 아래에서 올라오는 제 점선을 피해 그 끝 옆에 앉은 것이다
      // (첫 검토가 받은 11 · 14 · 16 의 그림이 그렇다).
      if (dy <= 0) return false;
    } else if (at[0] === 0 && at[1] === v) {
      // y축 왼쪽이면 된다 — 위아래로 비킨 것은 왼쪽에서 오는 제 점선을 피해 그 끝 옆에 앉은 것이다(첫 검토가 받은 20).
      if (anchor !== "end") return false;
    }
  }
  return true;
}
const solidOf = (opt: Fig) => [
  ...(opt.lines ?? []),
  ...(opt.polygons ?? []).flatMap((ps) => ps.map((p, i) => [p, ps[(i + 1) % ps.length]!] as const)),
];
/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 다각형. 같은 축척. */
export function figure(opt: Fig) {
  if (!guidesOk(opt.dots, solidOf(opt))) throw Error("점선이 다른 점선이나 실선과 겹칩니다.");
  const spec = plot({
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
  if (!labelsOk(spec)) throw Error("축의 수가 제 점선의 끝에 놓이지 않습니다.");
  return spec;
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
