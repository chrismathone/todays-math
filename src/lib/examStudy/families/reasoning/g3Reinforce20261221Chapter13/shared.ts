import { written } from "../foundations/shared";
import { proof, requireCondition, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, only, range, requireCondition } from "../lessons/shared";

export const prefix = "reasoning-g3-r20261221-ch13-";
export const sections = [
  "1-3-1 똑같이 나누기",
  "1-3-2 곱셈과 나눗셈의 관계",
  "1-3-3 나눗셈의 몫을 곱셈식으로 구하기",
  "1-3-4 나눗셈의 몫을 곱셈구구로 구하기",
] as const;

export const p = {
  add: "e3-1-1-1-xc4",
  subtract: "e3-1-1-3-xc1",
  share: "e3-1-3-1-c1",
  quotient: "e3-1-3-1-c4",
  whole: "e3-1-3-1-c5",
  divisor: "e3-1-3-1-c6",
  relation: "e3-1-3-2-c1",
  reciprocal: "e3-1-3-2-c2",
  missing: "e3-1-3-3-c1",
  confirm: "e3-1-3-3-c3",
} as const;

export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const times = String.raw`\times `;
export const div = String.raw`\div `;
export const blank = String.raw`\square`;
export const add = (a: number, b: number) => m(`${a}+${b}=${a + b}`);
export const sub = (a: number, b: number) => m(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) => m(`${a}${times}${b}=${a * b}`);
export const divide = (a: number, b: number) => m(`${a}${div}${b}=${a / b}`);
export const names = ["가", "나", "다", "라"] as const;

type Evidence = string | number | readonly (string | number)[];
type Values = readonly number[];
type Model = readonly [Values, MethodMark, MethodMark, MethodMark];
type Check = readonly [Values, Evidence, Evidence, Evidence];

type Definition<Givens extends Values> = {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Givens[];
  answer(values: Values): string;
  model(values: Givens): Model;
  check(values: Givens): Check;
};

function neutral(text: string) {
  return text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
}

export function family<const Givens extends Values>({
  key,
  lesson,
  prompt,
  editions,
  answer,
  model,
  check,
  ...metadata
}: Definition<Givens>): ReasoningFamily {
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: Values) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }

  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = model(values);
      const solution = response(answer(result), ...methods);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps: [...solution.steps, solution.answer].flatMap((line) =>
          line.split(/(?<=\.) /),
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, ...evidence] = check(values as unknown as Givens);
      return proof(answer(result), ...evidence);
    },
  });
}

export function grouping(total: number, size: number) {
  requireCondition(size >= 1 && total >= size && total % size === 0);
  return Array.from({ length: total / size }, (_, index) => (index + 1) * size);
}
