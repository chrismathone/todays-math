import { typeset } from "../g4Depth/shared";
import { check } from "../g4Medium/common";
import type { ReasoningFamily } from "../types";

export { numbers, only, range } from "../g4Depth/shared";
export { check, mark } from "../g4Medium/common";

export const bars = "1-5-1 막대그래프 알아보기";
export const lines = "2-5-1 꺾은선그래프 알아보기";
export const patterns = "1-6-1 수의 배열에서 규칙 찾기";
export const equals = "1-6-5 등호(=)를 사용하여 나타내기";

export function family(
  source: Omit<ReasoningFamily, "grade">,
): ReasoningFamily {
  return { ...source, grade: "초4", cases: source.cases.map(typeset) };
}

// Each rule consumes a complete printed sentence. The solvers receive no
// case number, author parameters or stored solution.
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  ...rules: (RegExp | string)[]
) {
  const sentences = content.slice(0, -1).split(". ");
  check(
    figure === undefined &&
      content.endsWith(".") &&
      sentences.length === rules.length,
  );
  return rules.map((rule, i) => {
    if (typeof rule === "string") {
      check(sentences[i] === rule);
      return [];
    }
    const match = rule.exec(sentences[i]);
    check(match && match[0] === sentences[i]);
    return match.slice(1);
  });
}

export const values = (list: string) => list.match(/\d+/g)!.map(Number);
