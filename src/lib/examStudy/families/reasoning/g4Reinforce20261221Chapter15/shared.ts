import { requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import {
  figured,
  prompt,
  sameFigure,
} from "../m1ClaudeSubscriptionReinforce20261218/shared";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, only, requireCondition } from "../foundations/shared";
export { proof, range } from "../lessons/shared";
export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[], unit = "") =>
  values.map((value) => m(value) + unit).join(", ");
export const ends = (values: readonly number[]) => values.map((n) => `=${n}$`);
export const labels = ["가", "나", "다", "라"] as const;
export const sections = [
  "1-5-1 막대그래프 알아보기",
  "1-5-2 막대그래프 그리기",
  "1-5-3 막대그래프의 활용",
] as const;

export function explain(
  answer: string,
  opening: string,
  methods: [MethodMark, MethodMark, MethodMark],
  closing: string,
) {
  return response(answer, opening, ...methods, closing);
}

type Values = readonly number[];
type Chart = { values: readonly number[]; step: number };
type Task = {
  key: string;
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Values[];
  explain(givens: Values, chart: Chart): ReturnType<typeof response>;
  check(givens: Values, chart: Chart): ReturnType<typeof proof>;
  chart?: { labels: readonly string[]; unit: string; labelEvery: number };
};

function barSpec(chart: NonNullable<Task["chart"]>, data: Chart) {
  const { step, values } = data;
  const stride = step * chart.labelEvery;
  const ticks = Math.ceil(Math.max(...values) / stride);
  return {
    version: "elem-1",
    kind: "barChart",
    values: chart.labels.map((label, index) => ({
      label,
      value: values[index],
    })),
    yMax: ticks * stride,
    yLabel: chart.unit,
    gridStep: step,
    tickLabels: range(0, ticks).map((i) => i * stride),
  };
}

function readBars(
  chart: NonNullable<Task["chart"]>,
  printed: Record<string, unknown>,
): Chart {
  requireCondition(Array.isArray(printed.values));
  const values = printed.values.map((item) => item?.value as number);
  const step = printed.gridStep;
  requireCondition(
    typeof step === "number" &&
      Number.isSafeInteger(step) &&
      step > 0 &&
      values.length === chart.labels.length &&
      values.every((n) => Number.isSafeInteger(n) && n > 0 && n % step === 0),
  );
  const data = { values, step };
  sameFigure(printed, barSpec(chart, data));
  return data;
}

const noChart = { values: [], step: 0 };

export function family({
  key,
  lesson,
  prompt: template,
  editions,
  explain,
  check,
  chart,
  ...meta
}: Task) {
  const question = prompt(template);
  const printedSize = chart ? chart.labels.length + 1 : 0;
  const source = {
    ...meta,
    id: `reasoning-g4-r20261221-ch15-${key}`,
    section: sections[lesson - 1],
    grade: "초4" as const,
    directSelectionOnly: true as const,
    cases: editions.map((edition) => {
      const givens = edition.slice(printedSize);
      const data = chart
        ? { step: edition[0], values: edition.slice(1, printedSize) }
        : noChart;
      return {
        parameters: { values: [...edition] },
        branch: key,
        content: question.print(givens),
        ...explain(givens, data),
        ...(chart && { figureSpec: barSpec(chart, data) }),
      };
    }),
  };
  return chart
    ? figured({
        ...source,
        inspect(content, printed) {
          return check(question.parse(content), readBars(chart, printed));
        },
      })
    : written({
        ...source,
        inspect(content) {
          return check(question.parse(content), noChart);
        },
      });
}

export const prior = {
  total: "e3-2-6-1-c2",
  legend: "e3-2-6-1-c3",
  mixedIcons: "e3-2-6-1-c4",
  tally: "e3-2-6-2-c1",
  unitSize: "e3-2-6-2-c2",
  sameUnit: "e3-2-6-2-c3",
  grouping: "e3-1-3-2-c1",
  multiplicationCheck: "e3-1-3-3-c3",
  remainder: "e4-1-3-6-c1",
  remainderRange: "e4-1-3-6-c2",
} as const;
