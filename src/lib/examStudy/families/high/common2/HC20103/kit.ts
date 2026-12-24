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

/**
 * 그림의 좌표 이름표가 어느 축의 값인지 갈리게 둘 수 있는가. 좌표가 ±1 이면 점이 축에 붙어, x좌표의 이름표가 y축의 수나
 * 다른 점선의 수 옆에 놓인다(HC20103 첫 검토 2-15 — 57 · 39 · 52 · 50 · 22 · 23 이 모두 ±1 이었다). 이름표 자리를 정하는
 * 바탕 코드는 고치지 않고, 그림에 찍는 점의 좌표를 절댓값 2 이상으로만 거른다.
 */
export const roomy = (...pts: readonly Pt[]) =>
  pts.every((p) => p.every((v) => Math.abs(v) >= 2));
/** 두 수의 평균을 적는 분수 `\dfrac{a+b}{2}`(앞 수가 음수면 괄호 없이) */
export const half = (a: number, b: number) => `\\dfrac{${ft(a)}+${wr(b)}}{2}`;
/** 세 점의 차례 여섯(묶음 Q 의 «같은 수» — 세 점의 이름을 바꾸어도 같은 문항) */
const PERMS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;
/** 묶음 Q(평행사변형)의 열쇠: 주어진 세 점의 모양(차례 · 대칭 · 평행이동 · 배수를 지운다) */
export const triKey = (a: Pt, b: Pt, c: Pt) =>
  `pg3:${shapeKey([a, b, c], { scale: true, orders: PERMS })}`;
/** 세 점이 한 직선 위에 있지 않은가(두 변의 외적) */
export const bent = (a: Pt, b: Pt, c: Pt) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) !== 0;
const OFFSETS: readonly Pt[] = [
  [-3, -2],
  [2, -3],
  [-2, 2],
  [2, 2],
  [-4, -2],
  [3, 2],
  [-2, -4],
  [2, 3],
];
const VECS: readonly Pt[] = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].flatMap(
  (x) =>
    [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
      .filter((y) => x || y)
      .map((y): Pt => [x, y]),
);
/**
 * 세 점 A, B = A + u, C = B + v 의 후보(A 는 자리 여덟 가운데). 세 점이 한 직선 위에 있지 않고, 모든 좌표가 절댓값
 * 2 이상 6 이하의 정수인 것만(`roomy` — 그림의 이름표). 좌표평면의 세 점을 다 내면 백만을 넘어 자리를 여덟으로 묶었다(평행이동은 «같은 수»가 지운다).
 */
export function triangles(): [Pt, Pt, Pt][] {
  const ok = (p: Pt) => roomy(p) && p.every((v) => Math.abs(v) <= 6);
  const out: [Pt, Pt, Pt][] = [];
  for (const a of OFFSETS)
    for (const u of VECS)
      for (const v of VECS) {
        const b: Pt = [a[0] + u[0], a[1] + u[1]];
        const c: Pt = [b[0] + v[0], b[1] + v[1]];
        if (ok(b) && ok(c) && bent(a, b, c)) out.push([a, b, c]);
      }
  return out;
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
  const spec = plot({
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
  // 풀이 함수가 던지면 고르기가 그 조건을 버린다(more.ts).
  const why = crowded(
    spec,
    opt.dots.map((d) => d.at),
  );
  if (why) throw Error(`그림의 좌표 이름표가 ${why}`);
  return spec;
}

/** 이름표 상자를 plot.ts 와 같게 잰다(글자 17, 폭 320 · 높이 280 · 여백 48). */
const [W, H, PAD, SIZE] = [320, 280, 48, 17];
const EM: readonly (readonly [RegExp, number])[] = [
  [/=/, 1.34],
  [/[-+]/, 0.8],
  [/[()]/, 0.4],
  [/[A-Z]/, 0.8],
];
const wide = (text: string) =>
  [...text.replace(/[$^{}\\]/g, "")].reduce(
    (w, ch) => w + (EM.find(([re]) => re.test(ch))?.[1] ?? 0.58),
    0,
  ) * SIZE;
/** 눈금 이름표와 축 · 점 사이의 가장 작은 틈(화면 단위). 재검토 7 — 44 는 4.6, 그대로 둔 46 은 8.9 였다. */
const ROOM = 8;
/**
 * 좌표의 수가 다른 것의 이름으로 읽힐 자리에 놓였는가(HC20103 재검토 7). 이름표 자리를 정하는 바탕 코드는 고치지 않고
 * 그 결과를 재어 버린다.
 * - x좌표의 수가 y축에 붙는다(44 — y축과 점선 사이에 낀다) · y좌표의 수가 x축에 붙는다(8)
 * - 좌표의 수가 점과 같은 높이에서 그 점 바로 옆에 놓인다(53 — 점의 이름처럼 읽힌다)
 */
export function crowded(
  spec: Record<string, unknown>,
  dots: readonly Pt[],
): string | false {
  const [xr, yr] = [spec.xRange, spec.yRange] as [number, number][];
  const px = ([x, y]: Pt): Pt => [
    PAD + ((x - xr[0]) / (xr[1] - xr[0])) * (W - 2 * PAD),
    H - PAD - ((y - yr[0]) / (yr[1] - yr[0])) * (H - 2 * PAD),
  ];
  const [ox, oy] = px([0, 0]);
  const labels = (spec.labels ?? []) as {
    at: Pt;
    text: string;
    dx: number;
    dy: number;
    anchor: string;
  }[];
  for (const l of labels) {
    const onX = l.at[1] === 0 && l.at[0] !== 0;
    const onY = l.at[0] === 0 && l.at[1] !== 0;
    if (!onX && !onY) continue;
    const w = wide(l.text);
    const [x, y] = [px(l.at)[0] + l.dx, px(l.at)[1] + l.dy];
    const left =
      l.anchor === "start" ? x : l.anchor === "end" ? x - w : x - w / 2;
    const [x0, y0, x1, y1] = [left - 1.5, y - 14, left + w + 1.5, y + 4];
    if (
      onX &&
      Math.min(Math.abs(x0 - ox), Math.abs(x1 - ox)) < ROOM &&
      (x1 < ox || x0 > ox)
    )
      return `y축에 붙는다(${l.text})`;
    if (
      onY &&
      Math.min(Math.abs(y0 - oy), Math.abs(y1 - oy)) < ROOM &&
      (y1 < oy || y0 > oy)
    )
      return `x축에 붙는다(${l.text})`;
    for (const d of dots) {
      const [u, v] = px(d);
      // 점의 바로 위나 아래(43 — y좌표의 수가 점 A 밑에 놓였다)는 그대로 두었다.
      if (
        v >= y0 - 2 &&
        v <= y1 + 2 &&
        Math.min(Math.abs(u - x0), Math.abs(u - x1)) < ROOM + 4
      )
        return `점 옆에 놓인다(${l.text})`;
    }
  }
  return false;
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
