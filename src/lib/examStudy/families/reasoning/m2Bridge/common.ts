import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, medium } from "../m2Medium/common";
export { coefficient, factor, ratio, signed } from "../m2Depth/shared";
export { fraction, gcd, tuples } from "../middle/shared";

export const lengthSection = "일차함수의 활용(온도, 길이)";
export const decimalSection = "순환소수의 분수 표현";
export const systemSection = "연립방정식의 풀이의 응용";
export const applicationSection = "일차함수의 활용(속력, 도형, 기타)";

// The grammar accepts the whole printed question. In particular a period inside
// a recurring decimal is not a sentence separator. Digit limits live in each rule.
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  ...rules: (RegExp | string)[]
): string[][] {
  const parts = content.slice(0, -1).split(". ");
  if (
    figure !== undefined ||
    !content.endsWith(".") ||
    parts.length !== rules.length
  )
    throw Error("발문의 문장 수나 형식이 맞지 않습니다.");
  return rules.map((rule, i) => {
    const part = parts[i];
    if (typeof rule === "string") {
      if (part === rule) return [];
    } else {
      const match = rule.exec(part);
      if (match?.[0] === part) return match.slice(1);
    }
    throw Error("발문의 조건을 온전히 읽을 수 없습니다.");
  });
}

export function advanced(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중2",
    difficulty: "심화상",
    cases: family.cases.map((row) => ({
      ...row,
      steps: row.steps.map(reasoningJosa),
    })),
  };
}
