/**
 * HC20108 «점과 직선 사이의 거리»의 유형들이 함께 쓰는 작은 함수(저작 쪽). 공용 틀(`families/high/*`)을 고치지 않고 이
 * 차시 안에만 둔다. 직선 · 글 · 고르기 도구는 HC20106 `kit.ts`(가지 `BIGSHOL/bank-high-common2-hc20106-20261225`)의 것을
 * 옮겨 왔고, 근호 · 거리(`Rad` · `dist`)와 이 차시의 흔한 실수(`SLIP`) · 낱말 거름을 더했다.
 *
 * - 직선은 `[a, b, c]` — 방정식 `ax+by+c=0`. 지면에는 `lineText` 로 적는다(계수 1 · 0 은 적지 않는다).
 * - 거리는 `p√s/t` 꼴(`Rad` — s 는 제곱인수가 없는 수, s=1 이면 유리수). 지면에는 `rad` 로 적는다.
 * - 같은 수 열쇠: 점의 배치는 대칭(`placeKey`), 직선 쌍은 법선 방향의 쌍(`dirKey`).
 * - 뒤 차시의 낱말(원 · 반지름 · 접선 · 자취 · 대칭 · 영역 · 미분 …)이 글에 들면 던진다(`scrub` — 고르는 쪽이 그 조건을 버린다).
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

/* ── 근호 · 거리 ───────────────────────────────────────────────────────── */

/** `c·√s` — s 는 제곱인수가 없는 자연수(1 이면 유리수 c), c 는 유리수 */
export type Rad = { readonly c: number; readonly s: number };
/** n = out²·in (in 은 제곱인수 없음) */
export function squareFree(n: number): [out: number, inside: number] {
  let [inside, out] = [n, 1];
  for (let p = 2; p * p <= inside; p++)
    while (inside % (p * p) === 0) {
      inside /= p * p;
      out *= p;
    }
  return [out, inside];
}
/** 유리수 u 를 √S(S 는 자연수)로 나눈 값 — 유리화한 꼴 */
export function overRoot(u: number, S: number): Rad {
  const [g, s] = squareFree(S);
  return { c: z(u / (g * s)), s };
}
/** 유리수 u 에 √S 를 곱한 값 */
export function timesRoot(u: number, S: number): Rad {
  const [g, s] = squareFree(S);
  return { c: z(u * g), s };
}
export const radVal = (r: Rad) => r.c * Math.sqrt(r.s);
export const sameRad = (a: Rad, b: Rad) =>
  close(a.c, b.c) && (a.s === b.s || close(a.c, 0));
/** 지면의 글: `3` · `\dfrac{3}{2}` · `2\sqrt{5}` · `\dfrac{3\sqrt{5}}{5}` · `\dfrac{\sqrt{2}}{2}` */
export function rad(r: Rad): string {
  if (r.s === 1 || close(r.c, 0)) return ft(r.c);
  const d = denOf(r.c);
  const u = Math.round(r.c * d);
  const a = Math.abs(u);
  const top = `${a === 1 ? "" : a}\\sqrt{${r.s}}`;
  return `${u < 0 ? "-" : ""}${d === 1 ? top : `\\dfrac{${top}}{${d}}`}`;
}
/** 근호의 꼴이 깔끔한가: 근호 안 2 · 5 · 10 · 13 · 1, 분모 10 이하, 분자 30 이하 */
export const tidy = (r: Rad) =>
  [1, 2, 5, 10, 13].includes(r.s) &&
  denOf(r.c) <= 10 &&
  Math.abs(Math.round(r.c * denOf(r.c))) <= 30;
/** 오답 보기의 꼴(실수에서 나온 값이라 분모 30 까지 둔다 — 근호 안은 같다) */
export const loose = (r: Rad) =>
  [1, 2, 5, 10, 13].includes(r.s) &&
  denOf(r.c) <= 30 &&
  Math.abs(Math.round(r.c * denOf(r.c))) <= 40;
/** 정수 계수로 맞춘 직선의 a²+b² */
export const normSq = (l: Line) => {
  const n = norm(l);
  return n[0] * n[0] + n[1] * n[1];
};
/** 점과 직선 사이의 거리(직선은 정수 계수로 맞춘 뒤) — 넣은 값 N 과 S=a²+b² 도 함께 */
export function dist(l: Line, p: Pt): Rad & { N: number; S: number; L: Line } {
  const L = norm(l);
  const N = z(at(L, p));
  const S = L[0] * L[0] + L[1] * L[1];
  return { ...overRoot(Math.abs(N), S), N, S, L };
}
/** 평행한 두 직선 사이의 거리(같은 x, y 계수로 맞춘 뒤) — 평행이 아니면 null */
export function gap(l: Line, m: Line): (Rad & { A: Line; B: Line; S: number }) | null {
  const [A, B] = [norm(l), norm(m)];
  if (!close(A[0], B[0]) || !close(A[1], B[1]) || close(A[2], B[2])) return null;
  const S = A[0] * A[0] + A[1] * A[1];
  return { ...overRoot(Math.abs(A[2] - B[2]), S), A, B, S };
}
/** 거리 공식의 글 `\dfrac{|3\times 2+4\times(-1)-5|}{\sqrt{3^2+4^2}}` */
export function distText(l: Line, p: Pt): string {
  const [a, b, c] = l;
  const parts: string[] = [];
  const term = (k: number, v: number) =>
    `${close(k, 1) ? "" : close(k, -1) ? "-" : ft(k)}${close(Math.abs(k), 1) ? (v < 0 ? `(${ft(v)})` : ft(v)) : `\\times ${wr(v)}`}`;
  if (!close(a, 0)) parts.push(term(a, p[0]));
  if (!close(b, 0)) parts.push(term(b, p[1]));
  let inner = parts.map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t)).join("");
  if (!close(c, 0)) inner += c > 0 ? `+${ft(c)}` : `-${ft(-c)}`;
  const den = [a, b]
    .filter((v) => !close(v, 0))
    .map((v) => `${wr(v)}^2`)
    .join("+");
  return `\\dfrac{|${inner}|}{\\sqrt{${den}}}`;
}

/** |u|/√S 를 정리하는 줄 `\dfrac{7}{\sqrt{5}}=\dfrac{7\sqrt{5}}{5}` (S 가 제곱수면 `\dfrac{7}{5}`, 같은 글은 한 번) */
export function overChain(u: number, S: number): string {
  const r = overRoot(Math.abs(u), S);
  const [g, s] = squareFree(S);
  const mid =
    s === 1
      ? g === 1
        ? ft(Math.abs(u))
        : `\\dfrac{${ft(Math.abs(u))}}{${g}}`
      : `\\dfrac{${ft(Math.abs(u))}}{\\sqrt{${S}}}`;
  const end = rad(r);
  return mid === end ? end : `${mid}=${end}`;
}
/** 거리 공식에서 정리한 값까지의 줄(직선은 정수 계수로 맞춘 것) */
export const distChain = (l: Line, p: Pt) => {
  const d = dist(l, p);
  return `${distText(d.L, p)}=${overChain(d.N, d.S)}`;
};

/**
 * 직선의 계수 하나 · 점의 좌표 하나의 부호를 바꾼 거리들. 이 가운데 정답과 같은 것이 있으면 부호를 잘못 읽어도 정답이
 * 되고(흔한 실수), 지면의 수 하나를 바꾸어도 답이 그대로라 검산이 변조를 못 잡는다 — 만드는 곳에서 거른다.
 */
export function signSlips(l: Line, p: Pt): Rad[] {
  const out: Rad[] = [];
  for (let i = 0; i < 3; i++) {
    if (close(l[i], 0)) continue;
    const m = [...l] as [number, number, number];
    m[i] = -m[i];
    if (close(m[0], 0) && close(m[1], 0)) continue;
    out.push(dist(m, p));
  }
  for (let i = 0; i < 2; i++) {
    if (close(p[i], 0)) continue;
    const q: [number, number] = [p[0], p[1]];
    q[i] = -q[i];
    out.push(dist(l, q));
  }
  return out;
}

/** 답이 둘인 값의 글 `$k=-3$ 또는 $k=7$`(작은 것부터) */
export const orText = (letter: string, values: readonly number[]) =>
  [...values]
    .sort((u, v) => u - v)
    .map((v) => `$${letter}=${ft(v)}$`)
    .join(" 또는 ");

/* ── 흔한 실수(총괄이 정한 다섯) ───────────────────────────────────────── */

/**
 * 이 차시의 흔한 실수. 유형마다 그 실수대로 푼 답을 구해, 정답과 같아지는 수는 만드는 곳(`test`)에서 거른다.
 * ① 절댓값의 한 부호(유형마다) ② y축에 평행한 직선을 빠뜨림(유형마다) ③ 상수항의 부호 ④ 계수를 맞추지 않음 ⑤ 분모의 제곱근.
 */
export const SLIP = {
  /** ⑤ 분모의 제곱근을 빠뜨림: |N|/(a²+b²) */
  noRoot: (N: number, S: number): Rad => ({ c: z(Math.abs(N) / S), s: 1 }),
  /** ⑤ 분모를 |a|+|b| 로: |N|/(|a|+|b|) */
  absSum: (N: number, l: Line): Rad => {
    const L = norm(l);
    return { c: z(Math.abs(N) / (Math.abs(L[0]) + Math.abs(L[1]))), s: 1 };
  },
  /** ③ y=mx+n 을 모을 때 상수항의 부호를 틀림: mx−y−n=0 */
  constSign: (m: number, n: number): Line => [m, -1, -n],
  /** ④ 평행한 두 직선의 계수를 맞추지 않고 |c−c'|/√(a²+b²)(첫째 직선의 계수로) */
  noMatch: (l: Line, m: Line): Rad | null => {
    const A = norm(l);
    const v = Math.abs(A[2] - m[2]);
    return close(v, 0) ? null : overRoot(v, A[0] * A[0] + A[1] * A[1]);
  },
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
/**
 * 점과 직선의 배치 열쇠(차시 전체의 `same`): 평행이동 · 대칭 여덟 · 직선의 식의 배수를 지우면 남는 것은 법선의 방향과
 * 점을 넣은 값의 절댓값 |ax₁+by₁+c|(정수 계수로 맞춘 뒤)이다. 같은 열쇠면 거리의 계산이 글자까지 같다.
 */
export const pnKey = (l: Line, p: Pt) => {
  const L = norm(l);
  return `pn:${dirKey([L])}:${Math.abs(z(at(L, p)))}`;
};
/** 평행한 두 직선의 배치 열쇠: 법선의 방향과 상수항의 차(계수를 맞춘 뒤) */
export const gapKey = (l: Line, m: Line) => {
  const [A, B] = [norm(l), norm(m)];
  return `gap:${dirKey([A])}:${Math.abs(z(A[2] - B[2]))}`;
};
/** 거리가 깔끔한 법선(서로소 · x 의 계수 양수): a²+b² 가 25 · 169 이거나 2 · 5 · 10 · 13 */
export const DIST_NORMALS: readonly Pt[] = [
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
  [5, 12],
  [12, 5],
  [5, -12],
  [12, -5],
  ...NORMALS,
];

/* ── 낱말 거름 ─────────────────────────────────────────────────────────── */

/**
 * 뒤 차시 · 교육과정 밖의 낱말(HC20110 원 · 접선 · HC20112 자취 · 대칭이동 · 부등식의 영역 · 미분 · 신발끈 · 내심).
 * «원점»은 원이 아니다.
 */
const LATER =
  /원(?!점)|반지름|내접|외접|접선|접한|자취|대칭|영역|미분|신발끈|내심|외심|삼각함수|벡터/;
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
