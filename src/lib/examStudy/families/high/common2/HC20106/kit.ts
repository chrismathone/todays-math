/**
 * HC20106 «두 직선의 교점을 지나는 직선의 방정식»의 유형들이 함께 쓰는 작은 함수(저작 쪽). 공용 틀(`families/high/*`)을
 * 고치지 않고 이 차시 안에만 둔다. 글 · 고르기 도구는 HC20103 `kit.ts`(가지 `BIGSHOL/bank-high-common2-hc20103-20261224`)의
 * 것을 옮겨 왔다.
 *
 * - 직선은 `[a, b, c]` — 방정식 `ax+by+c=0`. 지면에는 `lineText` 로 적는다(계수 1 · 0 은 적지 않는다).
 * - 같은 수 열쇠: 점의 배치는 원점을 고정한 대칭(`placeKey`), 직선 쌍은 법선 방향의 쌍(`dirKey`).
 * - 뒤 차시의 낱말(평행 · 수직 · 일치 · 거리 · 원의 방정식)이 글에 들면 던진다(`scrub` — 고르는 쪽이 그 조건을 버린다).
 */
import { spread } from "../../common1/grid";
import type { Pt } from "../../plot";
import type { HighCase } from "../../spec";

/** 후보를 고루 섞어 앞의 `n` 개만 낸다(고르는 쪽이 후보마다 문항을 지어 보므로 — HC20103 kit 의 까닭). */
export const pick = <T>(list: readonly T[], salt: string, n = 3000): T[] =>
  spread(list, salt).slice(0, n);

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
const lcm = (x: number, y: number) => (x / gcd(x, y)) * y;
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
export const xy = (p: Pt) => `(${ft(p[0])}, ${ft(p[1])})`;
/** 같은 수인가(실수 비교) */
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export const samePt = (p: Pt, q: Pt) => close(p[0], q[0]) && close(p[1], q[1]);
/** 0 을 -0 없이 */
export const z = (v: number) => (close(v, 0) ? 0 : v);
export const isInt = (v: number) =>
  Number.isFinite(v) && close(v, Math.round(v));
/** a 이상 b 이하의 정수 */
export const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** 기울어진 직선의 법선(서로소 · x 의 계수 양수 · 두 계수의 절댓값 3 이하) */
export const NORMALS: readonly Pt[] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [1, -2],
  [2, 1],
  [2, -1],
  [1, 3],
  [1, -3],
  [3, 1],
  [3, -1],
  [2, 3],
  [2, -3],
  [3, 2],
  [3, -2],
];
/** k 배한 일차식의 글 `+3(x-y+1)` · `-(x-y+1)`(앞의 일차식에 이어 붙인다) */
export const timesText = (k: number, inner: string) =>
  `${k < 0 ? "-" : "+"}${close(Math.abs(k), 1) ? "" : ft(Math.abs(k))}(${inner})`;
/** `y-3=2(x+1)` 꼴의 점-기울기 식(좌표가 0 이면 괄호 없이) */
export const pointSlopeText = (p: Pt, m: number) =>
  `y${p[1] ? (p[1] > 0 ? `-${ft(p[1])}` : `+${ft(-p[1])}`) : ""}=${ft(m)}${p[0] ? `(x${p[0] > 0 ? `-${ft(p[0])}` : `+${ft(-p[0])}`})` : "x"}`;

/* ── 일차식의 글 ───────────────────────────────────────────────────────── */

/**
 * 일차식의 항 `[계수, 문자]` 를 이어 쓴다(계수 1 은 적지 않고, 0 인 항은 뺀다). 모든 항이 0 이면 `0`.
 * 계수가 분수면 `\dfrac{1}{2}x` 꼴.
 */
export function poly(terms: readonly (readonly [number, string])[]): string {
  let out = "";
  for (const [c0, v] of terms) {
    const c = z(c0);
    if (c === 0) continue;
    const abs = Math.abs(c);
    const body = v ? (close(abs, 1) ? v : `${ft(abs)}${v}`) : ft(abs);
    out += (c < 0 ? "-" : out ? "+" : "") + body;
  }
  return out || "0";
}

/* ── 직선 ─────────────────────────────────────────────────────────────── */

/** 직선 ax+by+c=0 */
export type Line = readonly [a: number, b: number, c: number];
/** 지면의 글 `x+2y-4`(«=0» 은 틀에 적는다) */
export const lineText = (l: Line) =>
  poly([
    [l[0], "x"],
    [l[1], "y"],
    [l[2], ""],
  ]);
/** 계수를 서로소인 정수로, x 의 계수(0 이면 y 의 계수)를 양수로 */
export function norm(l: Line): Line {
  const d = l.reduce((s, v) => lcm(s, denOf(v)), 1);
  let ints = l.map((v) => Math.round(v * d));
  const g = ints.reduce((s, v) => gcd(s, v), 0) || 1;
  ints = ints.map((v) => v / g);
  const lead = ints[0] || ints[1];
  if (!lead) throw Error("두 일차항의 계수가 함께 0 이라 직선이 아니다");
  if (lead < 0) ints = ints.map((v) => z(-v));
  return [z(ints[0]), z(ints[1]), z(ints[2])];
}
/** 점을 넣은 값 ax+by+c */
export const at = (l: Line, p: Pt) => l[0] * p[0] + l[1] * p[1] + l[2];
/** 두 직선의 교점(만나지 않으면 null) */
export function meet(l: Line, m: Line): Pt | null {
  const det = l[0] * m[1] - m[0] * l[1];
  if (close(det, 0)) return null;
  return [
    z((l[1] * m[2] - m[1] * l[2]) / det),
    z((m[0] * l[2] - l[0] * m[2]) / det),
  ];
}
/** 두 점을 지나는 직선 */
export const through = (p: Pt, q: Pt): Line =>
  norm([
    q[1] - p[1],
    -(q[0] - p[0]),
    (q[0] - p[0]) * p[1] - (q[1] - p[1]) * p[0],
  ]);
/** 한 점을 지나고 기울기가 m 인 직선 */
export const pointSlope = (p: Pt, m: number): Line =>
  norm([m, -1, p[1] - m * p[0]]);
/** l + k·m (정리하지 않은 계수) */
export const plus = (l: Line, m: Line, k: number): Line => [
  l[0] + k * m[0],
  l[1] + k * m[1],
  l[2] + k * m[2],
];
export const slopeOf = (l: Line) => (close(l[1], 0) ? NaN : z(-l[0] / l[1]));
export const yIntOf = (l: Line) => (close(l[1], 0) ? NaN : z(-l[2] / l[1]));
export const xIntOf = (l: Line) => (close(l[0], 0) ? NaN : z(-l[2] / l[0]));
/**
 * k 꼴 직선의 지면 글 — (A)+k(B) 를 전개해 x 의 항 · y 의 항 · 상수항으로 모은 것: `(k+2)x+(2k-1)y-4k-3`.
 * 괄호 안은 k 의 계수가 양수면 k 의 항부터(`(2k-1)`), 음수면 수부터(`(3-2k)`), 둘 다 음수면 밖으로 −를 뺀다(`-(k+1)`).
 */
export function kLineText(A: Line, B: Line, letter = "k"): string {
  const parts: string[] = [];
  const add = (s: string) =>
    parts.push(parts.length && !s.startsWith("-") ? `+${s}` : s);
  for (const i of [0, 1] as const) {
    const v = i ? "y" : "x";
    const [c0, ck] = [z(A[i]), z(B[i])];
    if (!c0 && !ck) continue;
    if (!ck) add(poly([[c0, v]]));
    else if (!c0) add(poly([[ck, `${letter}${v}`]]));
    else if (ck > 0)
      add(
        `(${poly([
          [ck, letter],
          [c0, ""],
        ])})${v}`,
      );
    else if (c0 > 0)
      add(
        `(${poly([
          [c0, ""],
          [ck, letter],
        ])})${v}`,
      );
    else
      add(
        `-(${poly([
          [-ck, letter],
          [-c0, ""],
        ])})${v}`,
      );
  }
  const tail = poly([
    [B[2], letter],
    [A[2], ""],
  ]);
  if (tail !== "0") add(tail);
  return parts.join("");
}
/** 두 직선이 같은 직선인가 */
export const sameLine = (l: Line, m: Line) => {
  const [p, q] = [norm(l), norm(m)];
  return p.every((v, i) => close(v, q[i]));
};

/**
 * 두 식을 연립해 x, y 를 구하는 가운데 줄(붙임 2 의 7 — 소거의 가운데 식을 적는다). y 를 없애 x 를 구하고 첫째 식(y 의
 * 계수가 0 이면 둘째 식)에 넣는다. `names` 는 두 식을 부르는 말.
 */
export function eliminate(
  l: Line,
  m: Line,
  names: readonly [string, string] = ["첫째 식", "둘째 식"],
): string {
  const q = meet(l, m);
  if (!q) throw Error("두 직선이 만나지 않는다");
  const [p0, p1] = q;
  const back = close(l[1], 0) ? names[1] : names[0];
  if (close(l[1], 0) || close(m[1], 0)) {
    const [k, other] = close(l[1], 0) ? [0, 1] : [1, 0];
    return `${names[k]}에서 $x=${ft(p0)}$이고, 이것을 ${names[other]}에 넣으면 $y=${ft(p1)}$이다.`;
  }
  if (close(l[0], 0) || close(m[0], 0)) {
    const [k, other] = close(l[0], 0) ? [0, 1] : [1, 0];
    return `${names[k]}에서 $y=${ft(p1)}$이고, 이것을 ${names[other]}에 넣으면 $x=${ft(p0)}$이다.`;
  }
  const g = gcd(Math.abs(l[1]), Math.abs(m[1]));
  const [u, v] = [Math.abs(m[1]) / g, Math.abs(l[1]) / g];
  const same = Math.sign(l[1]) === Math.sign(m[1]);
  const s = same ? -1 : 1;
  const A = u * l[0] + s * v * m[0];
  const C = u * l[2] + s * v * m[2];
  const part = (name: string, k: number, josa: readonly [string, string]) =>
    k === 1 ? `${name}${josa[0]}` : `${name}의 $${k}$배${josa[1]}`;
  const head = `${part(names[0], u, same ? ["에서", "에서"] : ["과", "와"])} ${part(names[1], v, ["을", "를"])} ${same ? "빼면" : "더하면"}`;
  return `${head} $${poly([
    [A, "x"],
    [C, ""],
  ])}=0$이므로 $x=${ft(p0)}$이고, 이것을 ${back}에 넣으면 $y=${ft(p1)}$이다.`;
}

/* ── 흔한 실수(총괄 결정 5 — 2026-12-25 첫 묶음 검토) ───────────────────────── */

/**
 * 이 차시의 흔한 실수. 유형마다 그 실수대로 푼 답을 구해, 정답과 같아지는 수는 만드는 곳(`test`)에서 거른다.
 * 실수대로 하면 직선이 정해지지 않는 경우는 `null`.
 */
export const SLIP = {
  /** 교점의 x, y 좌표를 맞바꿈 */
  swap: (p: Pt): Pt => [p[1], p[0]],
  /** 주어진 점의 부호를 잘못 읽음(한 좌표 · 두 좌표) — 점과 같은 것은 뺀다 */
  signs: (p: Pt): Pt[] =>
    (
      [
        [-p[0], p[1]],
        [p[0], -p[1]],
        [-p[0], -p[1]],
      ] as Pt[]
    ).filter((r) => !samePt(r, p)),
  /** 두 점을 지나는 직선의 기울기를 x좌표의 차 / y좌표의 차로 뒤집음 */
  invSlope: (a: Pt, b: Pt): number | null =>
    close(a[1], b[1]) ? null : (b[0] - a[0]) / (b[1] - a[1]),
  /** (L1)+k(L2) 의 k 를 첫째 식에 곱함: k(L1)+(L2) */
  kOnFirst: (l: Line, m: Line, k: number): Line | null => {
    const r: Line = [k * l[0] + m[0], k * l[1] + m[1], k * l[2] + m[2]];
    return close(r[0], 0) && close(r[1], 0) ? null : r;
  },
  /** 둘째 식의 상수항에 k 를 곱하지 않음 */
  kNotOnConst: (l: Line, m: Line, k: number): Line | null => {
    const r: Line = [l[0] + k * m[0], l[1] + k * m[1], l[2] + m[2]];
    return close(r[0], 0) && close(r[1], 0) ? null : r;
  },
};
/** 두 점을 지나는 직선(세로선이면 null) */
export const throughOrNull = (a: Pt, b: Pt): Line | null =>
  samePt(a, b) ? null : through(a, b);
/** 차례를 섞지 않고 여러 목록을 번갈아 잇는다(앞 목록부터 하나씩). */
export function interleave<T>(...lists: readonly (readonly T[])[]): T[] {
  const out: T[] = [];
  const n = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < n; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

/* ── 겹침 열쇠(재검토 4 ~ 6 — 2026-12-25) ───────────────────────────────── */

/**
 * 6-1 · 6-2 · 6-3 · 6-6 · 6-7 이 차시 전체에서 같이 쓰는 «같은 수» 열쇠. 평행이동 · 맞바꿈 · 축 대칭 · 배수를 지우면 두 직선은
 * 방향의 짝만 남는다(`dirKey`).
 * - 교점을 지나는 직선을 구하는 세 유형(6-1 · 6-2 · 6-3 — `own` 1 · 2 · 3)은 «두 직선과 구하는 직선» 셋의 방향으로 서로 견준다
 *   (재검토 5 · 6). 두 직선의 짝은 제 번호를 붙여 내놓는다 — 세 유형끼리는 짝만 같아도 되고(구하는 직선이 다르면 다른 문항),
 * - 항상 지나는 점의 두 유형(6-6 · 6-7 — `own` 0)은 세 유형의 짝을 모두 견준다(재검토 4 — 6-6 의 두 식이 6-3 의 두 직선이었다).
 *   법선 짝은 28 가지뿐이라 다섯 유형이 짝 하나로 견주면 앞 세 유형이 모자란다.
 */
export function overlapKeys(own: 0 | 1 | 2 | 3, l1: Line, l2: Line, m?: Line): string[] {
  const pair = dirKey([l1, l2]);
  if (!own) return [1, 2, 3].map((t) => `P${t}:${pair}`);
  return [`P${own}:${pair}`, ...(m ? [`L3:${dirKey([l1, l2, m])}`] : [])];
}

/* ── 같은 수 열쇠 ─────────────────────────────────────────────────────── */

/** 정사각형의 대칭 여덟(원점을 고정한다). 앞의 넷은 축 뒤집기만. */
export const SYM: readonly ((p: Pt) => Pt)[] = [
  ([x, y]) => [x, y],
  ([x, y]) => [-x, y],
  ([x, y]) => [x, -y],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, x],
  ([x, y]) => [y, -x],
  ([x, y]) => [-y, -x],
];
export const FLIPS = SYM.slice(0, 4);
/**
 * 점의 배치의 열쇠. 원점은 옮기지 않고(좌표축이 답에 드는 유형), 주어진 대칭과 배수(`scale`)만 지운다. 차례가 뜻이 있는 점의
 * 목록을 넣는다.
 */
export function placeKey(
  points: readonly Pt[],
  syms: readonly ((p: Pt) => Pt)[] = SYM,
  scale = true,
): string {
  let best: string | null = null;
  for (const f of syms) {
    let q = points.map(f);
    if (scale) {
      const d = q.flat().reduce((s, v) => lcm(s, denOf(v)), 1);
      const ints = q.flat().map((v) => Math.round(v * d));
      const g = ints.reduce((s, v) => gcd(s, v), 0) || 1;
      q = q.map(([x, y]) => [(x * d) / g, (y * d) / g]);
    }
    const t = q.map(([x, y]) => `${+z(x).toFixed(6)},${+z(y).toFixed(6)}`).join(";");
    if (best === null || t < best) best = t;
  }
  return best!;
}
/** 법선 방향(배수 · 부호를 지운 원시 정수 벡터) */
const dir = ([a, b]: Pt): string => {
  const g = gcd(Math.round(a), Math.round(b)) || 1;
  let [u, v] = [Math.round(a) / g, Math.round(b) / g];
  if (u < 0 || (u === 0 && v < 0)) [u, v] = [-u, -v];
  return `${z(u)},${z(v)}`;
};
/**
 * 직선 여럿의 «방향» 열쇠: 법선 방향의 모음을 대칭 여덟으로 돌린 가장 작은 글(맞바꿈 · 평행이동 · 배수를 지운다).
 * 한 유형 안에서 같은 기울기 짝이 되풀이되지 않게(`twin`) 쓴다.
 */
export function dirKey(lines: readonly Line[]): string {
  let best: string | null = null;
  for (const f of SYM) {
    const t = lines
      .map((l) => dir(f([l[0], l[1]])))
      .sort()
      .join("|");
    if (best === null || t < best) best = t;
  }
  return best!;
}

/* ── 낱말 거름 ─────────────────────────────────────────────────────────── */

/** 뒤 차시의 낱말(HC20107 평행 · 수직 · 일치 · HC20108 거리 · HC20110 원의 방정식) */
const LATER = /평행|수직|일치|거리|원의 방정식|원의 중심|반지름/;
/** 문항의 모든 글에 뒤 차시의 낱말이 없는지 본다. 있으면 던진다(고르는 쪽이 그 조건을 버린다). */
export function scrub(item: HighCase, stem = ""): HighCase {
  const texts = [
    stem,
    item.answer,
    ...item.steps.flatMap((s) => (typeof s === "string" ? [s] : s.slice(0, 4))),
    ...(item.wrong ?? []).map((w) => w[1]),
  ].filter((t): t is string => typeof t === "string");
  for (const t of texts) {
    const hit = LATER.exec(t);
    if (hit) throw Error(`뒤 차시의 낱말 «${hit[0]}»: ${t.slice(0, 40)}`);
  }
  return item;
}
