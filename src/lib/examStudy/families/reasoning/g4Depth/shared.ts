import { n } from "@/lib/elementary/format";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase } from "../types";

export const multiplication = "1-3-2 (세 자리 수)×(두 자리 수)의 계산";
export const quadrilateralAngles = "1-2-6 사각형의 네 각의 크기의 합 알아보기";
export const quadrilaterals = "2-4-7 여러 가지 사각형";

export function range(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export const numbers = (values: readonly number[]) => values.map(n).join(", ");
export const times = (a: number, b: number) => `$${a}\\times${b}=${a * b}$`;
export const degrees = (angle: number) => `$${angle}^\\circ$`;
export const angle = (name: string) => `$\\angle\\mathrm{${name}}$`;
export const point = (name: string) => `$\\mathrm{${name}}$`;
export const length = (name: string) => `$\\overline{\\mathrm{${name}}}$`;

// Preserve authored math spans. This also fixes particles following a calculation.
const print = (s: string) =>
  reasoningJosa(
    s.replace(/\$[^$\n]+\$|\d+/g, (part) =>
      part.startsWith("$") ? part : n(part),
    ),
  );

function typesetMark(mark: MethodMark): MethodMark {
  return {
    full: print(mark.full),
    partial: print(mark.partial),
    alternative: print(mark.alternative),
    error: print(mark.error),
  };
}

export function typeset(item: ReasoningCase): ReasoningCase {
  const [first, second, ...rest] = item.methods;
  return {
    ...item,
    content: print(item.content),
    answer: print(item.answer),
    steps: item.steps.map(print),
    methods: [
      typesetMark(first),
      typesetMark(second),
      ...rest.map(typesetMark),
    ],
  };
}

// The solvers parse only the printed question. Changing or adding a condition
// (including an unexpected diagram) must not leave a successful partial match.
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  grammar: RegExp,
) {
  const match = grammar.exec(content);
  if (figure != null || !match || match[0] !== content)
    throw new Error("발문의 조건을 확인하세요.");
  return match.slice(1);
}

export function nonempty<T>(values: T[]) {
  if (!values.length) throw new Error("조건에 맞는 답이 없습니다.");
  return values;
}

export function only<T>(values: T[]) {
  if (values.length !== 1) throw new Error("답이 하나로 정해지지 않습니다.");
  return values[0];
}
