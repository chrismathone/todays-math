import type { ReasoningDifficulty } from "@/contracts/difficulty";
import { written } from "../foundations/shared";
import { cm, square } from "../g6Depth/measures";
import {
  figured,
  prompt,
  sameFigure,
} from "../m1ClaudeSubscriptionReinforce20261218/shared";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, requireCondition } from "../foundations/shared";
export { cm, square };
export { proof } from "../lessons/shared";
export { numbers, range } from "../upper/shared";

const chapter12Prefix = "reasoning-g6-r261221-ch12-";
const chapter12Sections = [
  "1-2-1 각기둥 알아보기와 각기둥의 밑면과 옆면",
  "1-2-2 각기둥의 이름과 구성 요소",
  "1-2-3 각기둥의 전개도",
  "1-2-4 각뿔 알아보기와 각뿔의 밑면과 옆면",
  "1-2-5 각뿔의 이름과 구성 요소",
] as const;

export const lengths = (values: readonly number[]) => values.map(cm).join(", ");
export const sum = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0);
export const integer = (n: number | string) => "$" + n + "$";
export const equalityResult = (value: number | string) =>
  "=" + (typeof value === "number" ? integer(value) : value).slice(1);

const polygon = [
  "",
  "",
  "",
  "삼각",
  "사각",
  "오각",
  "육각",
  "칠각",
  "팔각",
  "구각",
  "십각",
];
export const prismName = (n: number) => polygon[n] + "기둥";
export const pyramidName = (n: number) => polygon[n] + "뿔";

export { solid, cuboid, solidBaseSides } from "./solidWire";

export function cycle<T>(values: readonly T[], start: number, count: number) {
  return Array.from(
    { length: count },
    (_, i) => values[(start + i) % values.length],
  );
}

export function pairs<T>(values: readonly T[]) {
  return values.flatMap((first, i) =>
    values.slice(i + 1).map((second) => [first, second] as const),
  );
}

export function markMethods(
  opening: string,
  methods: [MethodMark, MethodMark, MethodMark],
  conclusion: string,
) {
  return {
    steps: [opening, ...methods.map((m) => m.full), conclusion],
    methods,
  };
}

type Values = readonly number[];
type Figure = Record<string, unknown>;
type Evidence = { answer: string; methods: string[][] };
type Explanation = ReturnType<typeof markMethods> & { answer: string };
type Task = {
  key: string;
  title: string;
  lesson: 1 | 2 | 3 | 4 | 5;
  difficulty: ReasoningDifficulty;
  prerequisites: readonly string[];
  insight: string;
  prompt: string;
  editions: readonly Values[];
  explain(values: Values): Explanation;
  check(values: Values, printed?: Figure): Evidence;
  figure?(values: Values): Figure;
};

export function chapter12Family(task: Task): ReasoningFamily {
  const { figure, explain, check, editions } = task;
  const question = prompt(task.prompt);
  const source = {
    id: chapter12Prefix + task.key,
    section: chapter12Sections[task.lesson - 1],
    grade: "초6" as const,
    title: task.title,
    difficulty: task.difficulty,
    insight: task.insight,
    prerequisites: task.prerequisites,
    directSelectionOnly: true as const,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      branch: task.key,
      content: question.print(values),
      ...explain(values),
      ...(figure && { figureSpec: figure(values) }),
    })),
  };
  return figure
    ? figured({
        ...source,
        inspect(content, printed) {
          const values = question.parse(content);
          sameFigure(printed, figure(values));
          return check(values, printed);
        },
      })
    : written({
        ...source,
        inspect(content) {
          return check(question.parse(content));
        },
      });
}
