import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningFamily } from "../types";

// Authors write plain algebra. Only letters in inline formulas are typeset,
// never a TeX command or Korean prose. Segment bars remain explicit.
function upright(text: string) {
  return text.replace(
    /\$([^$\n]+)\$/g,
    (_, formula: string) =>
      `$${formula.replace(/\\[a-zA-Z]+|[a-zA-Z]+/g, (part) =>
        part.startsWith("\\") ? part : `\\mathrm{${part}}`,
      )}$`,
  );
}

export function radicals(
  family: Omit<ReasoningFamily, "grade" | "section">,
): ReasoningFamily {
  const polish = (s: string) => upright(mathJosa(s));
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
      content: upright(item.content),
      answer: upright(item.answer),
      steps: item.steps.map(polish),
      methods: [
        printedMark(item.methods[0]),
        printedMark(item.methods[1]),
        ...item.methods.slice(2).map(printedMark),
      ] as const,
    })),
    solve(content, figure) {
      const plain = content.replace(/\\mathrm\{([a-zA-Z]+)\}/g, "$1");
      if (figure !== undefined || upright(plain) !== content)
        throw Error("발문의 기호 또는 그림을 확인해야 합니다.");
      return upright(family.solve(plain));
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
