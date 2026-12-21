import { n } from "@/lib/elementary/format";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, n, only, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch21-";
export const add = (...terms: number[]) =>
  n(terms.join("+") + "=" + terms.reduce((total, term) => total + term, 0));
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) =>
  n(String.raw`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) =>
  n(String.raw`${a}\div${b}=${a / b}`);
export const list = (values: readonly number[]) => values.map(n).join(", ");
export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
export const units = (value: number) => value % 10;
export const tens = (value: number) => Math.floor(value / 10) % 10;
export const hundreds = (value: number) => Math.floor(value / 100) % 10;
export const divFloor = (a: number, b: number) => Math.floor(a / b);
export const carry = (value: number) => divFloor(value, 10);
export const noCarry = (value: number, count: number) =>
  [units(value), tens(value), hundreds(value)].every(
    (digit) => digit * count < 10,
  );

export function split(value: number, count: number) {
  const parts = [hundreds(value) * 100, tens(value) * 10, units(value)];
  return `${parts.map((part) => mul(part, count)).join(", ")}이고, 이 값을 합치면 ${add(...parts.map((part) => part * count))}이다.`;
}

export function regroup(value: number, count: number) {
  const ones = units(value) * count;
  const afterTens = tens(value) * count + carry(ones);
  const afterHundreds = hundreds(value) * count + carry(afterTens);
  return `낱개의 곱은 ${mul(units(value), count)}이므로 십으로 ${n(carry(ones))}을 올리고 낱개 ${n(units(ones))}를 남긴다. 십의 곱 ${mul(tens(value), count)}에 올린 수를 더하면 ${add(tens(value) * count, carry(ones))}묶음이므로 백으로 ${n(carry(afterTens))}을 올리고 십 ${n(units(afterTens))}을 남긴다. 백의 곱 ${mul(hundreds(value), count)}에 올린 수를 더하면 ${add(hundreds(value) * count, carry(afterTens))}묶음이다. 천 ${n(carry(afterHundreds))}개, 백 ${n(units(afterHundreds))}개와 남은 십과 낱개를 합해 ${n(value * count)}이 된다.`;
}

export function partials(value: number, count: number) {
  const tensCount = tens(count) * 10;
  const rest = units(count);
  return `${n(count)}을 ${n(tensCount)}과 ${n(rest)}로 나누면 두 부분 곱은 ${mul(value, tensCount)}, ${mul(value, rest)}이다. 두 값을 더한 ${add(value * tensCount, value * rest)}이 전체이다.`;
}

export const p = {
  add: "e3-1-1-1-c2",
  subtract: "e3-1-1-3-c2",
  borrow: "e3-1-1-3-c1",
  inverse: "e3-1-3-2-c1",
  groups: "e3-1-3-1-c1",
  dozens: "e3-1-4-1-c1",
  split: "e3-1-4-2-c2",
  onesCarry: "e3-1-4-4-c2",
  bothCarry: "e3-1-4-5-c2",
  mm: "e3-1-5-1-c2",
  hundreds: "e3-2-1-1-c2",
  tensFactor: "e3-2-1-3-c1",
} as const;

const sections = [
  "2-1-1 (세 자리 수)×(한 자리 수) (1)",
  "2-1-2 (세 자리 수)×(한 자리 수) (2)",
  "2-1-3 (몇십)×(몇십), (몇십몇)×(몇십), (몇)×(몇십몇)",
  "2-1-4 (몇십몇)×(몇십몇)",
] as const;

type Facts = readonly string[];
type Evidence = readonly [Facts, Facts, Facts];
type Model = [readonly number[], MethodMark, MethodMark, MethodMark];

export function family<const Given extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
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
