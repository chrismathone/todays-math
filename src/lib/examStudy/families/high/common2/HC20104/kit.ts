/**
 * HC20104 «삼각형의 무게중심»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 * 글 · 내분점 · 그림 이름표 거름은 HC20103 의 `kit.ts`(재검토 7 의 `crowded`)를 본떴다.
 *
 * 그림 거름(만들기 단계 — 걸리면 풀이 함수가 던지고 고르기가 그 조건을 버린다)
 * - HC20103 재검토 7: x좌표의 수가 y축에 붙거나, y좌표의 수가 x축에 붙거나, 좌표의 수가 점과 같은 높이에서 점 옆에 놓인다.
 * - 총괄 2026-12-24 좌표평면 그림 규칙: ① 같은 직선 위에서 겹치는 점선이 없다(좌표를 읽는 점은 x좌표 · y좌표가 서로
 *   다르다) ② 실선(변 · 선분)과 겹치는 점선이 없다 ③ 축의 수는 제 점선의 끝에 가장 가깝다(다른 점선의 끝보다 가까우면 버린다).
 */
import { plot, type Dot, type Pt } from "../../plot";

export type { Pt };
/** 점 이름 A → `\mathrm{A}`, 선분 AB → `\overline{\mathrm{AB}}` */
export const P = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;
export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);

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
/** 더하는 자리의 수: 음수는 괄호(첫 수는 그대로) */
export const sumOf = (vs: readonly number[]) =>
  vs.map((v, i) => (i ? wr(v) : ft(v))).join("+");
/** 점의 좌표 글 `(x, y)` */
export const xy = (x: number, y: number) => `(${ft(x)}, ${ft(y)})`;
export const pair = (p: Pt) => `$${xy(p[0], p[1])}$`;
/** 같은 수인가(실수 비교) */
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export const sameP = (a: Pt, b: Pt) => close(a[0], b[0]) && close(a[1], b[1]);
export const isInt = (v: number) => close(v, Math.round(v));

/** 세 점의 무게중심 */
export const centroid = (a: Pt, b: Pt, c: Pt): Pt => [
  (a[0] + b[0] + c[0]) / 3,
  (a[1] + b[1] + c[1]) / 3,
];
export const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** 선분 AB 를 m:n 으로 내분하는 점 */
export const cut2 = (a: Pt, b: Pt, m: number, n: number): Pt => [
  (m * b[0] + n * a[0]) / (m + n),
  (m * b[1] + n * a[1]) / (m + n),
];
export const d2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/** 세 점이 한 직선 위에 있지 않은가(두 변의 외적) */
export const bent = (a: Pt, b: Pt, c: Pt) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) !== 0;
/** 삼각형의 넓이(두 변의 외적의 절반 — 검산 쪽에서만 쓴다) */
export const areaOf = (a: Pt, b: Pt, c: Pt) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;

/** 가벼운 해시(FNV-1a)로 고루 섞는다. 같은 차례는 언제나 같다. 좌표평면 후보가 수만이라 sha256 은 느리다. */
export function mix<T>(list: readonly T[], salt: string): T[] {
  const h = (v: T) => {
    let x = 2166136261;
    for (const ch of salt + JSON.stringify(v)) {
      x ^= ch.charCodeAt(0);
      x = Math.imul(x, 16777619) >>> 0;
    }
    return x;
  };
  return list
    .map((v) => [h(v), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
}
/** 섞은 뒤 앞의 `count` 개(고르는 쪽이 후보마다 그림을 그려 보므로 그림 유형은 수를 줄인다) */
export const pick = <T>(list: readonly T[], salt: string, count = 1500): T[] =>
  mix(list, salt).slice(0, count);
/** 조건마다 정해지는 0 ~ k-1 */
export function hashOf(v: unknown, k: number): number {
  let h = 0;
  for (const c of JSON.stringify(v)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % k;
}

/**
 * «같은 수» 열쇠: 세 점(삼각형)의 모양. 평행이동 · 90° 회전 · 축 대칭 · x↔y · 이름 바꿈 · 배수를 모두 지우도록 세 변의
 * 길이의 제곱을 작은 것부터 늘어놓고 공약수로 나눈다(설계 §0.3 — «거리의 제곱들의 순서 없는 목록»). 세 변이 같은 삼각형은
 * 합동이므로 맞바꿈 · 대칭을 따로 셀 것이 없다. 이 차시에서 꼭짓점을 다 아는 삼각형은 유형과 상관없이 이 열쇠를 쓴다 —
 * 같은 삼각형에서 묻는 것만 바꾼 문항(무게중심 ↔ 꼭짓점)을 고르지 않는다.
 */
export function triKey(a: Pt, b: Pt, c: Pt): string {
  const s = [d2(a, b), d2(b, c), d2(c, a)].sort((u, v) => u - v);
  const g = s.reduce((x, y) => gcd(x, Math.round(y)), 0) || 1;
  return `tri:${s.map((v) => v / g).join(",")}`;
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
 * 점의 배치의 표준 꼴(차례가 뜻이 있는 점들). 대칭 여덟으로 돌리고 첫 점을 원점으로 옮겨 가장 작은 글을 고른다.
 * `scale` 이면 좌표의 차를 공약수로 나눈다(배수를 지움). `orders` 는 맞바꾸어도 같은 문항이 되는 점의 차례들.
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
            (s, [x, y]) => gcd(gcd(s, Math.round(x * 6)), Math.round(y * 6)),
            0,
          ) / 6 || 1;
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
 * 좌표를 읽게 그리는 점들의 자리(총괄 그림 규칙 ① · HC20103 첫 검토 2-15): 모든 좌표가 절댓값 2 이상이고, 점끼리 x좌표도
 * y좌표도 서로 다르다 — 같은 x좌표의 두 점은 x축까지의 점선이 한 직선 위에서 겹친다.
 */
export function apart(...pts: readonly Pt[]): boolean {
  if (!pts.every((p) => p.every((v) => Math.abs(v) >= 2))) return false;
  // 좌표의 차가 1 이면 두 점선이 한 칸 사이로 붙고 두 수가 그 사이를 다툰다(HC20104 그림 0 — −4 와 −3).
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      if (
        Math.abs(pts[i][0] - pts[j][0]) < 2 ||
        Math.abs(pts[i][1] - pts[j][1]) < 2
      )
        return false;
  return true;
}

/** 세 각이 모두 25° 이상인가(가는 삼각형은 한 직선처럼 보인다 — HC20104 그림 4) */
export function roundish(a: Pt, b: Pt, c: Pt, least = 25): boolean {
  const angle = (o: Pt, p: Pt, q: Pt) => {
    const [u, v] = [
      [p[0] - o[0], p[1] - o[1]],
      [q[0] - o[0], q[1] - o[1]],
    ];
    const cos =
      (u[0] * v[0] + u[1] * v[1]) /
      (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  return Math.min(angle(a, b, c), angle(b, c, a), angle(c, a, b)) >= least;
}
/** 점이 삼각형 안(경계 포함)에 있는가 */
export function inTri(
  p: Pt,
  [a, b, c]: readonly [Pt, Pt, Pt] | readonly Pt[],
): boolean {
  const s = (o: Pt, u: Pt, v: Pt) =>
    (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]);
  const [d1, d2, d3] = [s(a, b, p), s(b, c, p), s(c, a, p)];
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
/** 원점에서 선분까지의 거리(좌표 단위) */
export const reach = ([a, b]: readonly [Pt, Pt]) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(
    0,
    Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(a[0] + t * dx, a[1] + t * dy);
};
/**
 * 그림을 그리기 전의 값싼 거름(좌표 단위로 어림). 그리는 쪽(`figure`)이 같은 것을 화면 단위로 다시 잰다 — 여기서는 그림을
 * 그려 볼 후보의 수만 줄인다: 변이 원점을 스치지 않고, x축 위쪽 꼭짓점의 x좌표의 수(x축 아래) · y축 오른쪽 꼭짓점의
 * y좌표의 수(y축 왼쪽)가 놓일 자리가 삼각형 밖이다.
 */
export function roomyTri(t: readonly [Pt, Pt, Pt]): boolean {
  const sides = [
    [t[0], t[1]],
    [t[1], t[2]],
    [t[2], t[0]],
  ] as const;
  if (sides.some((s) => reach(s) < 0.6)) return false;
  for (const v of t) {
    if (v[1] > 0 && inTri([v[0], -0.7], t)) return false;
    if (v[0] > 0 && inTri([-0.8, v[1]], t)) return false;
  }
  return true;
}
const TRI = new Map<string, [Pt, Pt, Pt][]>();
/**
 * 세 꼭짓점 후보: 좌표는 절댓값 `low` ~ `r` 의 정수, 점끼리 x좌표 · y좌표가 2 이상 다르고, 원점에 대해 맞서는 두 점이
 * 없다(HC20103 재검토 나). 같은 삼각형은 한 번만 내고, 꼭짓점의 이름 차례는 세 점의 자리로 돌린다(A 가 늘 왼쪽에 있지 않게).
 * 그림 거름의 대부분(축의 수가 축에 붙음 · 놓을 자리 없음)이 좌표 ±2 에서 나서 그림 유형은 `low = 3` 을 쓴다.
 */
export function triangles(r = 7, low = 3): [Pt, Pt, Pt][] {
  const memo = TRI.get(`${r}:${low}`);
  if (memo) return memo;
  const R = [...Array(2 * r + 1).keys()]
    .map((i) => i - r)
    .filter((v) => Math.abs(v) >= low);
  const pts: Pt[] = R.flatMap((x) => R.map((y): Pt => [x, y]));
  const out: [Pt, Pt, Pt][] = [];
  const opp = (p: Pt, q: Pt) => p[0] === -q[0] && p[1] === -q[1];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      if (pts[i][0] === pts[j][0] || pts[i][1] === pts[j][1]) continue;
      for (let k = j + 1; k < pts.length; k++) {
        const [a, b, c] = [pts[i], pts[j], pts[k]];
        if (!apart(a, b, c) || !bent(a, b, c) || !roundish(a, b, c)) continue;
        if (opp(a, b) || opp(b, c) || opp(c, a)) continue;
        const t = (i + j + k) % 6;
        const order: [Pt, Pt, Pt][] = [
          [a, b, c],
          [b, c, a],
          [c, a, b],
          [a, c, b],
          [b, a, c],
          [c, b, a],
        ];
        out.push(order[t]);
      }
    }
  TRI.set(`${r}:${low}`, out);
  return out;
}
/**
 * 갈래마다 따로 섞어 번갈아 낸다(갈래 하나가 드문 유형에서 앞의 `count` 개가 한 갈래로 차지 않게). `lane` 이 거짓이면 뺀다.
 */
export function byLane<T>(
  list: readonly T[],
  lane: (v: T) => string | false,
  salt: string,
  count: number,
): T[] {
  const lanes = new Map<string, T[]>();
  for (const v of mix(list, salt)) {
    const k = lane(v);
    if (k === false) continue;
    const l = lanes.get(k) ?? [];
    if (l.length < count) l.push(v);
    lanes.set(k, l);
  }
  const out: T[] = [];
  const ls = [...lanes.values()];
  for (let i = 0; ls.some((l) => i < l.length); i++)
    for (const l of ls) if (i < l.length) out.push(l[i]);
  return out;
}
/** 묶음마다 번갈아 낸다(차례는 유지) — 고르는 쪽이 앞에서부터 뽑으므로 앞의 것들이 고루 섞인다. */
export function roundRobin<T>(
  list: readonly T[],
  group: (v: T) => string,
): T[] {
  const gs = new Map<string, T[]>();
  for (const v of list) {
    const k = group(v);
    gs.set(k, [...(gs.get(k) ?? []), v]);
  }
  const ls = [...gs.values()];
  const out: T[] = [];
  for (let i = 0; ls.some((l) => i < l.length); i++)
    for (const l of ls) if (i < l.length) out.push(l[i]);
  return out;
}
/** 꼭짓점들이 놓인 사분면의 배치(차례 없이) — 그림의 꼴을 섞는 묶음 열쇠 */
export const layoutOf = (pts: readonly Pt[]) =>
  pts
    .map(([x, y]) => (x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3))
    .sort()
    .join("");

type FigureOpt = {
  dots: readonly { at: Pt; name: string; guide?: boolean }[];
  lines?: readonly (readonly [Pt, Pt])[];
  dashed?: readonly (readonly [Pt, Pt])[];
  polygons?: readonly (readonly Pt[])[];
};
const axisValues = (opt: FigureOpt) => {
  const read = opt.dots.filter((d) => d.guide !== false);
  return {
    x: [...new Set(read.map((d) => d.at[0]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
    y: [...new Set(read.map((d) => d.at[1]))]
      .filter((v) => v !== 0)
      .sort((a, b) => a - b),
  };
};
/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 다각형. 만들기 단계의 그림 거름을 지나야 한다. */
export function figure(opt: FigureOpt) {
  const dots: Dot[] = opt.dots.map((d) => ({
    at: d.at,
    name: d.name,
    ...(d.guide === false ? {} : { guide: "xy" as const }),
  }));
  const read = opt.dots.filter((d) => d.guide !== false).map((d) => d.at);
  if (!apart(...read))
    throw Error("좌표를 읽는 점이 축에 붙거나 점선이 겹친다");
  const solid = [
    ...(opt.lines ?? []),
    ...(opt.polygons ?? []).flatMap((p) =>
      p.map((a, i) => [a, p[(i + 1) % p.length]] as const),
    ),
  ];
  for (const at of read)
    for (const g of guidesOf(at))
      if (solid.some((s) => overlaps(g, s)))
        throw Error("점선이 실선과 겹친다");
  const spec = plot({
    equal: true,
    ...axisValues(opt),
    dots,
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.dashed ? { dashed: opt.dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  });
  const why =
    crowded(
      spec,
      read,
      opt.dots.map((d) => d.at),
    ) ||
    touches(
      spec,
      read,
      solid,
      opt.dots.map((d) => d.at),
    );
  if (why) throw Error(`그림의 ${why}`);
  return spec;
}
/** 화면 좌표(plot.ts 와 같은 계산) */
const screen = (spec: Record<string, unknown>) => {
  const [xr, yr] = [spec.xRange, spec.yRange] as [number, number][];
  return ([x, y]: Pt): Pt => [
    PAD + ((x - xr[0]) / (xr[1] - xr[0])) * (W - 2 * PAD),
    H - PAD - ((y - yr[0]) / (yr[1] - yr[0])) * (H - 2 * PAD),
  ];
};
/** 점에서 선분까지의 거리(화면 단위) */
const gapTo = (p: Pt, [a, b]: readonly [Pt, Pt]) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
/** 틈(화면 단위): 점선의 끝과 실선, 점선과 다른 점 */
const TOUCH = 9;
/**
 * 총괄 그림 규칙 ②: 점선의 축 쪽 끝에 실선(변)이 닿으면 변이 축까지 이어진 것처럼 보인다(HC20104 그림 5 — 점 B 의 가로 점선
 * 끝 (0, −4) 를 변 AC 가 지났다). 점선이 다른 점을 스쳐 지나가도 버린다.
 */
function touches(
  spec: Record<string, unknown>,
  guided: readonly Pt[],
  solid: readonly (readonly [Pt, Pt])[],
  dots: readonly Pt[],
): string | false {
  const px = screen(spec);
  // 원점을 스치는 변은 «O» 와 두 축의 수를 가린다(그림 4).
  if (solid.some(([a, b]) => gapTo(px([0, 0]), [px(a), px(b)]) < 5))
    return "변이 원점을 스친다";
  // 축의 수가 점의 반대쪽으로 넘어가 다각형 안에 놓이면 변 사이에 낀다(그림 1 — x축 아래의 B 의 x좌표 4 가 x축 위의
  // 삼각형 안에 놓였다). 점과 같은 쪽에서 제 점선 곁에 놓인 수는 도형 안이어도 읽힌다(그림 0 의 2).
  const polys = (spec.polygons ?? []) as { points: Pt[] }[];
  const [ox, oy] = px([0, 0]);
  const inside = (p: Pt, poly: readonly Pt[]) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = [px(poly[i]), px(poly[j])];
      if (
        a[1] > p[1] !== b[1] > p[1] &&
        p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
      )
        hit = !hit;
    }
    return hit;
  };
  for (const l of (spec.labels ?? []) as {
    at: Pt;
    text: string;
    dx: number;
    dy: number;
  }[]) {
    if ((l.at[0] !== 0 && l.at[1] !== 0) || l.text === "O") continue;
    const c: Pt = [px(l.at)[0] + l.dx, px(l.at)[1] + l.dy - 5];
    const onX = l.at[1] === 0;
    const owners = guided.filter((p) =>
      onX ? close(p[0], l.at[0]) : close(p[1], l.at[1]),
    );
    // 점의 반대쪽: x좌표의 수는 축 위아래, y좌표의 수는 축 좌우로 견준다(화면 y 는 아래로 커진다)
    const far = owners.some((p) =>
      onX ? p[1] < 0 === c[1] < oy : p[0] < 0 === c[0] > ox,
    );
    if (far && polys.some((p) => inside(c, p.points)))
      return `축의 수가 점의 반대쪽 도형 안에 놓인다(${l.text})`;
  }
  for (const at of guided)
    for (const [from, end] of guidesOf(at)) {
      const e = px(end);
      if (solid.some(([a, b]) => gapTo(e, [px(a), px(b)]) < TOUCH))
        return `점선의 끝에 실선이 닿는다(${at})`;
      for (const d of dots)
        if (!sameP(d, at) && gapTo(px(d), [px(from), e]) < TOUCH)
          return `점선이 다른 점을 지난다(${at})`;
    }
  return false;
}
/** 점에서 두 축까지의 점선 */
const guidesOf = ([x, y]: Pt): (readonly [Pt, Pt])[] => [
  [
    [x, y],
    [x, 0],
  ],
  [
    [x, y],
    [0, y],
  ],
];
/** 두 선분이 한 직선 위에서 길이가 있게 겹치는가 */
function overlaps(g: readonly [Pt, Pt], s: readonly [Pt, Pt]): boolean {
  const cross = (o: Pt, a: Pt, b: Pt) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  if (!close(cross(g[0], g[1], s[0]), 0) || !close(cross(g[0], g[1], s[1]), 0))
    return false;
  const k = Math.abs(g[1][0] - g[0][0]) > Math.abs(g[1][1] - g[0][1]) ? 0 : 1;
  const [a0, a1] = [g[0][k], g[1][k]].sort((u, v) => u - v);
  const [b0, b1] = [s[0][k], s[1][k]].sort((u, v) => u - v);
  return Math.min(a1, b1) - Math.max(a0, b0) > 1e-9;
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
/** 눈금 이름표와 축 · 점 사이의 가장 작은 틈(화면 단위) — HC20103 재검토 7 */
const ROOM = 8;
/** 제 점선의 끝이 다른 점선의 끝보다 이만큼은 가까워야 한다(화면 단위) */
const NEAR = 5;
/**
 * 좌표의 수가 다른 것의 이름으로 읽힐 자리에 놓였는가. 이름표 자리를 정하는 바탕 코드는 고치지 않고 그 결과를 재어 버린다.
 * - x좌표의 수가 y축에 붙는다 · y좌표의 수가 x축에 붙는다 · 좌표의 수가 점과 같은 높이에서 점 옆에 놓인다(HC20103 재검토 7)
 * - 축의 수가 제 점선의 끝보다 다른 점선의 끝에 가깝다(총괄 그림 규칙 ③)
 */
export function crowded(
  spec: Record<string, unknown>,
  guided: readonly Pt[],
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
  const feetX = guided.map((p) => px([p[0], 0])[0]);
  const feetY = guided.map((p) => px([0, p[1]])[1]);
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
    // 총괄 그림 규칙 ③: 제 점선의 끝에 가장 가깝다
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    if (onX) {
      const own = px(l.at)[0];
      if (
        feetX.some(
          (f) => !close(f, own) && Math.abs(f - cx) < Math.abs(own - cx) + NEAR,
        )
      )
        return `제 점선보다 다른 점선에 가깝다(${l.text})`;
      // 점이 x축 위쪽에 있는데 x좌표의 수가 x축 위쪽에 놓이면 점선과 축이 둘러싼 칸 안에 들어 y좌표의 수와 섞인다(그림 1).
      const owner = guided.filter((p) => close(px([p[0], 0])[0], own));
      if (y1 < oy && owner.some((p) => p[1] > 0))
        return `x좌표의 수가 점 쪽 칸에 놓인다(${l.text})`;
    }
    if (onY) {
      const own = px(l.at)[1];
      if (
        feetY.some(
          (f) => !close(f, own) && Math.abs(f - cy) < Math.abs(own - cy) + NEAR,
        )
      )
        return `제 점선보다 다른 점선에 가깝다(${l.text})`;
      // 점선이 y축의 오른쪽에서 끝나면 수는 y축의 왼쪽에 둔다(총괄 그림 규칙 ③ · 그림 1).
      const owner = guided.filter((p) => close(px([0, p[1]])[1], own));
      if (x0 > ox && owner.some((p) => p[0] > 0))
        return `y좌표의 수가 점 쪽 칸에 놓인다(${l.text})`;
    }
    for (const d of dots) {
      const [u, v] = px(d);
      if (
        v >= y0 - 2 &&
        v <= y1 + 2 &&
        Math.min(Math.abs(u - x0), Math.abs(u - x1)) < ROOM + 4
      )
        return `점 옆에 놓인다(${l.text})`;
    }
  }
  // 재검토 HC20104a-9(HC20101c-5 와 같은 규칙): 점의 이름과 축의 수가 같은 높이에서 18 보다 가까우면 «B −6» 처럼 한 덩어리로
  // 읽힌다(앞 판 29 는 틈 7). 원점의 «O» 와 축의 수도 10 보다 가까우면 붙어 읽힌다(23 은 틈 5).
  const box = (l: (typeof labels)[number]) => {
    const w = wide(l.text);
    const [x, y] = [px(l.at)[0] + l.dx, px(l.at)[1] + l.dy];
    const left =
      l.anchor === "start" ? x : l.anchor === "end" ? x - w : x - w / 2;
    return { l: left, r: left + w, t: y - 14, b: y + 4 };
  };
  const isNum = (l: (typeof labels)[number]) => l.text.startsWith("$");
  const isName = (l: (typeof labels)[number]) => /^[A-Z]$/.test(l.text);
  for (const a of labels) {
    if (!isName(a) && a.text !== "O") continue;
    const A = box(a);
    for (const b of labels) {
      if (!isNum(b)) continue;
      const B = box(b);
      const vOver = Math.min(A.b, B.b) - Math.max(A.t, B.t);
      const hGap = Math.max(A.l, B.l) - Math.min(A.r, B.r);
      const vGap = Math.max(A.t, B.t) - Math.min(A.b, B.b);
      if (isName(a) && vOver > 0.5 * 17 && hGap < 18)
        return `이름과 수가 붙는다(${a.text} · ${b.text})`;
      if (a.text === "O" && hGap < 10 && vGap < 2)
        return `원점의 O 와 수가 붙는다(${b.text})`;
    }
  }
  return false;
}
/** `figure` 와 같은 것을 검산 쪽에서 다시 적는다(`withGraph` 의 `Drawn`) */
export function drawnOf(opt: FigureOpt) {
  return {
    equal: true,
    ...axisValues(opt),
    dots: opt.dots.map((d) => ({ at: d.at, name: d.name })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(opt.dashed ? { dashed: opt.dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  } as const;
}

/* ── 객관식 보기 거름(HC20103 재검토 가 · 나 · 다, HC20101 첫 검토 1 ~ 3) ── */

/** 두 점(또는 세 점)이 만드는 직사각형 안(경계 포함, 그 점들 자신은 빼고) */
export function inBox(corners: readonly Pt[], v: Pt): boolean {
  if (corners.some((c) => sameP(c, v))) return false;
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return (
    v[0] >= Math.min(...xs) - 1e-9 &&
    v[0] <= Math.max(...xs) + 1e-9 &&
    v[1] >= Math.min(...ys) - 1e-9 &&
    v[1] <= Math.max(...ys) + 1e-9
  );
}
/** 정답과 부호만 다른 점(한 좌표 또는 두 좌표의 부호를 바꾼 것) */
export const signTwin = (ans: Pt, v: Pt) =>
  !sameP(ans, v) &&
  close(Math.abs(ans[0]), Math.abs(v[0])) &&
  close(Math.abs(ans[1]), Math.abs(v[1]));
/** 정답과 한 좌표만 같은 보기의 수와, 그 가운데 x좌표 · y좌표가 같은 것이 모두 있는가 */
export function shareOne(ans: Pt, list: readonly Pt[]) {
  const sx = list.filter((v) => close(v[0], ans[0]) && !close(v[1], ans[1]));
  const sy = list.filter((v) => close(v[1], ans[1]) && !close(v[0], ans[0]));
  return { count: sx.length + sy.length, both: sx.length > 0 && sy.length > 0 };
}

/**
 * 다섯 보기에서 가장 자주 나온 x좌표와 가장 자주 나온 y좌표를 짝지은 점이 정답인가(재검토 HC20104a-8 — 앞 판은 40 문항 가운데
 * 38 문항이 그랬다. 풀지 않고 고를 수 있다). 가장 자주 나온 값이 둘 이상이면 하나로 짝지을 수 없어 «아니다»로 본다.
 */
/**
 * 재검토 HC20104a-8 로 보기 거름을 바꾼 네 유형(4-1 · 4-3 · 4-8 · 4-9)은 고르는 삼각형이 달라졌다. 차시의 «같은 수» 열쇠는
 * 앞 유형이 먼저 쓰므로, 그대로 두면 고치지 않은 뒤 유형의 문항이 바뀐다. 두 목록으로 앞 판의 자리를 지킨다.
 * `KEEP_FOR_LATER` — 뒤 유형이 앞 판에서 고른 삼각형이라 네 유형이 고르지 않는다.
 * `HELD_BEFORE` — 네 유형이 앞 판에서 고른 삼각형이라(이제는 안 고른다) 뒤 유형도 고르지 않는다.
 */
export const KEEP_FOR_LATER: ReadonlySet<string> = new Set([
  "tri:20,65,89",
  "tri:52,73,97",
  "tri:25,97,100",
  "tri:32,53,125",
  "tri:65,74,125",
  "tri:113,116,125",
]);
export const HELD_BEFORE: ReadonlySet<string> = new Set([
  "tri:25,25,64",
  "tri:58,61,85",
  "tri:20,29,53",
]);
export const heldBefore = (keys: readonly string[]) =>
  keys.some((k) => HELD_BEFORE.has(k)) && "앞 판에서 앞 유형이 쓴 삼각형이다";
export const keptForLater = (keys: readonly string[]) =>
  keys.some((k) => KEEP_FOR_LATER.has(k)) && "뒤 유형이 쓰는 삼각형이다";

export function guessable(ans: Pt, wrongs: readonly Pt[]): boolean {
  const all = [ans, ...wrongs];
  const mode = (k: 0 | 1) => {
    const n = new Map<number, number>();
    for (const v of all) {
      const key = Math.round(v[k] * 6);
      n.set(key, (n.get(key) ?? 0) + 1);
    }
    const top = Math.max(...n.values());
    const at = [...n.entries()].filter(([, c]) => c === top);
    return at.length === 1 ? at[0][0] / 6 : undefined;
  };
  const [mx, my] = [mode(0), mode(1)];
  return (
    mx !== undefined &&
    my !== undefined &&
    close(mx, ans[0]) &&
    close(my, ans[1])
  );
}

/** √v = c√r (r 은 제곱인 약수가 1 뿐인 수) */
export function rootParts(v: number): [c: number, r: number] {
  let [c, r] = [1, v];
  for (let k = 2; k * k <= r; k++)
    while (r % (k * k) === 0) {
      r /= k * k;
      c *= k;
    }
  return [c, r];
}
/** (num/den)·√v 를 정리한 글: «5» · «2\sqrt{5}» · «\dfrac{3\sqrt{13}}{2}» */
export function rootText(v: number, num = 1, den = 1): string {
  const [c, r] = rootParts(v);
  let [p, q] = [num * c, den];
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  [p, q] = [p / g, q / g];
  const sign = p * q < 0 ? "-" : "";
  [p, q] = [Math.abs(p), Math.abs(q)];
  const body = r === 1 ? `${p}` : `${p === 1 ? "" : p}\\sqrt{${r}}`;
  return q === 1 ? `${sign}${body}` : `${sign}\\dfrac{${body}}{${q}}`;
}
export const isSquare = (v: number) =>
  v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;

/** 점 보기의 오답: 값 · 까닭 · 다른 길로 같은 잘못을 따라간 값(`audit` 가 둘이 같은지 본다) */
export type Slip = { v: Pt; why: string; again: Pt };
export const AXIS = ["x", "y"] as const;
/**
 * 한 좌표만 잘못한 오답(다른 좌표는 바르게). `ans` 는 정답, `alt` 는 정답을 다른 길로 구한 것, `w` 는 잘못한 좌표의 값,
 * `again` 은 그 잘못을 다른 길로 따라간 값.
 */
export function partial(
  k: 0 | 1,
  ans: Pt,
  alt: Pt,
  w: number,
  again: number,
  why: string,
): Slip {
  const o = 1 - k;
  const v: [number, number] = [0, 0];
  const t: [number, number] = [0, 0];
  v[o] = ans[o];
  v[k] = w;
  t[o] = alt[o];
  t[k] = again;
  return { v, why, again: t };
}
/** «x좌표는 바르게 구했으나 y좌표» */
export const onlyHead = (k: 0 | 1) =>
  `$${AXIS[1 - k]}$좌표는 바르게 구했으나 $${AXIS[k]}$좌표`;
/** «$y$좌표는 바르게 구했으나 $x$좌표…» 에서 앞의 «바르게 구했으나»를 걷은 «$x$좌표…» */
const ownPart = (why: string, k: 0 | 1) =>
  `$${AXIS[k]}$좌표${why.slice(onlyHead(k).length)}`;
/**
 * 재검토 HC20104a-8: 고른 오답 넷이 한 좌표만 틀린 것뿐이면 가장 자주 나온 x좌표와 y좌표의 짝이 정답이 된다. 그러면
 * x좌표만 틀린 잘못과 y좌표만 틀린 잘못을 함께 한 보기(두 좌표 다 틀림)로 하나를 바꾼다 — 틀린 좌표끼리 같은 보기가 생겨 가장
 * 자주 나온 좌표가 둘씩 겹친다. 바꿀 수 없으면 그대로 돌려준다(그 조건은 `choiceFaults` 가 거른다).
 */
export function uncross(
  ans: Pt,
  four: readonly Slip[],
  pool: readonly Slip[],
): Slip[] {
  const vs = (l: readonly Slip[]) => l.map((s) => s.v);
  if (!guessable(ans, vs(four))) return [...four];
  const only = (k: 0 | 1) =>
    pool.filter(
      (s) =>
        s.why.startsWith(onlyHead(k)) &&
        close(s.v[1 - k], ans[1 - k]) &&
        !close(s.v[k], ans[k]),
    );
  for (const a of only(0))
    for (const b of only(1)) {
      const v: Pt = [a.v[0], b.v[1]];
      if (sameP(v, ans) || signTwin(ans, v) || v.some((t) => denOf(t) > 3))
        continue;
      const both: Slip = {
        v,
        why: `${ownPart(a.why, 0).replace(/다\.$/, "고,")} ${ownPart(b.why, 1)}`,
        again: [a.again[0], b.again[1]],
      };
      for (let i = four.length - 1; i >= 0; i--) {
        const next = four.map((s, j) => (j === i ? both : s));
        if (
          next.some((o, j) => j !== i && (sameP(o.v, v) || signTwin(o.v, v))) ||
          !shareOne(ans, vs(next)).both ||
          guessable(ans, vs(next))
        )
          continue;
        return next;
      }
    }
  return [...four];
}
/**
 * 보기에 드는 오답 넷을 고른다. `list`(꼭짓점에 따라 값이 달라지는 잘못)를 조건마다 돌리고, `fixed`(정답과 정해진 관계인 잘못 —
 * 몇 배 · 맞바꿈)는 하나만 골라 끼운다(조건 셋에 하나는 끼우지 않는다 — HC20101 첫 검토 3). 정답 · 부호만 다른 점 · 서로 같은 것 ·
 * 분모가 4 이상인 것은 건너뛴다.
 */
export function choose(
  ans: Pt,
  list: readonly Slip[],
  fixed: readonly Slip[],
  salt: unknown,
): Slip[] {
  const r = hashOf([salt, "rot"], Math.max(1, list.length));
  const order = [...list.slice(r), ...list.slice(0, r)];
  const f = hashOf([salt, "fixed"], fixed.length + 3);
  if (f < fixed.length) order.splice(hashOf([salt, "at"], 4), 0, fixed[f]);
  const out: Slip[] = [];
  for (const s of order) {
    if (out.length === 4) break;
    if (sameP(s.v, ans) || signTwin(ans, s.v)) continue;
    if (s.v.some((t) => denOf(t) > 3)) continue;
    if (out.some((o) => sameP(o.v, s.v) || signTwin(o.v, s.v))) continue;
    out.push(s);
  }
  return uncross(ans, out, order);
}
/** 고른 오답 넷의 흠(HC20103 재검토 가 · 나, HC20101 첫 검토 2). `box` 는 «선분 위»를 재는 직사각형의 꼭짓점들. */
export function choiceFaults(
  ans: Pt,
  four: readonly Slip[],
  box: readonly Pt[],
): string | false {
  const share = shareOne(
    ans,
    four.map((s) => s.v),
  );
  return (
    (four.length < 4 && "서로 다른 오답이 넷이 안 된다") ||
    // 재검토 HC20104a-8: «셋 이상»을 걷고 «x좌표만 같은 것과 y좌표만 같은 것이 모두 있다»만 둔다(한 좌표만 구해서는 둘
    // 이상이 남는다). 대신 가장 자주 나온 두 좌표의 짝이 정답인 보기를 거른다.
    (!share.both && "정답과 한 좌표만 같은 보기가 한쪽 좌표뿐이다") ||
    (guessable(
      ans,
      four.map((s) => s.v),
    ) &&
      "가장 자주 나온 x좌표와 y좌표를 짝지으면 정답이다") ||
    ((inBox(box, ans) ? 1 : 0) + four.filter((s) => inBox(box, s.v)).length <
      3 &&
      "직사각형 안의 보기가 셋이 안 된다") ||
    (four.some((s) => s.v.some((t) => Math.abs(t) > 30)) && "보기의 수가 크다")
  );
}
/** 오답 설명대로 다시 구한 값이 보기와 같은가 */
export const slipFault = (list: readonly Slip[]) => {
  for (const s of list)
    if (!sameP(s.v, s.again))
      return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
  return false;
};
