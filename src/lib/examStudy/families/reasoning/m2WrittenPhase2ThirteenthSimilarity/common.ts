import { stableStringify } from "../../../identity";
import { roman, segment } from "../challenge/notation";

export { angle, point } from "../challenge/notation";
export { mark } from "../m1Medium/shared";
export { ratio as frac } from "../m2Depth/shared";

export const tex = String.raw;
export const m = (value: string | number) => `$${value}$`;
export const s = segment;
export const tri = (name: string) => tex`\triangle ${roman(name)}`;
export const line = (name: string) => tex`\overleftrightarrow{${roman(name)}}`;
export const middleTwo = {
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
} as const;

export function givens(
  content: string,
  print: (...numbers: number[]) => string,
  count: number,
) {
  const numbers = [...content.matchAll(/\$([1-9]\d*)\$/g)].map((match) =>
    Number(match[1]),
  );
  if (
    numbers.length !== count ||
    numbers.some((n) => !Number.isSafeInteger(n) || n > 10_000) ||
    print(...numbers) !== content
  ) {
    throw Error("인쇄된 길이와 문제의 조건을 확인해야 합니다.");
  }
  return numbers;
}

export function checkFigure(
  observed: Record<string, unknown> | undefined,
  expected?: Record<string, unknown>,
) {
  if (stableStringify(observed ?? null) !== stableStringify(expected ?? null))
    throw Error("문제에 지정된 그림과 일치하지 않습니다.");
}
