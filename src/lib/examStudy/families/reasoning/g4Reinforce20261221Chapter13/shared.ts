import { mark, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { checks } from "./checks";
import { prefix } from "./targets";

export { only } from "../foundations/shared";
export { range } from "../lessons/shared";

const chapter = [
  "(세 자리 수)×(몇십)의 계산",
  "(세 자리 수)×(두 자리 수)의 계산",
  "곱셈의 어림셈",
  "몇십으로 나누기",
  "몇십몇으로 나누기 (1)",
  "몇십몇으로 나누기 (2)",
  "나눗셈의 어림셈",
] as const;

export const math = (value: string | number) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(math).join(", ");
export const mul = (a: number, b: number) => math(`${a}\\times${b}=${a * b}`);
export const div = (a: number, b: number) => math(`${a}\\div${b}=${a / b}`);
export const add = (a: number, b: number) => math(`${a}+${b}=${a + b}`);
export const sub = (a: number, b: number) => math(`${a}-${b}=${a - b}`);
export const round = (n: number, unit: number) => Math.round(n / unit) * unit;

export const prior = {
  tens: "e3-1-4-1-c1",
  tenfold: "e3-2-1-3-c1",
  onesProduct: "e3-2-1-1-c2",
  splitProduct: "e3-2-1-4-c3",
  nearestTen: "e3-1-4-5-c3",
  grouping: "e3-1-3-1-c1",
  inverse: "e3-1-3-3-c1",
  exact: "e3-2-2-3-c2",
  remainder: "e3-2-2-3-c3",
  checkRemainder: "e3-2-2-4-c3",
  magnitude: "e4-1-1-7-c1",
  comparePlaces: "e4-1-1-7-c2",
  tensProduct: "e4-1-3-1-c2",
  twoDigitProduct: "e4-1-3-2-c2",
  estimateProduct: "e4-1-3-3-c1",
  bundleDivision: "e4-1-3-4-c2",
  exactCheck: "e4-1-3-5-c2",
  divisionRemainder: "e4-1-3-6-c2",
} as const;

export const method = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
) => mark(full, partial, alternative, error);
export function model(...args: Parameters<typeof response>) {
  const parsed = response(...args);
  return {
    ...parsed,
    steps: parsed.steps.flatMap((line) => line.split(/(?<=\.) /u)),
  };
}

type Lesson = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type FourEditions<V> = readonly [V, V, V, V];

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: Lesson;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: FourEditions<V>;
  solve(values: V): ReturnType<typeof model>;
}) {
  const { key, lesson, prompt, editions, solve, ...metadata } = config;
  const check = checks[key];
  requireCondition(check !== undefined);
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,5})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(values.length + 1 === parts.length);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초4",
    section: `1-3-${lesson} ${chapter[lesson - 1]}`,
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...solve(values),
    })),
    inspect(content) {
      const tokens = grammar.exec(neutral(content));
      requireCondition(tokens !== null);
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values);
    },
  });
}
