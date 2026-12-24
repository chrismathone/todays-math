/**
 * HC20305 «합성함수(2)»의 유형들이 함께 쓰는 저작 · 검산 도구. 이 폴더 밖의 차시 도구는 부르지 않는다(공용 `mp` ·
 * `check` 만).
 */
import { P } from "../../mp";

export { P };
export const X = P.v("x");
export const T = P.v("t");
/** 높은 차수부터의 계수로 만든 식 */
export const C = (cs: readonly number[], letter = "x") => P.coef(cs, letter);
/** 높은 차수부터의 계수(정수). 차수 d 까지 0 을 채운다. */
export const coefsOf = (f: P, d = f.deg(), letter = "x") =>
  Array.from({ length: d + 1 }, (_, i) => f.at(letter, d - i).n);
/** 음수는 괄호에 넣는다. */
export const wrap = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 0 이 아닌 수의 부호 붙인 글 «+3» · «-2». 0 이면 빈 글. */
export const sgn = (v: number) => (v === 0 ? "" : v > 0 ? `+${v}` : `${v}`);
/** 괄호나 문자 앞의 계수 «» · «-» · «3» */
export const cf = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 앞에 항이 있을 때의 계수 «+» · «-» · «+3» · «-3» */
export const cfAfter = (k: number) =>
  k === 1 ? "+" : k === -1 ? "-" : k > 0 ? `+${k}` : `${k}`;
/** «$1$, $2$, $3$» */
export const mathList = (vs: readonly (number | string)[]) =>
  vs.map((v) => `$${v}$`).join(", ");
/** 일차식 ax+b 의 글 */
export const linText = (a: number, b: number, letter = "x") =>
  C([a, b], letter).tex;
/** 일차식 x−r 의 글(괄호 없이) */
export const shift = (r: number, letter = "x") =>
  r === 0 ? letter : `${letter}${r > 0 ? "-" : "+"}${Math.abs(r)}`;
/** 정수 나눗셈이 떨어지는지 */
export const divides = (d: number, v: number) => d !== 0 && v % d === 0;

/** 오답 후보 m 개에서 넷을 고르는 모든 차례(사전 차례) */
export function fours(m: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < m; i++)
    for (let j = i + 1; j < m; j++)
      for (let k = j + 1; k < m; k++)
        for (let l = k + 1; l < m; l++) out.push([i, j, k, l]);
  return out;
}
/** 오답 가운데 `fours` 의 o 번째 넷. 오답이 넷보다 적거나 o 번째가 없으면 빈 목록 */
export const pickFour = <T>(all: readonly T[], o: number): T[] =>
  (fours(all.length)[o] ?? []).map((i) => all[i]);
/**
 * 보일 오답 넷을 고르는 차례 가운데, 정답보다 작은 보기의 수(곧 정답 번호)마다 처음 것 하나씩 — 한 조건의 변형이
 * 고르기의 앞자리를 다 차지하지 않게 번호마다 하나만 낸다(HC20303 검토 결정 6 과 같은 방법).
 */
export function picksByMark(
  values: readonly number[],
  answer: number,
): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  fours(values.length).forEach((four, o) => {
    const mark = four.filter((i) => values[i] < answer).length;
    if (seen.has(mark)) return;
    seen.add(mark);
    out.push(o);
  });
  return out;
}
/**
 * 실제 오해로 끝까지 푼 값들에서 정수이고 서로 다르며 정답과 다른 것만 남긴다(먼저 나온 까닭을 둔다).
 */
export function realValues(
  answer: number,
  list: readonly (readonly [value: number, because: string])[],
): [number, string][] {
  const out: [number, string][] = [];
  for (const [v, why] of list)
    if (Number.isInteger(v) && v !== answer && !out.some(([u]) => u === v))
      out.push([v, why]);
  return out;
}
/**
 * 발문의 칸 하나를 바꾸어도 답이 그대로인 자리가 있는가. 칸마다 수를 하나 키우거나 부호를 뒤집어 본다(HC20303 의
 * 같은 이름의 도구와 같은 방법 — 차시끼리 도구를 나누지 않으려고 옮겨 적었다).
 */
export function steady(
  slots: readonly string[],
  solve: (s: string[]) => string,
): boolean {
  const base = solve([...slots]);
  return slots.some((slot, i) =>
    variants(slot).some((next) => {
      try {
        return solve(slots.map((v, j) => (i === j ? next : v))) === base;
      } catch {
        return false;
      }
    }),
  );
}
function variants(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index! + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index! + 1),
  );
  return [...numbers, ...signs];
}
