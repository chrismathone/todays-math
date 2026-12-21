import { n } from "@/lib/elementary/format";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, n, only, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch16-";
export const add = (...terms: number[]) =>
  n(terms.join("+") + "=" + terms.reduce((total, term) => total + term, 0));
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) =>
  n(String.raw`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) =>
  n(String.raw`${a}\div${b}=${a / b}`);
export const fraction = (numerator: number, denominator: number) =>
  n(String.raw`\frac{${numerator}}{${denominator}}`);
export const decimal = (tenths: number) => n((tenths / 10).toFixed(1));
export const list = (values: readonly number[]) => values.map(n).join(", ");
export const less = (...values: string[]) =>
  n(values.map((value) => value.slice(1, -1)).join("<"));
export const F = String.raw;

export const p = {
  subtract: "e3-1-1-3-c2",
  borrow: "e3-1-1-3-c3",
  carry: "e3-1-1-1-c3",
  divide: "e3-1-3-1-c1",
  quotient: "e3-1-3-1-c4",
  morePeople: "e3-1-3-1-c8",
  groups: "e3-1-3-2-c1",
  tens: "e3-1-4-1-c1",
  mm: "e3-1-5-1-c2",
  equal: "e3-1-6-1-c1",
  total: "e3-1-6-1-c2",
  denom: "e3-1-6-2-c2",
  numer: "e3-1-6-2-c3",
  reference: "e3-1-6-2-c5",
  copies: "e3-1-6-3-c2",
  whole: "e3-1-6-3-c3",
  sameOrder: "e3-1-6-4-c2",
  tenth: "e3-1-6-6-c3",
  regroup: "e3-1-6-6-c4",
} as const;

const sections = [
  "1-6-1 똑같이 나누기",
  "1-6-2 분수 알아보기(1)",
  "1-6-3 분수 알아보기(2)",
  "1-6-4 분모가 같은 분수의 크기 비교",
  "1-6-5 단위분수의 크기 비교",
  "1-6-6 소수 알아보기",
  "1-6-7 소수의 크기 비교",
] as const;

type Facts = readonly string[];
type Evidence = readonly [Facts, Facts, Facts];
type Model = [readonly number[], MethodMark, MethodMark, MethodMark];

export function family<const Given extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  answer(values: readonly number[]): string;
  explain(values: Given): Model;
  solve(values: Given): [readonly number[], Evidence];
}) {
  const { key, lesson, prompt, editions, answer, explain, solve, ...metadata } =
    config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const pattern = new RegExp(
    "^" +
      neutral(prompt)
        .split("@")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,3})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    let index = 0;
    const question = prompt.replace(/@/g, () => String(values[index++]));
    requireCondition(index === values.length);
    return reasoningJosa(question);
  };
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = explain(values);
      const solution = response(answer(result), ...methods);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /),
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, evidence] = solve(values as unknown as Given);
      return proof(answer(result), ...evidence);
    },
  });
}
