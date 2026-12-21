import { simplify } from "@/lib/elementary/math";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only, range, requireCondition };

export const prefix = "reasoning-g6-r20261221-ch14-";
export const math = (value: number | string) => `$${value}$`;
export function calculation(parts: TemplateStringsArray, ...values: number[]) {
  return math(String.raw(parts, ...values));
}
export function f(top: number, bottom: number) {
  const [numerator, denominator] = simplify(top, bottom);
  return math(
    denominator === 1
      ? numerator
      : String.raw`\frac{${numerator}}{${denominator}}`,
  );
}
export const percent = (value: number) => math(`${value}\\%`);
export const ratio = (first: number, second: number) =>
  math(`${first}:${second}`);
export const pair = (first: number, second: number) =>
  math(`(${first}, ${second})`);
export const list = (values: readonly number[]) => values.map(math).join(", ");

const sections = [
  "1-4-1 두 수 비교하기",
  "1-4-2 비",
  "1-4-3 비율",
  "1-4-4 비율이 사용되는 경우",
  "1-4-5 백분율",
  "1-4-6 백분율이 사용되는 경우",
] as const;
const tiers = ["심화하", "심화중", "심화상"] as const;

type ConceptId = `e${5 | 6}-${number}-${number}-${number}-c${number}`;
type Method = [
  evidence: string,
  explanation: string,
  partial: string,
  alternative: string,
  error: string,
];

export function result(answer: string, ...methods: [Method, Method, Method]) {
  return { answer, methods };
}

type Outcome = ReturnType<typeof result>;

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6;
  level: 0 | 1 | 2;
  title: string;
  insight: string;
  guide: readonly [string, string];
  prerequisites: readonly ConceptId[];
  prompt: string;
  editions: readonly V[];
  solve(values: V): Outcome;
}): ReasoningFamily {
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(config.prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,7})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(
      config.prompt.replace(/@/g, () => String(values[index++])),
    );
  }

  return written({
    id: prefix + config.key,
    grade: "초6",
    section: sections[config.lesson - 1],
    difficulty: tiers[config.level],
    title: config.title,
    insight: config.insight,
    prerequisites: config.prerequisites,
    directSelectionOnly: true,
    cases: config.editions.map((values) => {
      const { answer, methods } = config.solve(values);
      const [first, second, third] = methods.map(
        ([, explanation, partial, alternative, error]) =>
          mark(explanation, partial, alternative, error),
      );
      return {
        parameters: { values: [...values] },
        content: print(values),
        branch: config.key,
        ...response(
          answer,
          config.guide[0],
          first,
          second,
          config.guide[1],
          third,
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(normalize(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      // Read the mathematical givens from the task as printed.
      const { answer, methods } = config.solve(values as unknown as V);
      return proof(
        answer,
        ...methods.map(([evidence]) => reasoningJosa(evidence)),
      );
    },
  });
}
