import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only, proof, range, requireCondition };
export const tex = String.raw;
export const num = (value: number | string) => "$" + value + "$";
export const degree = (value: number) => num(value + "^\\circ");
export const degrees = (values: readonly number[]) =>
  values.map(degree).join(", ");
export const numbers = (values: readonly number[]) =>
  values.map(num).join(", ");
export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
export const angleType = (value: number) =>
  value < 90 ? "예각" : value === 90 ? "직각" : "둔각";

export const sectionNames = [
  "1-2-1 각의 크기 비교하기",
  "1-2-2 각의 크기 재기",
  "1-2-3 각의 크기에 따라 분류하기",
  "1-2-4 각의 크기를 어림하고 각도의 합과 차 계산하기",
  "1-2-5 삼각형의 세 각의 크기의 합",
  "1-2-6 사각형의 네 각의 크기의 합 알아보기",
] as const;

export const angleSides = "e3-1-2-2-c3";
export const angleVertex = "e3-1-2-2-c2";
export const sideLength = "e3-1-2-2-c6";
export const rightAngle = "e3-1-2-2-c4";
export const division = "e3-1-3-1-c1";
export const comparison = "e4-1-2-1-c2";
export const degreeUnit = "e4-1-2-2-c2";
export const classification = "e4-1-2-3-c3";
export const joinAngles = "e4-1-2-4-c2";
export const triangleSum = "e4-1-2-5-c1";

type ScoredParagraph = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
];
export function solution(answer: string, ...paragraphs: ScoredParagraph[]) {
  const scored = response(
    answer,
    ...paragraphs.map((paragraph) => mark(...paragraph)),
  );
  return {
    ...scored,
    steps: scored.steps.flatMap((paragraph) => paragraph.split(/(?<=\.) +/)),
  };
}

type Lesson = 1 | 2 | 3 | 4 | 5 | 6;
type PrintedValues<V extends readonly number[]> = {
  readonly [Slot in keyof V]: number;
};

export function family<const V extends readonly number[]>(
  lesson: Lesson,
  config: {
    key: string;
    difficulty: ReasoningFamily["difficulty"];
    title: string;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly [V, V, V, V];
    explain(values: PrintedValues<V>): ReturnType<typeof solution>;
    check(values: PrintedValues<V>): ReturnType<typeof proof>;
  },
) {
  const { key, prompt, editions, explain, check, ...metadata } = config;
  // Every slot corresponds to a number printed for the student. The solver
  // receives those numbers from the rendered question, independently of the seed.
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = normalize(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(values.length + 1 === parts.length);
    let slot = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
  }

  return written({
    ...metadata,
    id: "reasoning-g4-r20261221-ch12-" + key,
    grade: "초4",
    section: sectionNames[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values as PrintedValues<V>),
    })),
    inspect(content) {
      const match = grammar.exec(normalize(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as PrintedValues<V>);
    },
  });
}
