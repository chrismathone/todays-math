import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningFamily } from "../types";

// All symbols in this set are algebraic variables, without geometric labels.
export function radicals(
  family: Omit<ReasoningFamily, "grade" | "section">,
): ReasoningFamily {
  const polish = mathJosa;
  const printedMark = (m: MethodMark): MethodMark => ({
    full: polish(m.full),
    partial: polish(m.partial),
    alternative: polish(m.alternative),
    error: polish(m.error),
  });
  return {
    ...family,
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    cases: family.cases.map((item) => ({
      ...item,
      content: item.content,
      answer: item.answer,
      steps: item.steps.map(polish),
      methods: [
        printedMark(item.methods[0]),
        printedMark(item.methods[1]),
        ...item.methods.slice(2).map(printedMark),
      ] as const,
    })),
    solve(content, figure) {
      if (figure !== undefined || content.includes("\\mathrm"))
        throw Error("발문의 기호 또는 그림을 확인해야 합니다.");
      return family.solve(content);
    },
  };
}

export type Relation = ">" | "<" | "\\ge" | "\\le";

export const testRelation = (left: number, sign: Relation, right: number) =>
  sign === ">"
    ? left > right
    : sign === "<"
      ? left < right
      : sign === "\\ge"
        ? left >= right
        : left <= right;
