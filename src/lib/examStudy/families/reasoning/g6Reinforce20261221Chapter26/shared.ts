import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { prefix } from "./ids";

export { mark, proof, range, requireCondition, response };
export { only } from "../foundations/shared";

export const tex = String.raw;
export const m = (value: string | number) => "$" + value + "$";
export const cm = (value: string | number) => m(value + "\\,\\mathrm{cm}");
export const square = (value: string | number) =>
  m(value + "\\,\\mathrm{cm}^{2}");
export const numbers = (values: readonly number[]) => values.map(m).join(", ");
export const sections = [
  "2-6-1 원기둥 알아보기",
  "2-6-2 원기둥의 전개도 알아보기",
  "2-6-3 원뿔 알아보기",
  "2-6-4 구 알아보기와 여러 가지 모양 만들기",
] as const;

export const diameter = "e6-2-5-2-c1";
export const circumference = "e6-2-5-2-c2";
export const inverseCircumference = "e6-2-5-2-c3";
export const diskArea = "e6-2-5-3-c2";
export const rectangleArea = "e5-1-6-2-c2";
export const rectanglePerimeter = "e5-1-6-1-c3";
export const triangleArea = "e5-1-6-4-c4";
export const divisor = "e5-1-2-1-c1";
export const factorPairs = "e5-1-2-2-c2";
export const firstCommonMultiple = "e5-1-2-5-c2";
export const perpendicularGap = "e4-2-4-3-c1";
export const cylinderHeight = "e6-2-6-1-c4";

export function forLesson(lesson: 1 | 2 | 3 | 4) {
  return function family<const V extends readonly number[]>(config: {
    key: string;
    difficulty: ReasoningFamily["difficulty"];
    title: string;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly [V, V, V, V];
    explain(values: V): ReturnType<typeof response>;
    check(values: V): ReturnType<typeof proof>;
  }): ReasoningFamily {
    const { key, prompt, editions, explain, check, ...source } = config;
    const neutral = (text: string) =>
      text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
    const parts = neutral(prompt).split("@");
    const pattern = new RegExp(
      "^" +
        parts
          .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("([1-9]\\d{0,3})") +
        "$",
    );
    function print(values: readonly number[]) {
      requireCondition(values.length === parts.length - 1);
      let index = 0;
      return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
    }
    return written({
      ...source,
      id: prefix + key,
      grade: "초6",
      section: sections[lesson - 1],
      directSelectionOnly: true,
      cases: editions.map((values) => {
        const solution = explain(values);
        return {
          ...solution,
          steps: solution.steps.flatMap((line) => line.split(/(?<=\.) /u)),
          parameters: { values: [...values] },
          branch: key,
          content: print(values),
        };
      }),
      inspect(content) {
        const tokens = pattern.exec(neutral(content));
        requireCondition(tokens !== null);
        const values = tokens.slice(1).map(Number);
        requireCondition(print(values) === content);
        return check(values as unknown as V);
      },
    });
  };
}
