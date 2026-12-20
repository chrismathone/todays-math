import type { ReasoningDifficulty } from "@/contracts/difficulty";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { lessonTargets } from "../lessons/targets";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark } from "../types";
import { chapter13FamilyPrefix, type Chapter13TaskKey } from "./targets";

export { mark, proof, range, requireCondition };

export const m = (value: string | number) => `$${value}$`;
export const hundredths = (value: number) => Math.round(value * 100);
export const thousandths = (value: number) => Math.round(value * 1000);
export const h = (value: number) => value / 100;
export const t = (value: number) => value / 1000;
export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
export const list = (values: readonly (number | string)[]) =>
  values.map(m).join(", ");

export function paragraph(
  answer: string,
  opening: string,
  first: MethodMark,
  second: MethodMark,
  third: MethodMark,
  ending: string,
) {
  return response(answer, opening, first, second, third, ending);
}

const sections = {
  1: lessonTargets["g6-lesson-place"].section,
  2: lessonTargets["g6-lesson-under"].section,
  3: lessonTargets["g6-lesson-trailing"].section,
  4: lessonTargets["g6-lesson-gap"].section,
  5: lessonTargets["g6-lesson-estimate"].section,
};

interface DecimalTask {
  key: Chapter13TaskKey;
  title: string;
  difficulty: ReasoningDifficulty;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  givens: readonly (readonly number[])[];
  explain(values: readonly number[]): ReturnType<typeof paragraph>;
  check(values: readonly number[]): ReturnType<typeof proof>;
}

/** Only the literal printed quantities are passed to the independent check. */
export function decimalTask(lesson: keyof typeof sections, task: DecimalTask) {
  const parts = task.prompt.split("@");
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => neutral(part).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,5}(?:\\.\\d{1,3})?)") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(values.length === parts.length - 1);
    let position = 0;
    return reasoningJosa(
      task.prompt.replace(/@/g, () => String(values[position++])),
    );
  };

  return written({
    id: chapter13FamilyPrefix + task.key,
    grade: "초6",
    section: sections[lesson],
    directSelectionOnly: true,
    title: task.title,
    difficulty: task.difficulty,
    insight: task.insight,
    prerequisites: task.prerequisites,
    cases: task.givens.map((values) => ({
      parameters: { givens: [...values] },
      branch: task.key,
      content: print(values),
      ...task.explain(values),
    })),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      return task.check(values);
    },
  });
}
