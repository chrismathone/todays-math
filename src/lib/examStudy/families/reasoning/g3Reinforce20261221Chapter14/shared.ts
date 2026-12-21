import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch14-";
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const mul = (a: number, b: number) =>
  m(String.raw`${a}\times${b}=${a * b}`);
export const add = (a: number, b: number) => m(`${a}+${b}=${a + b}`);
export const sub = (a: number, b: number) => m(`${a}-${b}=${a - b}`);
export const tens = (n: number) => Math.floor(n / 10);
export const ones = (n: number) => n % 10;
export const hundreds = (n: number) => Math.floor(n / 100);
export const firstCarry = (n: number, k: number) => tens(ones(n) * k);
export const tensAfter = (n: number, k: number) =>
  tens(n) * k + firstCarry(n, k);
export const hasCarry = (
  n: number,
  k: number,
  fromOnes: boolean,
  fromTens: boolean,
) => ones(n) * k >= 10 === fromOnes && n * k >= 100 === fromTens;

export function columns(n: number, k: number) {
  const loose = ones(n) * k;
  const bundles = tens(n) * k;
  const after = bundles + tens(loose);
  return `낱개는 ${mul(ones(n), k)}개이다. 여기에서 십 ${m(tens(loose))}묶음을 올리고 낱개 ${m(ones(loose))}개를 남긴다. 처음 십 묶음은 ${mul(tens(n), k)}개이고, 올린 몫까지 더하면 ${add(bundles, tens(loose))}묶음이다. 이 십 묶음을 백 ${m(tens(after))}묶음과 십 ${m(ones(after))}묶음으로 나타내면 전체는 ${m(n * k)}개이다.`;
}

export const prerequisite = {
  add: "e3-1-1-1-c2",
  subtract: "e3-1-1-3-c2",
  exchange: "e3-1-1-3-c1",
  equalGroups: "e3-1-3-1-c1",
  inverse: "e3-1-3-2-c2",
  tables: "e3-1-3-4-c1",
  tens: "e3-1-4-1-c2",
  split: "e3-1-4-2-c2",
  hundreds: "e3-1-4-3-c2",
  carry: "e3-1-4-4-c2",
} as const;

const sections = [
  "1-4-1 (몇십)×(몇)",
  "1-4-2 올림이 없는 (몇십몇)×(몇)",
  "1-4-3 십의 자리에서 올림이 있는 (몇십몇)×(몇)",
  "1-4-4 일의 자리에서 올림이 있는 (몇십몇)×(몇)",
  "1-4-5 십의 자리와 일의 자리에서 올림이 있는 (몇십몇)×(몇)",
] as const;

type Evidence = readonly [number, number, number];
type Model = [readonly number[], MethodMark, MethodMark, MethodMark];

export function family<const Given extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5;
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
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const pattern = new RegExp(
    "^" +
      neutral(prompt)
        .split("@")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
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
      const parts = pattern.exec(neutral(content));
      requireCondition(parts !== null);
      const values = parts.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, evidence] = solve(values as unknown as Given);
      return proof(answer(result), ...evidence);
    },
  });
}
