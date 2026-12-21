import type { ReasoningDifficulty } from "@/contracts/difficulty";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { lessonTargets } from "../lessons/targets";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark } from "../types";
import { prefix, type Chapter22TaskKey } from "./targets";

export { only, requireCondition } from "../foundations/shared";
export { proof, range };
export const m = (value: string | number) => `$${value}$`;
export const u = (value: string | number, unit: string) => `${m(value)}${unit}`;
export const list = (values: readonly (string | number)[]) =>
  values.map(m).join(", ");
export const ten = (value: number) => Math.round(value * 10);
export const hundred = (value: number) => Math.round(value * 100);
export const d = (units: number, scale = 10) => units / scale;
export const exact = (numerator: number, denominator: number) => {
  requireCondition(denominator > 0 && numerator % denominator === 0);
  return numerator / denominator;
};
export const floor = (a: number, b: number) => Math.floor(a / b);
export const rounded = (a: number, b: number, scale = 10) =>
  floor(2 * scale * a + b, 2 * b);
export const div = (a: number, b: number, result: number | string) =>
  m(String.raw`${a}\div${b}=${result}`);
export const times = (a: number, b: number, result: number) =>
  m(String.raw`${a}\times${b}=${result}`);
export const credit = mark;

export function solution(
  answer: string,
  first: MethodMark,
  second: MethodMark,
  third: MethodMark,
  opening: string,
  closing: string,
) {
  return response(answer, opening, first, second, third, closing);
}

const sections = {
  1: lessonTargets["g6-lesson-decimal"].section,
  2: lessonTargets["g6-lesson-move"].section,
  3: lessonTargets["g6-lesson-less"].section,
  4: lessonTargets["g6-lesson-rounded"].section,
  5: lessonTargets["g6-lesson-access-correct-leftover"].section,
};

export function family<const V extends readonly number[]>(
  lesson: keyof typeof sections,
  task: {
    key: Chapter22TaskKey;
    title: string;
    difficulty: ReasoningDifficulty;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly V[];
    explain(values: V): ReturnType<typeof solution>;
    check(values: V): ReturnType<typeof proof>;
  },
) {
  const { key, prompt, editions, explain, check, ...description } = task;
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = prompt.split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => neutral(part).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,5}(?:\\.\\d{1,3})?)") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };

  return written({
    ...description,
    id: prefix + key,
    grade: "초6",
    section: sections[lesson],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values),
    })),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}
