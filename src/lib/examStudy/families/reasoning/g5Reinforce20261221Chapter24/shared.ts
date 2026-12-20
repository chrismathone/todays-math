import {
  mark,
  proof,
  range,
  requireCondition,
  response,
} from "../lessons/shared";
import { written } from "../foundations/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

const sections = [
  "(1보다 작은 소수)×(자연수)의 계산",
  "(1보다 큰 소수)×(자연수)의 계산",
  "(자연수)×(1보다 작은 소수)의 계산",
  "(자연수)×(1보다 큰 소수)의 계산",
  "(1보다 작은 소수)×(1보다 작은 소수)의 계산",
  "(1보다 큰 소수)×(1보다 큰 소수)의 계산",
  "곱의 소수점의 위치",
] as const;

export const m = (value: number | string) => `$${value}$`;
export const decimal = (value: number, places = 1) => value / 10 ** places;
export const eq = (left: string, right: number) => m(`${left}=${right}`);
export const list = (values: readonly number[]) => m(values.join(", "));
export const pair = (a: number, b: number) => m(`(${a}, ${b})`);
export const mul = (a: number, b: number, value = a * b) =>
  eq(`${a}\\times${b}`, value);
export const area = (value: number) => m(`${value}\\,\\mathrm{m}^2`);
export const roundUnit = (tenths: number) => Math.floor((tenths + 5) / 10);
export { only } from "../foundations/shared";
export { range };

export const place = "e4-2-3-1-c4";
export const compare = "e4-2-3-2-c1";
export const subtract = "e4-2-3-7-c1";
export const add = "e4-2-3-6-c1";
export const wholeDifference = "e3-1-1-3-c2";
export const wholeAddition = "e3-1-1-1-c2";
export const fixedSum = "e4-1-6-4-c2";
export const repeat = "e4-1-6-2-c1";
export const growth = "e4-1-6-3-c2";
export const balance = "e4-1-6-5-c2";
export const divide = "e3-1-3-2-c1";
export const remainder = "e3-2-2-3-c1";
export const multiples = "e5-1-2-5-c1";
export const interval = "e5-2-1-1-c3";
export const openEnd = "e5-2-1-2-c3";
export const whole = "e5-2-1-3-c3";
export const rounding = "e5-2-1-6-c1";
export const areaRule = "e5-1-6-2-c2";

export function row(full: string, partial: string, error: string): MethodMark {
  return mark(
    full,
    partial,
    "같은 중간값이나 판단을 뜻이 같은 식 또는 말로 설명한다.",
    error,
  );
}

type Givens = readonly [number, ...number[]];
type Rows = readonly [MethodMark, MethodMark, MethodMark];

/**
 * A slot is a displayed natural number (@) or a decimal in tenths (@t),
 * hundredths (@h), or thousandths (@s). The rules work in integer place units.
 * Verification reconstructs those units from the printed problem.
 */
export function family<const V extends Givens>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly [V, V, V, V];
  answer(values: V): string;
  explain(values: V): Rows;
}) {
  const { key, lesson, prompt, editions, answer, explain, ...source } = config;
  const places: Readonly<Record<string, number>> = { t: 1, h: 2, s: 3 };
  const scales = [...prompt.matchAll(/@([ths]?)/g)].map(
    ([, scale]) => places[scale] ?? 0,
  );
  const neutral = (line: string) =>
    line.replace(/\$(으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/gu, "$~");
  const grammar = new RegExp(
    "^" +
      neutral(prompt)
        .split(/@[ths]?/g)
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d+(?:\\.\\d+)?)") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(values.length === scales.length);
    let i = 0;
    return reasoningJosa(
      prompt.replace(/@[ths]?/g, () => {
        const index = i++;
        return String(decimal(values[index], scales[index]));
      }),
    );
  }
  function parse(content: string) {
    // Accept the correct printed particle after a number in a slot.
    const match = grammar.exec(neutral(content));
    requireCondition(match !== null);
    const values = match
      .slice(1)
      .map((value, i) => Math.round(Number(value) * 10 ** scales[i]));
    requireCondition(print(values) === content);
    requireCondition(
      editions.some(
        (edition) =>
          values.length === edition.length &&
          edition.every((value, i) => values[i] === value),
      ),
    );
    return values as unknown as V;
  }
  return written({
    ...source,
    id: "reasoning-g5-r20261221-ch24-" + key,
    grade: "초5",
    section: `2-4-${lesson} ${sections[lesson - 1]}`,
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const solved = response(answer(values), ...explain(values));
      return {
        ...solved,
        content: print(values),
        parameters: { values: [...values] },
        branch: key,
        steps: solved.steps.flatMap((line) => line.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const values = parse(content);
      return proof(
        answer(values),
        ...explain(values).map((criterion) =>
          criterion.full.split(/(?<=\.) /u),
        ),
      );
    },
  });
}
