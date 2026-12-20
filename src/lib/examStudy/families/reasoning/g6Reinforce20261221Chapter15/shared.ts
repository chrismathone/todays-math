import type { ReasoningDifficulty } from "@/contracts/difficulty";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase } from "../types";

export { mark, proof, range, requireCondition };

export const prefix = "reasoning-g6-r20261221-ch15-";

const sections = [
  "1-5-1 띠그래프",
  "1-5-2 띠그래프로 나타내기",
  "1-5-3 원그래프",
  "1-5-4 원그래프로 나타내기",
  "1-5-5 여러 가지 그래프 비교하기",
] as const;

export const q = (value: string | number) => `$${value}$`;
export const p = (value: number) => q(`${value}\\%`);
export const deg = (value: number) => q(`${value}^{\\circ}`);
export const list = (values: readonly number[]) => values.map(q).join(", ");
export const sum = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0);
export const allIntegers = (...values: number[]) =>
  values.every(Number.isSafeInteger);
export const text = String.raw;

export function solution(
  answer: string,
  a: MethodMark,
  b: MethodMark,
  c: MethodMark,
): Pick<ReasoningCase, "answer" | "steps" | "methods"> {
  // Keep the initial observation and its use on separate lines while leaving
  // each scored method intact in the rubric.
  const separate = (paragraph: string) => {
    const end = paragraph.indexOf(". ");
    return end < 0
      ? [paragraph]
      : [paragraph.slice(0, end + 1), paragraph.slice(end + 2)];
  };
  return {
    answer,
    steps: [...separate(a.full), ...separate(b.full), c.full],
    methods: [a, b, c],
  };
}

type Edition = readonly number[];

export function family<const V extends Edition>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5;
  title: string;
  difficulty: ReasoningDifficulty;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof solution>;
  check(values: V): ReturnType<typeof proof>;
}) {
  const { key, lesson, prompt, editions, explain, check, ...meta } = config;
  // Parse the visible givens and require the complete wording again after
  // applying the particles that depend on the substituted numbers.
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,3})") +
      "$",
  );
  const print = (values: Edition) => {
    requireCondition(values.length + 1 === parts.length);
    let i = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[i++])));
  };
  return written({
    ...meta,
    id: prefix + key,
    grade: "초6",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values),
    })),
    inspect(content) {
      const hit = pattern.exec(neutral(content));
      requireCondition(hit !== null);
      const values = hit.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}
