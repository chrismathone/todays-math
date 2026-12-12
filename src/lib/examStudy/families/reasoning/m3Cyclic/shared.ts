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
function question(pattern: string) {
  const parts = pattern.split("#");
  const grammar = new RegExp(
    "^" +
      parts
        .map((s) => s.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&"))
        .join("([1-9]\\d{0,2})") +
      "$",
  );
  return {
    grammar,
    print(...ns: number[]) {
      if (
        ns.length !== parts.length - 1 ||
        ns.some((n) => !Number.isInteger(n) || n < 1 || n > 999)
      )
        throw new Error("출제 조건의 개수나 범위가 맞지 않습니다.");
      return parts.reduce((s, part, i) => s + ns[i - 1] + part);
    },
  };
}

// Grammar alternatives are products of visible measurements and goals.
// They are independent of the authored numbers. A verifier must recognise
// the actual data and target even for values never used in a printed case.
export function questions<A extends string, B extends string, C extends string>(
  first: readonly A[],
  second: readonly B[],
  goals: readonly C[],
  pattern: (a: A, b: B, goal: C) => string,
) {
  // Rotate the requested quantity between adjacent groups so that the
  // same target is used with both positions in alternating data sets.
  const forms = first.flatMap((a, i) =>
    second.flatMap((b, j) =>
      goals.map((_, k) => {
        const goal = goals[(k + i + j) % goals.length];
        return { a, b, goal, ...question(pattern(a, b, goal)) };
      }),
    ),
  );
  return {
    at(i: number) {
      return forms[i];
    },
    read(content: string, figure?: Record<string, unknown>) {
      if (figure !== undefined)
        throw new Error("그림을 사용하지 않는 문항입니다.");
      const printed = content.replace(/\s+/g, " ");
      for (const { a, b, goal, grammar } of forms) {
        const match = grammar.exec(printed);
        if (match && match[0] === printed)
          return { a, b, goal, values: match.slice(1).map(Number) };
      }
      throw new Error("주어진 수치의 뜻이나 구할 대상이 바뀌었습니다.");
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
