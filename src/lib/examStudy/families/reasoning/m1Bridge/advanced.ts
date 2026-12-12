import { mathJosa } from "@/lib/elementary/format";
import type { ReasoningFamily } from "../types";

export function advanced(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중1",
    difficulty: "심화상",
    cases: family.cases.map((row) => ({
      ...row,
      steps: row.steps.map(mathJosa),
    })),
  };
}
