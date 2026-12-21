import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response as writtenResponse } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { proof, range, requireCondition };

export function response(...input: Parameters<typeof writtenResponse>) {
  const solution = writtenResponse(...input);
  return {
    ...solution,
    steps: solution.steps.flatMap((paragraph) => paragraph.split(/(?<=\.) /u)),
  };
}

export const sections = [
  "2-2-1 삼각형을 변의 길이에 따라 분류하기",
  "2-2-2 이등변삼각형의 성질",
  "2-2-3 정삼각형의 성질",
  "2-2-4 삼각형을 각의 크기에 따라 분류하기",
  "2-2-5 삼각형을 두 가지 기준으로 분류하기",
] as const;

export const angleSum = "e4-1-2-5-c1";
export const missingAngle = "e4-1-2-5-c2";
export const angleParts = "e4-1-2-4-c2";
export const angleBoundary = "e4-1-2-3-c3";
export const divide = "e3-1-3-1-c1";
export const multiply = "e3-1-3-2-c1";
export const unit = "e3-1-5-1-c2";
export const isosceles = "e4-2-2-1-c1";
export const sameBase = "e4-2-2-2-c2";
export const sixty = "e4-2-2-3-c2";
export const maxAngle = "e4-2-2-4-c3";
export const rightTriangle = "e3-1-2-3-c1";
export const subtractLengths = "e3-1-1-3-c2";

export const n = (value: number) => "$" + value + "$";
export const d = (value: number) => "$" + value + "^\\circ$";
export const cm = (value: number) => "$" + value + "\\,\\mathrm{cm}$";
export const mm = (value: number) => "$" + value + "\\,\\mathrm{mm}$";
export const ns = (values: readonly number[]) => values.map(n).join(", ");
export const ds = (values: readonly number[]) => values.map(d).join(", ");

export const angleKind = (largest: number) =>
  largest < 90 ? "예각삼각형" : largest === 90 ? "직각삼각형" : "둔각삼각형";

export function scored(
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return mark(full, partial, alternative, error);
}

const idPrefix = "reasoning-g4-r20261221-ch22-";
const neutral = (text: string) =>
  text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");

type Lesson = 1 | 2 | 3 | 4 | 5;

export function family<const V extends readonly number[]>(source: {
  key: string;
  lesson: Lesson;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  geometryPoints?: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): ReturnType<typeof proof>;
}): ReasoningFamily {
  const { key, lesson, prompt, editions, explain, check, ...properties } =
    source;
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("([1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let slot = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
  }

  return written({
    ...properties,
    id: idPrefix + key,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values),
    })),
    inspect(content) {
      const tokens = grammar.exec(neutral(content));
      requireCondition(tokens !== null);
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}
