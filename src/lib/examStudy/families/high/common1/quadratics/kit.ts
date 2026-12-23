/** 이차함수 차시(HC10211~HC10213)의 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { P, sgn, wrap } from "../../mp";
import type { Wrong } from "../../spec";
import { cf } from "../linear";

/** 높은 차수부터의 계수 */
export type Tri = readonly [a: number, b: number, c: number];
export const quadT = ([a, b, c]: Tri, letter = "x") =>
  P.coef([a, b, c], letter).tex;
export const lineT = (m: number, n: number, letter = "x") =>
  P.coef([m, n], letter).tex;
/** 두 점의 x좌표가 p, q이고 그 두 점을 지나는 직선이 y=mx+n인 이차함수 */
export const meeting = (a: number, p: number, q: number, m = 0, n = 0): Tri => [
  a,
  -a * (p + q) + m || 0,
  a * p * q + n || 0,
];
/** 꼭짓점이 (h, k)인 이차함수 */
export const peak = (a: number, h: number, k: number): Tri => [
  a,
  -2 * a * h || 0,
  a * h * h + k,
];
export const at = ([a, b, c]: Tri, x: number) => a * x * x + b * x + c;
/** `2(x-1)^2+3` */
export const vertexT = (a: number, h: number, k: number, letter = "x") =>
  `${cf(a)}${h ? `(${letter}${sgn(-h)})^2` : `${letter}^2`}${sgn(k)}`;
/** `2(x-1)(x+3)` */
export const factorT = (a: number, p: number, q: number, letter = "x") => {
  const one = (r: number) => (r ? `(${letter}${sgn(-r)})` : letter);
  return p === q
    ? `${cf(a)}${one(p)}^2`
    : `${cf(a)}${q === 0 ? one(q) + one(p) : one(p) + one(q)}`;
};
/** 문자 앞에 남는 부호와 계수. 계수 1은 부호만 쓴다. */
export const lead = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
/** `(-3)^2-4\times 2`처럼 판별식의 앞부분. 일차항이 없으면 `0^2`을 쓰지 않는다. */
export const discHead = (a: number, b: number) =>
  `${b ? `${wrap(b)}^2` : ""}-4\\times ${wrap(a)}`;
/** 판별식에 계수를 넣어 구한 값 */
export const discT = ([a, b, c]: Tri) =>
  `${discHead(a, b)}\\times ${wrap(c)}=${b * b - 4 * a * c}`;
/** 문자가 하나뿐이면 괄호를 쓰지 않는다. `(b-3)`, `b` */
export const group = (text: string) =>
  /^(?:[a-zA-Z]|\d+)$/.test(text) ? text : `(${text})`;
/** 이차항 뒤에 이어 쓰는, 문자가 든 계수의 항. `+(a-3)x`, `+ax`, `-mx` */
export const termT = (text: string, x = "") =>
  /^-[a-zA-Z0-9]+$/.test(text) ? `${text}${x}` : `+${group(text)}${x}`;
/** `3-m`, 앞의 수가 0이면 `-m` */
export const less = (n: number, letter: string) => `${n || ""}-${letter}`;
/** x에 v를 넣은 값 */
export const valueT = (f: Tri, v: number) => {
  const [a, b, c] = f;
  if (!v) return `${c}`;
  const square = `${a === 1 ? "" : a === -1 ? "-" : `${a}\\times `}${wrap(v)}^2`;
  const middle = !b
    ? ""
    : b === 1
      ? `+${wrap(v)}`
      : b === -1
        ? `-${wrap(v)}`
        : `${sgn(b)}\\times ${wrap(v)}`;
  return `${square}${middle}${sgn(c)}=${at(f, v)}`;
};
/** 일차식에 v를 넣은 값 */
export const lineAt = (m: number, n: number, v: number) => {
  const head =
    m === 1 ? `${v}` : m === -1 ? `-${wrap(v)}` : `${m}\\times ${wrap(v)}`;
  const value = m * v + n;
  return head === `${value}` ? head : `${head}${sgn(n)}=${value}`;
};

/**
 * 실제 계산 실수에서 나온 수만으로 오답 넷을 고른다. 정답에 이웃한 수로 채우지 않으므로, 서로 다른 것이
 * 넷보다 적으면 던진다. under는 정답보다 작은 것을 몇 개 쓸지이고, 모자라면 다른 쪽에서 더 쓴다.
 * 승인된 차시가 쓰는 `../kit`의 split은 모자란 자리를 이웃한 수로 채운다.
 */
export function split(
  v: number,
  list: readonly (readonly [number, string])[],
  under: number,
  least = -Infinity,
): Wrong[] {
  const once = list.filter(
    ([w], i) =>
      w !== v &&
      w >= least &&
      Number.isInteger(w) &&
      list.findIndex(([u]) => u === w) === i,
  );
  const [small, large] = [
    once.filter(([w]) => w < v),
    once.filter(([w]) => w > v),
  ];
  if (once.length < 4)
    throw Error(`정답 ${v}의 오답이 ${once.map(([w]) => w).join()}뿐입니다.`);
  const take = Math.min(small.length, Math.max(under, 4 - large.length));
  return [...small.slice(0, take), ...large.slice(0, 4 - take)];
}

/**
 * <보기> 셋 가운데 옳은 것을 고르는 문항의 답과 오답. 오답은 잘못 판단한 것이 적은 묶음부터 고르고,
 * 정답은 place번째에 놓인다. 보기는 `family.ts`가 짧은 묶음부터 늘어놓는다.
 */
export function boxed(
  claims: readonly (readonly [string, boolean, string, string])[],
  place: number,
): { answer: string; wrong: Wrong[] } {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const text = (s: readonly number[]) => s.map((i) => "ㄱㄴㄷ"[i]).join(", ");
  const missed = (s: readonly number[]) =>
    [0, 1, 2].filter((i) => s.includes(i) !== claims[i][1]);
  const right = sets.findIndex((s) => !missed(s).length);
  if (right < 0) throw Error("옳은 것이 없습니다.");
  const nearest = (list: readonly number[][], count: number) => {
    if (list.length < count) throw Error("정답을 놓을 수 없는 자리입니다.");
    return [...list]
      .sort((a, b) => missed(a).length - missed(b).length)
      .slice(0, count);
  };
  return {
    answer: text(sets[right]),
    wrong: [
      ...nearest(sets.slice(0, right), place - 1),
      ...nearest(sets.slice(right + 1), 5 - place),
    ].map((s): Wrong => [text(s), claims[missed(s)[0]][3]]),
  };
}

/* ── 제한된 범위에서의 최대와 최소 ───────────────────────────────────────── */

/** 그래프가 볼록한 쪽 */
export const opens = (a: number) => (a > 0 ? "아래로 볼록" : "위로 볼록");
/** 꼭짓점의 좌표 */
export const top = ([a, b, c]: Tri): [h: number, k: number] => [
  -b / (2 * a) || 0,
  c - (b * b) / (4 * a),
];
/** `x^2-2x+3=(x-1)^2+2`. 일차항이 없으면 그대로 쓴다. */
export const squared = (f: Tri, letter = "x") =>
  f[1]
    ? `${quadT(f, letter)}=${vertexT(f[0], ...top(f), letter)}`
    : quadT(f, letter);
/** `f(-1)=(-1)^2-2\times (-1)+3=6` */
export const got = (f: Tri, v: number, name = "f") =>
  `${name}(${v})=${v ? valueT(f, v) : f[2]}`;
export type Ends = {
  /** 꼭짓점이 범위 안에 있으면 true. 끝점과 겹치면 false. */
  inside: boolean;
  h: number;
  k: number;
  max: number;
  min: number;
  maxAt: number;
  minAt: number;
};
/** 범위의 양 끝과 꼭짓점의 함숫값에서 최댓값과 최솟값을 고른다. */
export function ends(f: Tri, lo: number, hi: number): Ends {
  const [h, k] = top(f);
  const inside = lo < h && h < hi;
  const list = [lo, hi, ...(inside ? [h] : [])]
    .map((x) => [x, at(f, x)] as const)
    .sort((p, q) => p[1] - q[1]);
  const [min, max] = [list[0], list[list.length - 1]];
  return {
    inside,
    h,
    k,
    max: max[1],
    min: min[1],
    maxAt: max[0],
    minAt: min[0],
  };
}
/** 갈래의 이름 */
export const branchOf = (e: Ends) =>
  e.inside ? "꼭짓점이 범위 안에 있음" : "꼭짓점이 범위 안에 없음";
/**
 * 꼭짓점의 자리와 양 끝의 함숫값에서 최댓값과 최솟값을 정하는 해설 두 문장.
 */
export function compare(
  f: Tri,
  lo: number,
  hi: number,
  name = "f",
  letter = "x",
): [where: string, values: string] {
  const e = ends(f, lo, hi);
  const up = f[0] > 0;
  const tips = `$${got(f, lo, name)}$, $${got(f, hi, name)}$`;
  if (e.inside)
    return [
      `꼭짓점의 $${letter}$좌표 $${e.h}$가 주어진 범위에 속하고 그래프가 ${opens(f[0])}하므로, $${letter}=${e.h}$에서 ${up ? "최솟값" : "최댓값"} $${name}(${e.h})=${e.k}$를 가진다.`,
      `양 끝에서의 함숫값은 ${tips}이므로 ${up ? "최댓값" : "최솟값"}은 $${up ? e.max : e.min}$이다.`,
    ];
  const left = e.h <= lo;
  const where =
    e.h === lo || e.h === hi
      ? `주어진 범위의 ${left ? "왼쪽" : "오른쪽"} 끝이므로`
      : `주어진 범위보다 ${left ? "왼쪽" : "오른쪽"}에 있으므로`;
  return [
    `그래프의 축 $${letter}=${e.h}$가 ${where}, 이 범위에서 $${letter}$의 값이 커지면 $${name}(${letter})$의 값은 ${up === left ? "커진다" : "작아진다"}.`,
    `양 끝에서의 함숫값은 ${tips}이므로 최댓값은 $${e.max}$, 최솟값은 $${e.min}$이다.`,
  ];
}
/**
 * 최댓값과 최솟값을 모두 구하는 서술형의 해설 한 문장과 채점 줄.
 * 축이 범위 안이면 꼭짓점에서의 값까지 채점 줄에 넣고, 흔한 오류는 그대로 풀면 답이 틀리는 것만 쓴다.
 */
export function scored(
  f: Tri,
  lo: number,
  hi: number,
  other: string,
  name = "f",
  letter = "x",
): [where: string, row: [string, string, string, string]] {
  const e = ends(f, lo, hi);
  if (e.h === lo || e.h === hi) throw Error("축이 범위의 끝에 있습니다.");
  const [near, far, pick, v] =
    f[0] > 0
      ? ["최솟값", "최댓값", "작은", e.max]
      : ["최댓값", "최솟값", "큰", e.min];
  const partial = "최댓값과 최솟값 가운데 하나만 근거를 들어 바르게 구했다.";
  if (!e.inside) {
    const [where, values] = compare(f, lo, hi, name, letter);
    return [
      where,
      [
        values,
        partial,
        other,
        `축이 범위에 속하지 않는데도 꼭짓점의 함숫값을 ${near}으로 썼다.`,
      ],
    ];
  }
  return [
    `축 $${letter}=${e.h}$가 $${lo}\\le ${letter}\\le ${hi}$에 속하므로 꼭짓점과 양 끝에서의 함숫값을 견준다.`,
    [
      `그래프가 ${opens(f[0])}하고 축 $${letter}=${e.h}$가 범위에 속하므로 ${near}은 $${name}(${e.h})=${e.k}$이고, 양 끝에서의 함숫값은 $${got(f, lo, name)}$, $${got(f, hi, name)}$이므로 ${far}은 $${v}$이다.`,
      partial,
      other,
      `꼭짓점을 살피지 않고 양 끝의 함숫값 가운데 ${pick} 것을 ${near}으로 썼다.`,
    ],
  ];
}
/** 끝점이 없는 범위에서 꼭짓점의 값을 가진다는 해설. range는 `0<x<9` 같은 범위이다. */
export function within(f: Tri, range: string, name = "S", letter = "x") {
  const [h, k] = top(f);
  return `그래프가 ${opens(f[0])}하고 축 $${letter}=${h}$가 $${range}$에 속하므로, $${letter}=${h}$에서 ${f[0] > 0 ? "최솟값" : "최댓값"} $${name}(${h})=${k}$를 가진다.`;
}
/** 두 일차식의 곱. 앞의 수가 상수항이다. */
export const product2 = (p: number, q: number, r: number, s: number): Tri => [
  q * s,
  p * s + q * r,
  p * r,
];
/** `12-2x`, `3+x` */
export const change = (from: number, by: number, letter = "x") =>
  `${from}${lead(by)}${letter}`;
