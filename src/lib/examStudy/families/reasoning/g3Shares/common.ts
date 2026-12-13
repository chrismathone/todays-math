import { n } from "@/lib/elementary/format";
import { typeset } from "../g3Depth/shared";
import type { ReasoningFamily } from "../types";

export { n, unitNum } from "@/lib/elementary/format";
export { minus, only, plus, range, read, times } from "../g3Depth/shared";
export { list, mark } from "../g3Medium/common";
export {
  addition,
  decimal,
  divide,
  notation,
  sum,
  tuple,
} from "../g3Reach/common";

export const parts = "1-6-3 분수 알아보기(2)";
export const decimalOrder = "1-6-7 소수의 크기 비교";
export const bundles = "2-4-1 분수로 나타내기";
export const unitShare = "2-4-2 분수만큼은 얼마인지 알아보기 (1)";
export const kinds = "2-4-4 진분수와 가분수 알아보기";
export const mixedNumbers = "2-4-5 대분수 알아보기";
export const fractionOrder = "2-4-6 분모가 같은 분수의 크기 비교";

// Preserve the named unit even for a whole or an improper fraction.
export const fraction = (count: number, parts: number) =>
  n(`\\frac{${count}}{${parts}}`);
export const mixed = (whole: number, numerator: number, denominator: number) =>
  n(`${whole}\\frac{${numerator}}{${denominator}}`);

export function shares(
  family: Omit<ReasoningFamily, "grade">,
): ReasoningFamily {
  return { ...family, grade: "초3", cases: family.cases.map(typeset) };
}

export function requireGivens(condition: boolean): asserts condition {
  if (!condition) throw Error("발문의 조건에 맞는 경우를 확인하세요.");
}
