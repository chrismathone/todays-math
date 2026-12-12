import { mathJosa } from "@/lib/elementary/format";
import type { ReasoningFamily } from "../types";
import { roman } from "../challenge/notation";

export { point, roman, segment } from "../challenge/notation";
export { fraction } from "../middle/shared";
export { mark } from "../m3Medium/shared";

export const angle = (name: string) => `\\angle${roman(name)}`;
export const arc = (name: string) => `\\overset{\\frown}{${roman(name)}}`;
export const line = (name: string) => `\\overleftrightarrow{${roman(name)}}`;
export const ray = (name: string) => `\\overrightarrow{${roman(name)}}`;
export const deg = (n: number | string) => `${n}^{\\circ}`;

export function degrees(values: readonly number[]): string {
  if (!values.length) throw new Error("가능한 각이 없습니다.");
  return [...new Set(values)]
    .sort((a, b) => a - b)
    .map((n) => `$${deg(n)}$`)
    .join(", ");
}

// Only positive integer givens occupy a # slot. All words, point labels,
// decorations and incidences belong to the grammar, including the question.
// There is no case lookup: each verifier receives just the captured numbers.
export function question(pattern: string) {
  const parts = pattern.split("#");
  const grammar = new RegExp(
    "^" +
      parts
        .map((s) => s.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&"))
        .join("([1-9]\\d{0,2})") +
      "$",
  );
  return {
    print(...ns: number[]) {
      if (
        ns.length !== parts.length - 1 ||
        ns.some((n) => !Number.isInteger(n) || n < 1 || n > 999)
      )
        throw new Error("출제 조건의 개수나 범위가 맞지 않습니다.");
      return parts.reduce((s, part, i) => s + ns[i - 1] + part);
    },
    read(content: string, figure?: Record<string, unknown>) {
      const printed = content.replace(/\s+/g, " ");
      const match = grammar.exec(printed);
      if (figure !== undefined || !match || match[0] !== printed)
        throw new Error("조건 또는 발문이 바뀌었습니다.");
      return match.slice(1).map(Number);
    },
  };
}

export function cyclic(
  family: Omit<ReasoningFamily, "grade" | "section">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중3",
    section: "원주각의 활용",
    cases: family.cases.map((c) => ({ ...c, steps: c.steps.map(mathJosa) })),
  };
}
