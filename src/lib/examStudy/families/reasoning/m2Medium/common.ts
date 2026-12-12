import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { fraction } from "../middle/shared";

export const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark => ({
  full: reasoningJosa(full),
  partial: reasoningJosa(partial),
  alternative: reasoningJosa(alternative),
  error: reasoningJosa(error),
});

export function medium(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중2",
    difficulty: "심화중",
    cases: family.cases.map((task) => ({
      ...task,
      steps: task.steps.map(reasoningJosa),
    })),
  };
}

// The independent solvers accept complete, punctuated sentences. Only short,
// positive integer givens are printed. A family bounds its own search further.
export function read(
  text: string,
  figure: Record<string, unknown> | undefined,
  ...grammar: (RegExp | string)[]
): string[][] {
  const sentences = text.slice(0, -1).split(". ");
  if (
    figure !== undefined ||
    !text.endsWith(".") ||
    sentences.length !== grammar.length ||
    /(?:^|\D)0|\d{6}/.test(text)
  )
    throw new Error("발문 형식과 조건을 확인하세요.");
  return grammar.map((rule, index) => {
    const sentence = sentences[index];
    if (typeof rule === "string") {
      if (sentence === rule) return [];
    } else {
      const match = rule.exec(sentence);
      if (match && match[0] === sentence) return match.slice(1);
    }
    throw new Error("발문의 조건이 완전하지 않습니다.");
  });
}

export function numbers(text: string): number[] {
  return Array.from(text.matchAll(/\d+/g), (m) => Number(m[0]));
}
