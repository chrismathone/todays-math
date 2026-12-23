/**
 * 행렬 차시(HC10401~HC10404)의 저작 도구. 검산은 `check.ts`에 따로 두고 이 파일을 가져오지 않는다.
 *
 * 행렬은 교과서처럼 둥근 괄호(`pmatrix`)로 쓴다. 행렬을 쓴 수식 바로 뒤에는 바뀌는 조사를 붙이지 않는다
 * (`에 대하여`, `일 때`, `의`로 받는다). 조사를 고르는 규칙이 행렬의 끝을 읽지 못한다.
 */
import { sgn, wrap } from "../../mp";
import type { Marked, Slot, Wrong } from "../../spec";
import { split } from "../quadratics/kit";

export { split } from "../quadratics/kit";
import { boxed as boxedFirst } from "../quadratics/kit";
/**
 * <보기> 문항의 답과 오답. 고르는 차례는 공용 `boxed`와 같고, 오답의 까닭에는 그 묶음에서 잘못 판단한
 * 보기의 까닭을 모두 적는다(두 오답이 같은 까닭 하나만 갖지 않게).
 */
export function boxed(
  claims: readonly (readonly [string, boolean, string, string])[],
  place: number,
): { answer: string; wrong: Wrong[] } {
  const { answer, wrong } = boxedFirst(claims, place);
  return {
    answer,
    wrong: wrong.map(([text]): Wrong => {
      const picked = [0, 1, 2].filter((i) =>
        String(text).includes("ㄱㄴㄷ"[i]),
      );
      const missed = [0, 1, 2].filter(
        (i) => picked.includes(i) !== claims[i][1],
      );
      return [text, missed.map((i) => claims[i][3]).join(" ")];
    }),
  };
}
export { sgn, wrap };

export type M = readonly (readonly number[])[];
export type T = readonly (readonly Slot[])[];

/** `\begin{pmatrix}1&2\\3&4\end{pmatrix}` */
export const mat = (m: T) =>
  `\\begin{pmatrix}${m.map((r) => r.join("&")).join("\\\\")}\\end{pmatrix}`;
export const add = (a: M, b: M): number[][] =>
  a.map((r, i) => r.map((v, j) => v + b[i][j]));
export const sub = (a: M, b: M): number[][] =>
  a.map((r, i) => r.map((v, j) => v - b[i][j]));
export const kx = (k: number, a: M): number[][] =>
  a.map((r) => r.map((v) => k * v + 0));
export const mul = (a: M, b: M): number[][] => {
  if (a[0].length !== b.length) throw Error("곱할 수 없는 크기입니다.");
  return a.map((r) =>
    b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0) + 0),
  );
};
export const eye = (n = 2): number[][] =>
  Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => Number(i === j)),
  );
export const pow = (a: M, n: number): number[][] =>
  n === 1 ? a.map((r) => [...r]) : mul(pow(a, n - 1), a);
export const total = (a: M) => a.flat().reduce((s, v) => s + v, 0);
export const same = (a: M, b: M) => JSON.stringify(a) === JSON.stringify(b);
export const isZero = (a: M) => a.every((r) => r.every((v) => v === 0));
/** 행렬을 이루는 성분을 차례대로 바꾼다. */
export const each = (a: M, f: (v: number, i: number, j: number) => number) =>
  a.map((r, i) => r.map((v, j) => f(v, i, j) + 0));
/** `a_{12}` */
export const at = (letter: string, i: number, j: number) =>
  `${letter}_{${i}${j}}`;
/** `(1, 2)` */
export const pos = (i: number, j: number) => `(${i}, ${j})`;

/** 두 수의 곱. 음수는 괄호로 묶는다. 첫 수가 음수이면 앞에 부호만 쓴다. */
const term = (a: number, b: number, first: boolean) => {
  const head = first ? (a < 0 ? `-${-a}` : `${a}`) : a < 0 ? `-${-a}` : `+${a}`;
  return `${head}\\times ${wrap(b)}`;
};
/** 행과 열을 곱한 성분의 계산. `2\times 1-3\times 4=-10` */
export const dotT = (row: readonly number[], col: readonly number[]) =>
  `${row.map((v, k) => term(v, col[k], k === 0)).join("")}=${row.reduce((s, v, k) => s + v * col[k], 0)}`;
/** 곱 AB의 (i, j) 성분의 계산 */
export const entryT = (a: M, b: M, i: number, j: number) =>
  dotT(
    a[i],
    b.map((r) => r[j]),
  );
/** 여러 수의 합. `3+(-2)` 대신 `3-2`처럼 쓰고 0은 더하지 않는다. */
export const sumT = (vs: readonly number[]) => {
  const list = vs.filter((v) => v !== 0);
  return list.length ? list.map((v, i) => (i ? sgn(v) : `${v}`)).join("") : "0";
};

/** 계수와 문자의 일차 결합. `2a_{12}+a_{21}-a_{23}` */
export const comboT = (terms: readonly (readonly [number, string])[]) =>
  terms
    .map(([c, name], k) => {
      const head = c === 1 ? "+" : c === -1 ? "-" : sgn(c);
      return k === 0 ? head.replace(/^\+/, "") + name : head + name;
    })
    .join("");
/** 일차 결합에 값을 넣은 계산. `2\times (-2)+1-(-6)=3` */
export const plugT = (terms: readonly (readonly [number, number])[]) => {
  const body = terms
    .map(([c, v], k) => {
      if (c === 1) return k === 0 ? `${v}` : v < 0 ? `${v}` : `+${v}`;
      if (c === -1) return `-${wrap(v)}`;
      const head = c < 0 ? `-${-c}` : k === 0 ? `${c}` : `+${c}`;
      return `${head}\\times ${wrap(v)}`;
    })
    .join("");
  return `${body}=${terms.reduce((s, [c, v]) => s + c * v, 0)}`;
};

/** 일차식 `ax+by+c`의 글. 계수 1은 쓰지 않는다. */
export const linT = ([a, b, c]: readonly number[], x = "x", y = "y") => {
  const k = (v: number, head: boolean) =>
    v === 1 ? (head ? "" : "+") : v === -1 ? "-" : head ? `${v}` : sgn(v);
  const parts = [
    a ? `${k(a, true)}${x}` : "",
    b ? `${k(b, !a)}${y}` : "",
    c ? sgn(c) : "",
  ].join("");
  return parts.replace(/^\+/, "") || "0";
};
/** 두 일차방정식 `ax+by=c`, `dx+ey=f`의 해. 하나로 정해지지 않으면 던진다. */
export function solve2(
  [a, b, c]: readonly number[],
  [d, e, f]: readonly number[],
): [number, number] {
  const det = a * e - b * d;
  if (!det) throw Error("해가 하나로 정해지지 않습니다.");
  return [(c * e - b * f) / det, (a * f - c * d) / det];
}
/** 분수일 수 있는 값의 글 */
export const frT = (v: number) => {
  if (Number.isInteger(v)) return `${v}`;
  for (let d = 2; d <= 200; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9)
      return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
  }
  throw Error(`분수로 쓸 수 없습니다. ${v}`);
};

/* ── 채점 줄과 오답 ──────────────────────────────────────────────────── */

type V = number | string;
const keyOf = (v: V) => (typeof v === "number" ? `${v}` : v.replace(/\s/g, ""));
/** 실제로 해 본 채점 줄. 시험이 모든 채점 줄이 여기를 지났는지 본다. */
export const ROWS = new WeakSet<object>();
/**
 * 채점 줄. 다른 풀이로 실제 계산한 값은 이 줄이 구하는 값과 같아야 하고, 흔한 오류대로 계산한 값은
 * 달라야 한다. 맞지 않으면 생성이 멈춘다.
 */
export function row(
  full: string,
  partial: string,
  [alternative, byAlternative]: readonly [string, V],
  [error, byError]: readonly [string, V],
  right: V,
): Marked {
  if (keyOf(byAlternative) !== keyOf(right))
    throw Error(`다른 풀이의 값 ${byAlternative}이 ${right}와 다릅니다.`);
  if (keyOf(byError) === keyOf(right))
    throw Error(`흔한 오류대로 해도 ${right}가 나옵니다. ${error}`);
  if (partial === full) throw Error("부분 점수가 만점과 같습니다.");
  const out: Marked = [full, partial, alternative, error];
  ROWS.add(out);
  return out;
}
/** 실제로 잘못 계산한 값의 오답 넷. 정답보다 작은 것을 under개 쓴다. */
export const wrongs = (
  v: number,
  list: readonly (readonly [number, string])[],
  under: number,
) => split(v, list, under);
/** 행렬이 답인 객관식의 오답. 정답과 같은 행렬이나 서로 같은 행렬은 버리고, 넷이 아니면 던진다. */
export function wrongMats(
  right: M,
  list: readonly (readonly [M, string])[],
): Wrong[] {
  const seen = new Set([JSON.stringify(right)]);
  const out: Wrong[] = [];
  for (const [m, because] of list) {
    const k = JSON.stringify(m);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([mat(m), because]);
  }
  if (out.length < 4)
    throw Error(`행렬 오답이 ${out.length}개뿐입니다. ${mat(right)}`);
  return out.slice(0, 4);
}

/* ── 표 ─────────────────────────────────────────────────────────────── */

/**
 * 행과 열의 이름이 있는 표. 첫 줄은 열의 이름이고, 각 줄의 첫 칸은 행의 이름이다.
 * 조판되는 `array`로 쓰고 칸의 글은 `\text{}`에 넣는다.
 */
export function table(
  corner: string,
  columns: readonly string[],
  rows: readonly (readonly [string, readonly Slot[]])[],
) {
  const text = (s: string) => `\\text{${s}}`;
  return `\\begin{array}{c|${"c".repeat(columns.length)}}${[corner, ...columns].map(text).join("&")}\\\\ \\hline ${rows
    .map(([name, cells]) => [text(name), ...cells].join("&"))
    .join("\\\\ ")}\\end{array}`;
}
