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
    Array.from({ length: k }, (_, i) => [
      ...o.slice(0, i),
      k - 1,
      ...o.slice(i),
    ]),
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
  [...new Set(dots.filter((d) => d.guide !== false).map((d) => d.at[i]))]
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
    d.guide === false
      ? []
      : ([0, 1] as const)
          .filter((k) => d.at[1 - k] !== 0)
          .map((dir) => ({ at: d.at, dir })),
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
    const twin = all.some(
      (h) => h !== g && h.dir === g.dir && line(h) === line(g),
    );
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
  const labels =
    (
      spec as {
        labels?: { at: Pt; text: string; dy: number; anchor: string }[];
      }
    ).labels ?? [];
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
/**
 * 그림의 글자가 읽히는가(재검토 17 — 81 · 87 · 90 · 91 · 93 · 96). 축의 수와 점의 이름을 화면의 상자로 어림해 견준다.
 * 1. 점의 이름과 축의 수가 같은 높이에서 붙으면 «A −3» 처럼 한 덩어리(뺄셈식)로 읽힌다.
 * 2. 축의 수는 제 점선에 가장 가까워야 한다(다른 점선에 더 가까우면 그 점의 좌표로 읽힌다).
 * 3. 축의 수가 다른 축에 붙으면(제 점선과 그 축 사이에 끼면) 그 축의 수로 읽힌다.
 * 글자 상자는 크기 17 의 글자 폭을 0.6 em 으로 어림한다. 걸린 글자의 번호를 돌려준다(빈 목록이면 읽힌다).
 */
type Label = {
  at: Pt;
  text: string;
  dx: number;
  dy: number;
  size: number;
  anchor: string;
};
type Spec = {
  width: number;
  height: number;
  xRange: [number, number];
  yRange: [number, number];
  labels?: Label[];
};
const PAD = 48;
const toPx = (s: Spec) => ({
  px: (x: number) =>
    PAD +
    ((x - s.xRange[0]) / (s.xRange[1] - s.xRange[0])) * (s.width - 2 * PAD),
  py: (y: number) =>
    s.height -
    PAD -
    ((y - s.yRange[0]) / (s.yRange[1] - s.yRange[0])) * (s.height - 2 * PAD),
});
export const readable = (spec: unknown) => faults(spec as Spec).length === 0;
/** 그린 그림이 새 규칙(`strict`)으로 읽히는가 — 시험과 점검에서 쓴다 */
export const readableStrict = (spec: unknown) =>
  faults(spec as Spec, 12, true).length === 0;
/**
 * 그림의 축의 수가 제 점의 좌표로 읽히는가(규칙 2 · 3) — 고르는 쪽이 `test` 에서 쓴다. 이름이 음수에 붙은 것(규칙 1)은
 * `figure` 가 이름을 옮겨 고치므로 여기서는 보지 않는다.
 */
export function numbersOk(opt: Fig, nameGap?: number) {
  try {
    const s = figure(opt, false) as unknown as Spec;
    if (!faults(s).every((i) => boxOf(s, s.labels![i]!).kind === "name"))
      return false;
    // `nameGap` 을 주면 이름과 음수의 틈을 더 넓게 본다 — 새 수를 고르는 유형에서만(고치지 않는 그림은 그대로 둔다).
    // 96 을 대신한 A(−3, −2) 의 «A −2» 는 틈이 20 남짓이었다.
    return nameGap === undefined || faults(s, nameGap).length === 0;
  } catch {
    return false;
  }
}
/**
 * 재검토 HC20101c-5: 양수도 이름에 붙으면 «C 2» 처럼 한 덩어리로 읽힌다(34 · 37 · 49 · 52 는 틈 7 남짓). 음수도 틈 14 남짓의
 * «C −2»(92) · «A −2»(32)가 붙어 읽혔다. 그래서 그릴 때(`strict`)는 수의 부호를 가리지 않고 틈의 문턱을 18 로 올린다.
 * 고르는 쪽(`numbersOk`)은 옛 규칙 그대로 — 고친 것은 그림의 글자 자리뿐이고 고른 조건은 하나도 바뀌지 않는다.
 */
const STRICT_GAP = 18;
function faults(s: Spec, nameGap = 12, strict = false): number[] {
  const bad = new Set<number>();
  const { px, py } = toPx(s);
  const boxes = (s.labels ?? []).map((L) => boxOf(s, L));
  const vOver = (a: Box, b: Box) => Math.min(a.b, b.b) - Math.max(a.t, b.t);
  const hGap = (a: Box, b: Box) => Math.max(a.l, b.l) - Math.min(a.r, b.r);
  const xs = boxes.filter((b) => b.kind === "x").map((b) => b.v);
  const ys = boxes.filter((b) => b.kind === "y").map((b) => b.v);
  boxes.forEach((a, i) => {
    // 규칙 1: 이름과 음수가 같은 높이에서 붙는다(«A −3» — 검토가 짚은 87 · 90 · 96 은 틈이 10 남짓, 받은 것 가운데 가장
    // 좁은 음수는 13 · 양수는 같은 틈이어도 받았다)
    if (a.kind === "name")
      for (const b of boxes)
        if (
          (b.kind === "x" || b.kind === "y") &&
          (strict || b.v < 0) &&
          vOver(a, b) > 0.5 * 17 &&
          hGap(a, b) < (strict ? Math.max(nameGap, STRICT_GAP) : nameGap)
        )
          bad.add(i);
    // 규칙 2: 수가 제 점선보다 다른 점선에 가깝다
    if (a.kind === "x") {
      const c = (a.l + a.r) / 2;
      const own = Math.abs(c - px(a.v));
      if (xs.some((w) => w !== a.v && Math.abs(c - px(w)) < own)) bad.add(i);
      // 규칙 3: y축에 붙는다(검토가 짚은 81 은 틈이 5 남짓 · 받은 것 가운데 가장 좁은 것은 13)
      const x0 = px(0);
      if (a.l - 8 < x0 && x0 < a.r + 8) bad.add(i);
    }
    if (a.kind === "y") {
      const c = (a.t + a.b) / 2;
      const own = Math.abs(c - py(a.v));
      if (ys.some((w) => w !== a.v && Math.abs(c - py(w)) < own)) bad.add(i);
      const y0 = py(0);
      if (a.t - 8 < y0 && y0 < a.b + 8) bad.add(i);
    }
  });
  return [...bad];
}
type Box = {
  l: number;
  r: number;
  t: number;
  b: number;
  kind: "x" | "y" | "name" | "o";
  v: number;
};
function boxOf(s: Spec, L: Label): Box {
  const { px, py } = toPx(s);
  const raw = L.text.replace(/\$/g, "");
  const w = raw.length * L.size * 0.6;
  const x = px(L.at[0]) + L.dx;
  const y = py(L.at[1]) + L.dy;
  const [l, r] =
    L.anchor === "end"
      ? [x - w, x]
      : L.anchor === "start"
        ? [x, x + w]
        : [x - w / 2, x + w / 2];
  const num = /^-?\d+$/.test(raw);
  const kind: Box["kind"] =
    raw === "O"
      ? "o"
      : !num
        ? "name"
        : L.at[1] === 0 && L.at[0] !== 0
          ? "x"
          : "y";
  return {
    l,
    r,
    t: y - 0.75 * L.size,
    b: y + 0.25 * L.size,
    kind,
    v: Number(raw),
  };
}
/** 상자가 선분(화면 좌표)과 만나는가 — 선분 위의 점을 촘촘히 찍어 본다 */
const hits = (b: Box, p: [number, number], q: [number, number], m = 2) => {
  for (let k = 0; k <= 40; k++) {
    const [x, y] = [
      p[0] + ((q[0] - p[0]) * k) / 40,
      p[1] + ((q[1] - p[1]) * k) / 40,
    ];
    if (x > b.l - m && x < b.r + m && y > b.t - m && y < b.b + m) return true;
  }
  return false;
};
/**
 * 읽히지 않는 글자만 옮긴다(재검토 17 — 글이 그대로인 문항은 그림만 고친다). 읽히는 그림은 손대지 않아 글자 하나 다르지 않다.
 * 이름은 점 둘레의 여덟 자리, 축의 수는 제 점선의 끝 옆(규칙 3 을 지키는 자리)에서 고른다. 새 자리는 변 · 점선 · 다른 글자와
 * 만나지 않아야 한다. 못 고치면 그대로 돌려주고, 고르는 쪽이 `readable` 로 버린다.
 */
function repair(spec: Spec, opt: Fig, strict = false): Spec {
  // 옮기는 것은 이름이 음수에 붙은 것(규칙 1)뿐 — 축의 수가 다른 점선 · 축에 붙은 것은 조건을 바꾼다(`numbersOk`)
  const first = faults(spec, 12, strict).filter(
    (i) => boxOf(spec, spec.labels![i]!).kind === "name",
  );
  if (first.length === 0 || !spec.labels) return spec;
  const { px, py } = toPx(spec);
  const P2 = (p: Pt): [number, number] => [px(p[0]), py(p[1])];
  const segs: [[number, number], [number, number]][] = [
    ...solidOf(opt).map(
      ([p, q]) => [P2(p), P2(q)] as [[number, number], [number, number]],
    ),
    ...opt.dots
      .filter((d) => d.guide !== false)
      .flatMap((d) => [
        [P2(d.at), P2([d.at[0], 0])] as [[number, number], [number, number]],
        [P2(d.at), P2([0, d.at[1]])] as [[number, number], [number, number]],
      ]),
  ];
  const labels = spec.labels.map((L) => ({ ...L }));
  const NAME: [number, number, string][] = [
    [0, -10, "middle"],
    [9, -6, "start"],
    [-9, -6, "end"],
    [9, 17, "start"],
    [-9, 17, "end"],
    [0, 24, "middle"],
    [11, 6, "start"],
    [-11, 6, "end"],
    // 한 칸 더 먼 대각선(점이 원점 가까이 몰린 모서리 — 90 의 C)
    [-14, 22, "end"],
    [14, 22, "start"],
    [-14, -12, "end"],
    [14, -12, "start"],
  ];
  const XNUM: [number, number, string][] = [11, -11, 17, -17, 23, -23].map(
    (dx) => [dx, 20, "middle"],
  );
  const YNUM: [number, number, string][] = [-6, 18, -12, 24].map((dy) => [
    -7,
    dy,
    "end",
  ]);
  const FAR_NAME: [number, number, string][] = [
    [-18, 6, "end"],
    [18, 6, "start"],
    [0, -18, "middle"],
    [0, 32, "middle"],
    [-16, 28, "end"],
    [16, 28, "start"],
    [-16, -18, "end"],
    [16, -18, "start"],
  ];
  const FAR_Y: [number, number, string][] = [-18, 30].map((dy) => [
    -7,
    dy,
    "end",
  ]);
  /** 글자 k 를 옮겨 글자 i 의 흠이 풀리면 옮긴다 */
  const move = (k: number, i: number) => {
    const L = labels[k]!;
    const kind = boxOf(spec, L).kind;
    // 새 규칙(`strict`)에서만 한 칸 더 먼 자리도 본다 — 옛 규칙의 그림은 옛 자리만 보아 글자 하나 다르지 않다
    const cands =
      kind === "name"
        ? strict
          ? [...NAME, ...FAR_NAME]
          : NAME
        : kind === "x"
          ? XNUM
          : strict
            ? [...YNUM, ...FAR_Y]
            : YNUM;
    for (const [dx, dy, anchor] of cands) {
      if (dx === L.dx && dy === L.dy && anchor === L.anchor) continue;
      const T = { ...L, dx, dy, anchor };
      const b = boxOf(spec, T);
      const others = labels
        .filter((_, j) => j !== k)
        .map((M) => boxOf(spec, M));
      const clash = others.some(
        (o) =>
          Math.min(o.r, b.r) - Math.max(o.l, b.l) > -2 &&
          Math.min(o.b, b.b) - Math.max(o.t, b.t) > -2,
      );
      // 축의 수도 본다 — y축 왼쪽의 점이면 제 점선이 수의 자리를 지난다(90 의 «−2»)
      if (clash || segs.some(([p, q]) => hits(b, p, q, 3))) continue;
      const f = faults(
        { ...spec, labels: labels.map((M, j) => (j === k ? T : M)) },
        12,
        strict,
      );
      if (f.includes(i) || f.includes(k)) continue;
      labels[k] = T;
      return true;
    }
    return false;
  };
  for (const i of first) {
    if (move(i, i)) continue;
    // 이름을 못 옮기면 곁의 수(옛 규칙은 음수만)를 옮겨 본다
    if (boxOf(spec, labels[i]!).kind !== "name") continue;
    labels.some((M, k) => {
      const b = boxOf(spec, M);
      return (
        (b.kind === "x" || b.kind === "y") && (strict || b.v < 0) && move(k, i)
      );
    });
  }
  return { ...spec, labels };
}
const solidOf = (opt: Fig) => [
  ...(opt.lines ?? []),
  ...(opt.polygons ?? []).flatMap((ps) =>
    ps.map((p, i) => [p, ps[(i + 1) % ps.length]!] as const),
  ),
];
/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 다각형. 같은 축척. */
export function figure(opt: Fig, strict = true) {
  if (!guidesOk(opt.dots, solidOf(opt)))
    throw Error("점선이 다른 점선이나 실선과 겹칩니다.");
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
  const fixed = repair(spec as unknown as Spec, opt) as unknown as typeof spec;
  if (!labelsOk(fixed))
    throw Error("축의 수가 제 점선의 끝에 놓이지 않습니다.");
  if (!strict) return fixed;
  // 옛 규칙으로 고친 그림에서 새 규칙으로 한 번 더 고친다 — 옛 규칙으로 읽히던 그림은 붙은 이름만 옮겨진다
  const tight = repair(
    fixed as unknown as Spec,
    opt,
    true,
  ) as unknown as typeof spec;
  return labelsOk(tight) ? tight : fixed;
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
