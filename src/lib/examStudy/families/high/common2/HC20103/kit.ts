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

/**
 * 한 유형 안에서 점을 흩어 놓는 «쌍둥이» 열쇠(재검토 2회차 6 — 3-8 의 여덟이 모두 A(-3, -2) 였고 A, B 가 같은 것이 셋 쌍).
 * 첫 점(A)은 한 번만, 두 점의 쌍은 한 번만 쓴다. `more.twin` 에 더한다.
 */
export const scatter = (pts: readonly Pt[]): string[] => [
  `A@${pts[0]}`,
  ...pts.flatMap((p, i) =>
    pts.slice(i + 1).map((q) => `AB@${[`${p}`, `${q}`].sort().join("|")}`),
  ),
];

/** 묶음 R 의 꼭짓점 A 의 자리(한 유형 안에서 한 번씩만 쓰므로 count 보다 넉넉히) */
export const R_AT: readonly Pt[] = [
  [-3, -2],
  [2, -3],
  [-2, 2],
  [2, 2],
  [-4, -3],
  [3, 4],
  [4, -2],
  [-3, 4],
  [-2, -4],
  [5, 3],
];
/** 묶음 R 의 두 변이 될 정수 벡터(성분 -8 ~ 8) */
const SPAN = Array.from({ length: 17 }, (_, i) => i - 8);
export const LEGS: readonly Pt[] = SPAN.flatMap((x) =>
  SPAN.filter((y) => x || y).map((y): Pt => [x, y]),
);
/** 두 점 사이의 거리의 제곱 */
export const dist2 = (p: Pt, q: Pt) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
/** AB:AC 를 가장 간단한 자연수의 비로(두 길이의 비가 유리수가 아니면 null) */
export function lengthRatio(a: Pt, b: Pt, c: Pt): [number, number] | null {
  const [s, t] = [dist2(a, b), dist2(a, c)];
  const g = gcd(s, t);
  if (!isSquare(s / g) || !isSquare(t / g)) return null;
  return [Math.sqrt(s / g), Math.sqrt(t / g)];
}
/** ∠A 의 이등분선이 변 BC 와 만나는 점(BD:DC = AB:AC). 비가 유리수가 아니면 NaN */
export const foot = (a: Pt, b: Pt, c: Pt): Pt => {
  const r = lengthRatio(a, b, c);
  if (!r) return [NaN, NaN];
  const [m, k] = r;
  return [(k * b[0] + m * c[0]) / (m + k), (k * b[1] + m * c[1]) / (m + k)];
};
/** 자연수 n 의 양의 제곱근을 간단히 `2\sqrt{10}` · `5` */
export function rootText(n: number): string {
  let [out, rest] = [1, n];
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  if (rest === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${rest}}`;
}
/**
 * 묶음 R 의 첫 해설 줄: 각의 이등분선의 성질을 까닭과 함께(재검토 3회차 1 — 이름만 쓰지 않는다).
 * D 에서 두 변까지의 거리가 같아 넓이의 비가 AB:AC, 높이가 같아 넓이의 비가 BD:DC.
 */
export const bisWhy = (f: string, x: string, y: string) =>
  `점 $${P(f)}$는 $\\angle ${P("A")}$의 이등분선 위의 점이므로 두 변 $${seg(`A${x}`)}$, $${seg(`A${y}`)}$까지의 거리가 같고, 따라서 두 삼각형 $${P(`A${x}${f}`)}$, $${P(`A${y}${f}`)}$의 넓이의 비는 $${seg(`A${x}`)}:${seg(`A${y}`)}$이다. 또 두 삼각형은 밑변 $${seg(`${x}${f}`)}$, $${seg(`${f}${y}`)}$가 한 직선 위에 있고 꼭짓점 $${P("A")}$를 같이 가지므로 높이가 같아, 넓이의 비는 $${seg(`${x}${f}`)}:${seg(`${f}${y}`)}$이기도 하다. 곧 $${seg(`${x}${f}`)}:${seg(`${f}${y}`)}=${seg(`A${x}`)}:${seg(`A${y}`)}$이다(삼각형의 내각의 이등분선의 성질).`;
export const BIS_WHY = bisWhy("D", "B", "C");
/** `길이:길이=비` — 길이가 이미 그 비면 한 번만 적는다(재검토 3회차 3 — «2:5=2:5») */
export const ratioText = (x: string, y: string, u: number, v: number) =>
  x === `${u}` && y === `${v}` ? `${u}:${v}` : `${x}:${y}=${u}:${v}`;
/** 점 D 가 꼭짓점 A 와 x좌표나 y좌표가 같은가(재검토 3회차 2 — 이등분선을 세로선 · 가로선으로 잘못 알아도 맞힌다) */
export const alignedWithA = (A: Pt, D: Pt) => D[0] === A[0] || D[1] === A[1];
/** 묶음 R(각의 이등분선)의 열쇠: 꼭짓점 A 를 앞에 둔 삼각형의 모양(B, C 맞바꿈 · 대칭 · 평행이동 · 배수를 지운다) */
export const bisKey = (a: Pt, b: Pt, c: Pt) =>
  `bis:${shapeKey([a, b, c], {
    scale: true,
    orders: [
      [0, 1, 2],
      [0, 2, 1],
    ],
  })}`;
/** 길이 r·√g 의 글(r 는 유리수) — `5\sqrt{2}` · `\dfrac{20}{3}` · `\dfrac{10\sqrt{2}}{3}` */
export function lenText(r: number, g: number): string {
  let [out, rest] = [1, g];
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  const v = r * out;
  if (rest === 1) return ft(v);
  const d = denOf(v);
  const n = Math.round(v * d);
  const top = `${n === 1 ? "" : n}\\sqrt{${rest}}`;
  return d === 1 ? top : `\\dfrac{${top}}{${d}}`;
}
/** 제곱할 수의 글: 음수 · 분수는 괄호 `(-\dfrac{2}{3})^2` */
export const sqOf = (v: number) =>
  v < 0 || !Number.isInteger(v) ? `(${ft(v)})^2` : `${v}^2`;
/** 두 점 사이의 거리의 식 `\sqrt{(-3)^2+4^2}=5`. 축에 나란하면 좌표의 차 `|3-(-4)|=7`(«0^2» 를 적지 않는다) */
export const distText = (p: Pt, q: Pt) => {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  if (dx === 0) return `|${ft(q[1])}-${wr(p[1])}|=${Math.abs(dy)}`;
  if (dy === 0) return `|${ft(q[0])}-${wr(p[0])}|=${Math.abs(dx)}`;
  const s = dx * dx + dy * dy;
  const r = rootText(s);
  return `\\sqrt{${wr(dx)}^2+${wr(dy)}^2}=${r === `\\sqrt{${s}}` ? r : `\\sqrt{${s}}=${r}`}`;
};

type Seg = readonly [Pt, Pt];
type FigureOpt = {
  dots: readonly { at: Pt; name: string; guide?: boolean }[];
  lines?: readonly Seg[];
  dashed?: readonly Seg[];
  polygons?: readonly (readonly Pt[])[];
  /**
   * 축의 수를 점의 차례대로 둔다(작은 수부터 늘어놓지 않는다). 바탕은 이름표를 그 차례로 놓으므로 차례가 바뀌면 그림이
   * 달라진다 — 처음부터 점의 차례로 그리던 유형(끝점 구하기)의 그림을 그대로 두려고 쓴다.
   */
  given?: boolean;
};
/** 좌표를 읽는 점선 하나(점 쪽 끝 → 축 쪽 끝), 그 점선이 가리키는 축의 수, 그 점선 위의 점(합친 점선이면 여럿) */
type Guide = { seg: Seg; tick: Pt; dots: readonly Pt[] };
/**
 * 좌표를 읽는 점선을 그림 규칙대로 정한다(HC20103 재검토 2회차 · 총괄 결정의 그림 규칙 1, 2).
 * 1. 같은 직선 위에서 겹치는 점선(같은 x 로 축의 같은 쪽에서 내려오는 것 · 같은 y 로 같은 쪽에서 오는 것)은 가장 긴 것 하나만.
 *    따로 그리면 무늬가 어긋나 빈 곳이 메워지고 실선으로 보인다(33~36 · 51~55 · 76 · 77 · 80).
 * 2. 변이나 선분(실선)과 겹치는 부분에는 점선을 긋지 않는다 — 변이 축까지 이어진 것처럼 보이면 안 된다.
 * 바탕의 `plot` 은 점마다 제 점선을 긋는다(`guide`). 그것을 끄고 여기서 정한 점선을 `dashed` 로 넘긴다.
 */
export function guides(opt: FigureOpt): Guide[] {
  const solid: Seg[] = [
    ...(opt.lines ?? []),
    ...(opt.polygons ?? []).flatMap((p) =>
      p.map((a, i): Seg => [a, p[(i + 1) % p.length]]),
    ),
  ];
  const longest = new Map<string, { at: Pt; tick: Pt; up: boolean }>();
  for (const d of opt.dots) {
    if (d.guide === false) continue;
    const [x, y] = d.at;
    const keep = (line: string, tick: Pt, up: boolean, size: number) => {
      const b = longest.get(line);
      if (!b || size > Math.abs(up ? b.at[1] : b.at[0]))
        longest.set(line, { at: d.at, tick, up });
    };
    if (y) keep(`x${x}:${Math.sign(y)}`, [x, 0], true, Math.abs(y));
    if (x) keep(`y${y}:${Math.sign(x)}`, [0, y], false, Math.abs(x));
  }
  const out: Guide[] = [];
  for (const [line, { at, tick, up }] of longest) {
    const on = opt.dots
      .filter((d) => d.guide !== false)
      .map((d) => d.at)
      .filter((p) =>
        up
          ? p[0] === at[0] && p[1] && `x${p[0]}:${Math.sign(p[1])}` === line
          : p[1] === at[1] && p[0] && `y${p[1]}:${Math.sign(p[0])}` === line,
      );
    // 점선이 놓인 직선(x = c 또는 y = c) 위의 한 좌표로 본다: 축에서 0, 점에서 v.
    const [c, v] = up ? [at[0], at[1]] : [at[1], at[0]];
    const covered = solid
      .filter(([a, b]) =>
        up ? a[0] === c && b[0] === c : a[1] === c && b[1] === c,
      )
      .map(
        ([a, b]) =>
          (up ? [a[1], b[1]] : [a[0], b[0]]).sort((s, t) => s - t) as [
            number,
            number,
          ],
      );
    // [0, v] 에서 실선이 덮은 구간을 뺀 조각
    let pieces: [number, number][] = [[Math.min(0, v), Math.max(0, v)]];
    for (const [s, t] of covered)
      pieces = pieces.flatMap(([p, q]): [number, number][] =>
        t <= p || s >= q
          ? [[p, q]]
          : [
              ...(s > p ? [[p, s] as [number, number]] : []),
              ...(t < q ? [[t, q] as [number, number]] : []),
            ],
      );
    for (const [p, q] of pieces) {
      if (q - p < 1e-9) continue;
      // 점 쪽 끝에서 축 쪽 끝으로
      const [far, near] = v > 0 ? [q, p] : [p, q];
      const pt = (w: number): Pt => (up ? [c, w] : [w, c]);
      out.push({ seg: [pt(far), pt(near)], tick, dots: on });
    }
  }
  return out;
}

/** 그림에 적는 축의 수(좌표를 읽는 점의 0 이 아닌 좌표) */
const ticksOf = (opt: FigureOpt) => {
  const read = opt.dots.filter((d) => d.guide !== false);
  const of = (i: 0 | 1) => {
    const vs = [...new Set(read.map((d) => d.at[i]))].filter((v) => v !== 0);
    return opt.given ? vs : vs.sort((a, b) => a - b);
  };
  return { x: of(0), y: of(1) };
};

/**
 * 규칙이 아무것도 바꾸지 않았는가 — 점마다 제 점선을 그대로 그어도 되는가. 그러면 바탕의 `guide` 로 그려 그림이 전과
 * 글자까지 같게 둔다(고정한 문항의 그림은 규칙에 걸릴 때만 바뀐다).
 */
function plain(opt: FigureOpt, lead: readonly Guide[]): boolean {
  const each = opt.dots
    .filter((d) => d.guide !== false)
    .flatMap((d) => [
      ...(d.at[1] ? [`${d.at}>${d.at[0]},0`] : []),
      ...(d.at[0] ? [`${d.at}>0,${d.at[1]}`] : []),
    ]);
  const mine = lead.map((g) => `${g.seg[0]}>${g.seg[1]}`);
  return each.length === mine.length && each.every((s) => mine.includes(s));
}
/** 바탕에 넘길 점과 점선(규칙이 바꾼 것이 없으면 점마다 제 점선) */
function inked(opt: FigureOpt, lead: readonly Guide[]) {
  const same = plain(opt, lead);
  const dots: Dot[] = opt.dots.map((d) => ({
    at: d.at,
    name: d.name,
    ...(same && d.guide !== false ? { guide: "xy" as const } : {}),
  }));
  return {
    dots,
    dashed: [...(same ? [] : lead.map((g) => g.seg)), ...(opt.dashed ?? [])],
  };
}

/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 점선 */
export function figure(opt: FigureOpt) {
  const lead = guides(opt);
  const { dots, dashed } = inked(opt, lead);
  const spec = plot({
    equal: true,
    ...ticksOf(opt),
    dots,
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(dashed.length ? { dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  });
  // 풀이 함수가 던지면 고르기가 그 조건을 버린다(more.ts).
  const why = crowded(
    spec,
    opt.dots.map((d) => d.at),
    lead,
    opt.dashed ?? [],
  );
  if (why) throw Error(`그림의 좌표 이름표가 ${why}`);
  return spec;
}

/**
 * 검산 쪽에서 그림이 점을 다 보이는지 본다. 점선을 합치고 자르면(`guides`) 바탕의 읽기(`marks` — 점에서 축까지 제 점선이
 * 있는 점)가 줄어든다. 그래서 점의 이름과 축의 수로 본다.
 */
export function shows(
  g: { names: readonly string[]; x: readonly number[]; y: readonly number[] },
  dots: readonly { at: Pt; name: string; guide?: boolean }[],
): boolean {
  const want = ticksOf({ dots });
  const same = (a: readonly number[], b: readonly number[]) =>
    a.length === b.length &&
    [...a].sort((s, t) => s - t).every((v, i) => Math.abs(v - b[i]) < 1e-9);
  return (
    dots.every((d) => g.names.includes(d.name)) &&
    same(g.x, want.x) &&
    same(g.y, want.y)
  );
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
 * - 축의 수가 제 점선의 끝보다 다른 점선에 더 가깝다(재검토 2회차 · 그림 규칙 3 — 35 · 53)
 */
export function crowded(
  spec: Record<string, unknown>,
  dots: readonly Pt[],
  lead: readonly Guide[] = [],
  extra: readonly Seg[] = [],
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
    // 그림 규칙 3: 제 점선(이 수를 가리키는 점선)까지의 거리와 다른 점의 점선까지의 거리를 견준다. 이 수를 좌표로 가진
    // 점의 다른 점선(점 B 의 y좌표 옆에 있는 B 의 세로 점선)은 «다른 점의 점선»이 아니다.
    const box = (s: Seg) => gapTo([x0, y0, x1, y1], px(s[0]), px(s[1]));
    const own = lead.filter(
      (g) => g.tick[0] === l.at[0] && g.tick[1] === l.at[1],
    );
    if (!own.length) continue;
    const mineDots = own.flatMap((g) => g.dots);
    const kin = (g: Guide) =>
      g.dots.some((p) => mineDots.some((q) => q[0] === p[0] && q[1] === p[1]));
    const mine = Math.min(...own.map((g) => box(g.seg)));
    const other = Math.min(
      Infinity,
      ...lead.filter((g) => !own.includes(g) && !kin(g)).map((g) => box(g.seg)),
      ...extra.map(box),
    );
    // «더 가깝다»만 버린다 — 거리가 같은 것(재검토 2회차에서 그대로 둔 50: 둘 다 6)은 둔다. 2 단위로 짚어 재니 1 만큼은 같게 본다.
    if (other < mine - 1)
      return `제 점선보다 다른 점선에 가깝다(${l.text} · ${mine.toFixed(1)} > ${other.toFixed(1)})`;
  }
  return false;
}
/** 상자 [왼, 위, 오른, 아래]와 화면 위의 선분 사이의 가장 짧은 거리(2 단위로 짚어 본다) */
function gapTo([l, t, r, d]: readonly number[], a: Pt, b: Pt): number {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
  let best = Infinity;
  for (let i = 0; i <= n; i++) {
    const [u, v] = [
      a[0] + ((b[0] - a[0]) * i) / n,
      a[1] + ((b[1] - a[1]) * i) / n,
    ];
    best = Math.min(
      best,
      Math.hypot(Math.max(l - u, 0, u - r), Math.max(t - v, 0, v - d)),
    );
  }
  return best;
}
/** `figure` 와 같은 것을 검산 쪽에서 다시 적는다(`withGraph` 의 `Drawn`) */
export function drawnOf(opt: FigureOpt) {
  // 좌표를 읽는 점선도 `figure` 와 같은 규칙으로 정해 «있어야 하는 점선»에 넣는다.
  const { dashed } = inked(opt, guides(opt));
  return {
    equal: true,
    ...ticksOf(opt),
    dots: opt.dots.map((d) => ({ at: d.at, name: d.name })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(dashed.length ? { dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  } as const;
}
