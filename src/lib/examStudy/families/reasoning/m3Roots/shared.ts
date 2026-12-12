import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningFamily } from "../types";

export {
  coefficient,
  list,
  operand,
  pairs,
  root,
  signed,
} from "../m3Medium/shared";

// Typeset only the letters in a math span. KaTeX commands remain intact.
function roman(text: string) {
  return text.replace(/\$[^$\n]+\$/g, (span) =>
    span.replace(/\\[A-Za-z]+|[A-Za-z]/g, (token) =>
      token.length === 1 ? `\\mathrm{${token}}` : token,
    ),
  );
}

const print = (text: string) => roman(mathJosa(text));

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
      const plain = line.replace(/\\mathrm\{([A-Za-z])\}/g, "$1");
      if (figure !== undefined || roman(plain) !== line)
        throw new Error("발문의 수식 표기를 확인해야 합니다.");
      return print(author.solve(plain));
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
