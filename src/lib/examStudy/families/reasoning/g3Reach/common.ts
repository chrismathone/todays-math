import type { ReasoningFamily } from "../types";
import { typeset } from "../g3Depth/shared";
import { n } from "@/lib/elementary/format";

export { range, only, plus, minus, times } from "../g3Depth/shared";
export { mark, list } from "../g3Medium/common";

export const division = "1-3-1 똑같이 나누기";
export const partition = "1-6-1 똑같이 나누기";

export function reach(author: Omit<ReasoningFamily, "grade">): ReasoningFamily {
  return { ...author, grade: "초3", cases: author.cases.map(typeset) };
}

/** These text-only problems have no external givens. Match the complete
 * page, including instructions, before evaluating any bounded search. */
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  pattern: RegExp,
) {
  const match = pattern.exec(content);
  if (figure !== undefined || !match || match[0] !== content)
    throw new Error("발문의 조건을 확인하세요.");
  return match.slice(1);
}

export const tuple = (values: readonly number[]) => n(`(${values.join(", ")})`);
export const divide = (total: number, count: number) => {
  if (count < 1 || total % count !== 0)
    throw new Error("똑같이 나눌 수 없습니다.");
  return n(`${total}\\div${count}=${total / count}`);
};
export const sum = (values: readonly number[]) =>
  values.reduce((total, x) => total + x, 0);
export const addition = (values: readonly number[]) =>
  n(`${values.join("+")}=${sum(values)}`);

export const decimals = "1-6-6 소수 알아보기";
export const capacity = "2-5-1 들이 비교하기";

// Keep tenths as counts of small pieces. Whole numbers on the printed
// cards use no decimal point, and no decimal arithmetic reaches a solution.
export const notation = (pieces: number) =>
  pieces % 10
    ? `${Math.floor(pieces / 10)}.${pieces % 10}`
    : String(pieces / 10);
export const decimal = (pieces: number) => n(notation(pieces));
