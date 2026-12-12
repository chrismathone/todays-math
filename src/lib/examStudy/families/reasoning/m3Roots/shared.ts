import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export {
  coefficient,
  list,
  operand,
  pairs,
  root,
  signed,
} from "../m3Medium/shared";

// Lowercase algebraic variables stay italic. Geometric labels and units
// have their own role-aware typesetting at the output boundary.
const print = reasoningJosa;

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return {
    full: print(full),
    partial: print(partial),
    alternative: print(alternative),
    error: print(error),
  };
}

export function roots(
  author: Omit<ReasoningFamily, "grade" | "section">,
): ReasoningFamily {
  return {
    ...author,
    grade: "중3",
    section: "제곱근의 뜻과 성질",
    insight: print(author.insight),
    cases: author.cases.map((task) => ({
      ...task,
      content: print(task.content),
      steps: task.steps.map(print),
      answer: print(task.answer),
    })),
    solve(content, figure) {
      const line = content.replace(/\s+/g, " ");
      if (figure !== undefined || /\\mathrm\{[a-z]\}/.test(line))
        throw new Error("발문의 수식 표기를 확인해야 합니다.");
      return print(author.solve(line));
    },
  };
}

/** Every number has a finite print grammar, including on non-authored inputs. */
export function read(line: string, pattern: RegExp) {
  const match = pattern.exec(line);
  if (!match || match[0] !== line)
    throw new Error("발문 전체와 수식을 확인해야 합니다.");
  return match.slice(1);
}
