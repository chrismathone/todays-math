import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import { chart, readChart, type Graph } from "./lineGraph";
import type { ReasoningCase, ReasoningFamily } from "../types";

export { mark, proof, requireCondition };
export const n = (value: number | string) => `$${value}$`;
export const nums = (values: readonly number[]) => values.map(n).join(", ");
export const days = ["월", "화", "수", "목", "금", "토", "일"] as const;
export const day = (index: number) => `${days[index]}요일`;
export const span = (start: number, end = start + 1) =>
  `${day(start)}부터 ${day(end)}까지`;
export const direction = (change: number) =>
  change > 0 ? "오름" : change < 0 ? "내림" : "수평";
export const deltas = (values: readonly number[]) =>
  values.slice(1).map((value, index) => value - values[index]);
export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

export const sections = [
  "2-5-1 꺾은선그래프 알아보기",
  "2-5-2 꺾은선그래프 내용 알아보기",
  "2-5-3 꺾은선그래프 그리기와 활용하기",
] as const;

export const prerequisite = {
  equalScale: "e4-1-5-1-c3",
  tick: "e4-1-5-2-c1",
  fromTicks: "e4-1-5-2-c2",
  difference: "e4-1-5-3-c2",
  total: "e4-1-5-1-c1",
  pattern: "e4-1-6-1-c2",
  order: "e4-1-6-1-c1",
  line: "e4-2-5-1-c1",
  direction: "e4-2-5-1-c2",
  change: "e4-2-5-2-c2",
} as const;

export function weekly(
  length: number,
  unit: string,
  step: number,
  top: number,
) {
  return { labels: days.slice(0, length), unit, step, top };
}

type Plan<V extends readonly number[]> = {
  key: string;
  title: string;
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  explain(values: V, heights: readonly number[]): ReturnType<typeof response>;
  check(values: V, heights: readonly number[]): ReturnType<typeof proof>;
};

function build<const V extends readonly number[]>(
  plan: Plan<V>,
  editions: readonly { values: V; heights: readonly number[] }[],
  graph?: Graph,
): ReasoningFamily {
  const { key, lesson, prompt, explain, check, ...source } = plan;
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  function inspect(content: string, figure?: Record<string, unknown>) {
    const hit = grammar.exec(neutral(content));
    requireCondition(
      hit !== null && (graph !== undefined || figure === undefined),
    );
    const values = hit.slice(1).map(Number);
    requireCondition(print(values) === content);
    // The template determines the number and order of the slots.
    return check(values as unknown as V, graph ? readChart(graph, figure) : []);
  }
  return {
    ...source,
    id: `reasoning-g4-r20261221-ch25-${key}`,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map(({ values, heights }): ReasoningCase => {
      const result = explain(values, heights);
      const parameters: ReasoningCase["parameters"] = graph
        ? { values: [...values], heights: [...heights] }
        : { values: [...values] };
      return {
        parameters,
        content: print(values),
        ...(graph && { figureSpec: chart(graph, heights) }),
        branch: key,
        ...result,
        steps: result.steps.map(reasoningJosa),
      };
    }),
    solve: (content, figure) => reasoningJosa(inspect(content, figure).answer),
    methodEvidence: (content, figure) => inspect(content, figure).methods,
  };
}

export function textFamily<const V extends readonly number[]>(
  config: Plan<V> & { editions: readonly V[] },
) {
  const { editions, ...plan } = config;
  return build(
    plan,
    editions.map((values) => ({ values, heights: [] })),
  );
}

export function graphFamily<const V extends readonly number[]>(
  config: Plan<V> & {
    chart: Graph;
    editions: readonly (readonly [V, readonly number[]])[];
  },
) {
  const { chart: graph, editions, ...plan } = config;
  return build(
    plan,
    editions.map(([values, heights]) => ({ values, heights })),
    graph,
  );
}

export function solution(
  answer: string,
  introduction: string,
  first: ReasoningCase["methods"][number],
  second: ReasoningCase["methods"][number],
  third: ReasoningCase["methods"][number],
  conclusion: string,
) {
  return response(
    reasoningJosa(answer),
    introduction,
    first,
    second,
    third,
    conclusion,
  );
}
