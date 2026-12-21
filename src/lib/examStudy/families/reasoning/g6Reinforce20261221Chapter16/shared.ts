import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, proof, requireCondition };
export { only } from "../foundations/shared";
export { range } from "../lessons/shared";

export const familyPrefix = "reasoning-g6-r20261221-ch16-";
export const sections = [
  "1-6-1 직육면체의 겉넓이 구하는 방법",
  "1-6-2 직육면체의 부피 비교와 직육면체의 부피 구하는 방법",
  "1-6-3 ㎥ 알아보기",
] as const;

export const m = (value: string | number) => "$" + value + "$";
export const cm = (value: string | number) => m(value + "\\,\\mathrm{cm}");
export const area = (value: string | number) => m(value + "\\,\\mathrm{cm}^2");
export const cc = (value: string | number) => m(value + "\\,\\mathrm{cm}^3");
export const cubeM = (value: string | number) => m(value + "\\,\\mathrm{m}^3");
export const meters = (value: string | number) => m(value + "\\,\\mathrm{m}");
export const times = "\\times";
export const div = "\\div";
export const cuPerM = 1_000_000;

export function solution(...args: Parameters<typeof response>) {
  const task = response(...args);
  return {
    ...task,
    // One scoring criterion can cover several sentences in the model solution.
    steps: task.steps.flatMap((line) => line.split(/(?<=\.) (?=[가-힣])/u)),
  };
}

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3;
  title: string;
  difficulty: ReasoningFamily["difficulty"];
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): ReturnType<typeof proof>;
}): ReasoningFamily {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,9}(?:\\.\\d{1,6})?)") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(
      parts.length === values.length + 1 &&
        values.every((value) => Number.isFinite(value) && value > 0),
    );
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };
  return written({
    ...source,
    id: familyPrefix + key,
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
      const tokens = pattern.exec(neutral(content));
      requireCondition(tokens !== null);
      // The solver receives the visible givens in the same order as the editions.
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}
