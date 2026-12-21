import { n, unitNum } from "@/lib/elementary/format";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { n, mark, requireCondition };
export { only } from "../foundations/shared";
export { range } from "../lessons/shared";

export const prefix = "reasoning-g3-r20261221-ch25-";
export const list = (values: readonly number[]) => values.map(n).join(", ");
export const add = (...values: number[]) =>
  n(values.join("+") + "=" + values.reduce((total, value) => total + value, 0));
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) =>
  n(String.raw`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) =>
  n(String.raw`${a}\div${b}=${a / b}`);
export const ml = (value: number) => unitNum(value, "mL");
export const l = (value: number) => unitNum(value, "L");
export const g = (value: number) => unitNum(value, "g");
export const kg = (value: number) => unitNum(value, "kg");
export const ton = (value: number) => unitNum(value, "t");
export const volume = (value: number) => mixed(value, "L", "mL");
export const weight = (value: number) => mixed(value, "kg", "g");

function mixed(value: number, major: string, minor: string) {
  const whole = Math.floor(value / 1000);
  const rest = value % 1000;
  if (!whole) return unitNum(rest, minor);
  if (!rest) return unitNum(whole, major);
  return n(String.raw`${whole}\,\mathrm{${major}}\ ${rest}\,\mathrm{${minor}}`);
}

export const p = {
  add: "e3-1-1-1-c2",
  carry: "e3-1-1-1-c1",
  borrow: "e3-1-1-3-c1",
  subtract: "e3-1-1-3-c2",
  share: "e3-1-3-1-c1",
  inverse: "e3-1-3-3-c1",
  multiply: "e3-2-1-1-c2",
  remainder: "e3-2-2-3-c3",
  full: "e3-2-5-1-c1",
  sameCup: "e3-2-5-1-c3",
  capacityUnits: "e3-2-5-2-c3",
  capacityCompare: "e3-2-5-2-c4",
  sameWeight: "e3-2-5-4-c3",
  weightUnits: "e3-2-5-5-c4",
} as const;

const sections = [
  "2-5-1 들이 비교하기",
  "2-5-2 들이의 단위",
  "2-5-3 들이의 합과 차",
  "2-5-4 무게 비교하기",
  "2-5-5 무게의 단위",
  "2-5-6 무게의 합과 차",
] as const;

type Evidence = readonly [
  readonly (number | string)[],
  readonly (number | string)[],
  readonly (number | string)[],
];

export function family<const Given extends readonly number[], Result>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  answer(result: Result): string;
  explain(given: Given): [Result, MethodMark, MethodMark, MethodMark];
  solve(given: Given): [Result, Evidence];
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
    const text = prompt.replace(/@/g, () => String(values[index++]));
    requireCondition(index === values.length);
    return reasoningJosa(text);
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
      return proof(reasoningJosa(answer(result)), ...evidence);
    },
  });
}
