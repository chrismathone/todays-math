import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningFamily } from "../types";

/** The printed grammar is the entire input to each solver. */
export function read(
  text: string,
  pattern: RegExp,
  figure?: Record<string, unknown>,
) {
  const match = pattern.exec(text);
  if (
    figure !== undefined ||
    !match ||
    match[0] !== text ||
    mathJosa(text) !== text
  )
    throw new Error("초등 서술형 발문 또는 자료가 바르지 않습니다.");
  return match.slice(1);
}

export function check(condition: unknown): asserts condition {
  if (!condition) throw new Error("초등 서술형의 조건이 맞지 않습니다.");
}

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return {
    full: mathJosa(full),
    partial: mathJosa(partial),
    alternative: mathJosa(alternative),
    error: mathJosa(error),
  };
}

export function medium(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "초4",
    difficulty: "심화중",
    cases: family.cases.map((task) => ({
      ...task,
      content: mathJosa(task.content),
      steps: task.steps.map(mathJosa),
    })),
  };
}
