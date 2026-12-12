import { mathJosa } from "@/lib/elementary/format";
import type { ReasoningFamily } from "../types";
export {
  mark,
  read,
  root,
  signed,
  operand,
  coefficient,
  list,
} from "../m3Medium/shared";

export function real(
  family: Omit<ReasoningFamily, "grade" | "section">,
  section:
    | "무리수와 실수"
    | "근호를 포함한 식의 계산"
    | "제곱근의 뜻과 성질" = "무리수와 실수",
): ReasoningFamily {
  return {
    ...family,
    grade: "중3",
    section,
    cases: family.cases.map((c) => ({ ...c, steps: c.steps.map(mathJosa) })),
  };
}

export function sequence(first: number, last: number, gap = 1) {
  if (!Number.isInteger(gap) || gap <= 0 || last - first > 10000)
    throw new Error("나열 범위를 확인해야 합니다.");
  return Array.from(
    { length: Math.max(0, Math.floor((last - first) / gap) + 1) },
    (_, i) => first + i * gap,
  );
}
