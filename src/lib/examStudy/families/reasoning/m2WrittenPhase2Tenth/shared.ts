import type { ReasoningFamily } from "../types";

export { list, mark, read } from "../m1Medium/shared";

export const tex = String.raw;
export const inequalities = "부등식";
export const numbers = "일차부등식의 활용(수, 평균, 정가)";
export const counts = "일차부등식의 활용(개수, 예금액, 유리한 방법)";
export const salinity = "일차부등식의 활용(농도)";

export function written(
  family: Omit<ReasoningFamily, "grade" | "difficulty" | "directSelectionOnly">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중2",
    difficulty: "심화하",
    directSelectionOnly: true,
  };
}
