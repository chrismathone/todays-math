import { n } from "@/lib/elementary/format";
import type { ReasoningFamily } from "../types";
import { typeset } from "../g3Depth/shared";

export { read, range, only, plus, minus, times } from "../g3Depth/shared";
export { mark, frac, comparison, circle, cm } from "../g3Medium/common";
export const square = "1-2-5 정사각형 알아보기";

export const list = (numbers: readonly number[], unit = "") =>
  numbers.map((value) => n(value) + unit).join(", ");

export function bridge(
  family: Omit<ReasoningFamily, "grade">,
): ReasoningFamily {
  return { ...family, grade: "초3", cases: family.cases.map(typeset) };
}
