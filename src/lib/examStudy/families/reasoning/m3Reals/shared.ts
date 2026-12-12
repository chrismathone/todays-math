import { mathJosa } from "@/lib/elementary/format";
import { fraction as reduced } from "../middle/shared";
import type { ReasoningFamily } from "../types";

export {
  mark,
  read,
  coefficient,
  operand,
  signed,
  root,
} from "../m3Medium/shared";

export function fraction(n: number, d: number) {
  return `${n < 0 ? "-" : ""}${reduced(Math.abs(n), d)}`;
}

export function reals(
  family: Omit<ReasoningFamily, "grade" | "section">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중3",
    section: "무리수와 실수",
    cases: family.cases.map((c) => ({ ...c, steps: c.steps.map(mathJosa) })),
  };
}

// The first term keeps its own sign. A coefficient of zero removes the term.
export function linear(entries: readonly (readonly [number, string])[]) {
  let result = "";
  for (const [a, variable] of entries) {
    if (!a) continue;
    if (a < 0) result += "-";
    else if (result) result += "+";
    if (!variable || Math.abs(a) !== 1) result += Math.abs(a);
    result += variable;
  }
  return result || "0";
}

export const formulas = (items: readonly (string | number)[]) =>
  items.map((item) => `$${item}$`).join(", ");
