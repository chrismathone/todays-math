/** 공통수학1 저작 파일이 함께 쓰는 작은 도구 */
import type { P } from "../mp";
import { FILLED, type Slot, type Wrong } from "../spec";

const fill = <T extends Wrong>(w: T): T => {
  FILLED.add(w);
  return w;
};
/** 저작한 오답이 서로 겹칠 때 채우는 이웃한 값. 까닭은 그 유형의 실제 계산 실수로 적는다. */
export const near = (v: number, ...why: readonly string[]): Wrong[] =>
  [v + 1, v - 1, v + 2, v - 2, v + 3, v - 3].map((w, i) =>
    fill([w, why[i % why.length]]),
  );
/**
 * 정답이 놓일 자리를 고르기 위해 두 무리의 오답을 섞는다. 앞 무리에서 count개를 먼저 쓴다.
 * 보기는 크기 순으로 놓이므로, 앞 무리가 정답보다 작은 값이면 정답은 count+1번이 된다.
 */
export const place = (
  first: readonly Wrong[],
  second: readonly Wrong[],
  count: number,
): Wrong[] => [
  ...first.slice(0, count),
  ...second.slice(0, 4 - count),
  ...first.slice(count),
  ...second.slice(4 - count),
];
/** 수로 된 오답을 정답보다 작은 것과 큰 것으로 나누고, 작은 것을 under개 먼저 쓴다. */
export function split(
  v: number,
  slips: readonly (readonly [number, string])[],
  under: number,
): Wrong[] {
  const all = [
    ...slips,
    ...[1, -1, 2, -2, 3, -3, 4, -4].map(
      (e) => fill([v + e, slips[slips.length - 1][1]] as const),
    ),
  ];
  const once = all.filter(([w], i) => all.findIndex(([u]) => u === w) === i);
  return place(
    once.filter(([w]) => w < v),
    once.filter(([w]) => w > v),
    under,
  );
}
/** `<보기>` 셋 가운데 옳은 것을 고르는 문항의 답과 오답 */
export function boxed(
  ok: readonly boolean[],
  why: readonly [string, string, string],
): { answer: string; wrong: Wrong[] } {
  const L = ["ㄱ", "ㄴ", "ㄷ"];
  const answer = L.filter((_, i) => ok[i]).join(", ");
  if (!answer) throw Error("옳은 것이 없습니다.");
  const all = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const wrong = all
    .map((s): Wrong => {
      // 처음으로 잘못 판단한 것의 까닭을 적는다.
      const miss = [0, 1, 2].find((i) => s.includes(i) !== ok[i]) ?? 0;
      return [s.map((i) => L[i]).join(", "), why[miss]];
    })
    .filter(([w]) => w !== answer);
  return { answer, wrong };
}
export const list = (values: readonly Slot[], sep = ", ") =>
  values.map((v) => `$${v}$`).join(sep);
/** 앞에 부호를 붙여 이어 쓰는 식 */
export const tail = (f: P) => (f.tex.startsWith("-") ? f.tex : `+${f.tex}`);
/** 풀이 갈래의 이름: 어떤 값의 부호 */
export const sign = (v: number, name: string) =>
  v > 0 ? `${name}이 양수` : `${name}이 음수`;
/** 순서쌍 */
export const pt = (...v: readonly Slot[]) => `(${v.join(", ")})`;
export const pick = <T>(ok: boolean, a: T, b: T) => (ok ? a : b);
