/**
 * 증명의 빈칸 (가) · (나) · (다) 의 오답을 «오류(고침)»의 묶음으로 짓는 도구 — proofBlank · midBlank 가 함께 쓴다.
 * 총괄 fix-109a ③ · ⑧: 오답마다 그 까닭이 되는 오류를 함수로 두고(찍힌 좌표로 다시 셈한 값 = 보기의 식), 칸마다 가장 많이
 * 나온 식을 고르면 맞는 일이 없게 오답 셋이 같은 틀린 칸을 나누어 갖는다.
 */
import { E, minus, n, plus, same, times, type Sum } from "../../check";

export type Pt = readonly [Sum, Sum];
export type Pts = Record<string, Pt>;
/** 두 점 사이의 거리의 제곱 */
export const d2 = (a: Pt, b: Pt): Sum => {
  const dx = minus(a[0], b[0]);
  const dy = minus(a[1], b[1]);
  return plus(times(dx, dx), times(dy, dy));
};
export const sq = (v: Sum) => times(v, v);
export const half = (v: Sum) => times(v, n(1, 2));
/** 좌표 글로 만든 점 */
export const at = (x: string, y: string): Pt => [E(x), E(y)];

/** 오류 하나: 바꾸는 칸(들)의 식과 그 값을 찍힌 좌표로 셈하는 함수, 까닭 */
export type Edit = {
  set: readonly (readonly [cell: number, tex: string, val: (p: Pts) => Sum])[];
  why: string;
};
export type Triple = readonly [string, string, string];

/** 오류 묶음을 정답에 얹은 오답 한 벌과 까닭 */
export function apply(
  answer: Triple,
  edits: readonly Edit[],
  combo: readonly number[],
): readonly [Triple, string] {
  const cells = [...answer] as [string, string, string];
  for (const i of combo) for (const [c, tex] of edits[i]!.set) cells[c] = tex;
  return [cells, combo.map((i) => edits[i]!.why).join(" ")];
}

/**
 * 오류마다: 적은 식 = 찍힌 좌표로 다시 셈한 값, 그리고 그 칸의 바른 값과 다르다(실제로 틀린 오류). 어긋나면 까닭을 돌려준다.
 */
export function editFault(
  p: Pts,
  truth: readonly Sum[],
  edits: readonly Edit[],
): string | false {
  for (const e of edits)
    for (const [c, tex, val] of e.set) {
      const v = val(p);
      if (!same(E(tex), v))
        return `오류의 식이 다시 셈한 값과 다름: ${e.why} ${tex}`;
      if (same(v, truth[c]!)) return `오류가 바른 값과 같음: ${e.why}`;
    }
  return false;
}

/** 칸마다 다섯 보기에서 가장 많이 나온 식(같은 수면 정하지 못함)을 골라 정답이 되면 true — 그런 문항은 싣지 않는다 */
export function majorityWins(
  answer: Triple,
  wrongs: readonly Triple[],
): boolean {
  const all = [answer, ...wrongs];
  return [0, 1, 2].every((c) => {
    const count = new Map<string, number>();
    for (const t of all) count.set(t[c]!, (count.get(t[c]!) ?? 0) + 1);
    const top = Math.max(...count.values());
    const tops = [...count].filter(([, k]) => k === top);
    return tops.length === 1 && tops[0]![0] === answer[c];
  });
}
