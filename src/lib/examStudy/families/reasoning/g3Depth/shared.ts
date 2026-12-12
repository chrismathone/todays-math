import { expr, n } from "@/lib/elementary/format";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase } from "../types";

export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Show only exact equalities. For a division with a remainder, show the
// product and the subtraction separately, never a rounded quotient.
export const times = (a: number, b: number) =>
  expr(a + "\\times" + b + "=" + a * b);
export const plus = (a: number, b: number) => expr(a + "+" + b + "=" + (a + b));
export const minus = (a: number, b: number) =>
  expr(a + "-" + b + "=" + (a - b));

function format(text: string) {
  return reasoningJosa(
    text.replace(/\$[^$\n]+\$|\d+/g, (part) =>
      part.startsWith("$") ? part : n(part),
    ),
  );
}

function rubric(mark: MethodMark): MethodMark {
  return {
    full: format(mark.full),
    partial: format(mark.partial),
    alternative: format(mark.alternative),
    error: format(mark.error),
  };
}

export function typeset(item: ReasoningCase): ReasoningCase {
  const [a, b, ...rest] = item.methods;
  return {
    ...item,
    content: format(item.content),
    answer: format(item.answer),
    steps: item.steps.map(format),
    methods: [rubric(a), rubric(b), ...rest.map(rubric)],
  };
}

// The solvers accept the whole printed question, including the stated goal.
// A trailing newline, a changed rule or an extra drawing is a different task.
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  pattern: RegExp,
) {
  const match = pattern.exec(content);
  if (
    figure != null ||
    !match ||
    match[0] !== content ||
    reasoningJosa(content) !== content
  )
    throw new Error("발문의 조건을 확인하세요.");
  return match.slice(1);
}

export function only<T>(items: readonly T[]): T {
  if (items.length !== 1) throw new Error("답이 하나로 정해지지 않습니다.");
  return items[0]!;
}
