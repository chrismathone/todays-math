import { n } from "@/lib/elementary/format";
import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { graphSpec, readGraph, type Graph } from "./pictograph";

export { only, requireCondition } from "../foundations/shared";
export { range } from "../lessons/shared";
export { n };

export const prefix = "reasoning-g3-r20261221-ch26-";
const sections = [
  "2-6-1 그림그래프 알아보기",
  "2-6-2 그림그래프로 나타내기",
] as const;

export const p = {
  tens: "e3-1-4-1-c1",
  multiplyParts: "e3-1-4-2-c2",
  inverse: "e3-1-3-2-c1",
  remainder: "e3-2-2-3-c1",
  exact: "e3-2-2-3-c2",
  remainderBound: "e3-2-2-3-c3",
  read: "e3-2-6-1-c4",
  total: "e3-2-6-1-c2",
} as const;

export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
export const add = (...values: number[]) =>
  n(`${values.join("+")}=${sum(values)}`);
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) => n(`${a}\\times${b}=${a * b}`);
export const div = (a: number, b: number) => n(`${a}\\div${b}=${a / b}`);
export const grouped = (a: number, b: number) =>
  n(`${a}=${b}\\times${Math.floor(a / b)}+${a % b}`);
export const list = (values: readonly number[]) => values.map(n).join(", ");

type Values = readonly number[];
type Three<T> = readonly [T, T, T];
type Guide = readonly [partial: string, alternative: string, error: string];
export function family<const Given extends Values>(definition: {
  key: string;
  lesson: 1 | 2;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  graph?: Graph;
  marks: Three<Guide>;
  explain(
    values: Given,
  ): readonly [answer: string, ...paragraphs: Three<string>];
  solve(
    values: Given,
  ): readonly [answer: string, evidence: Three<readonly (string | number)[]>];
}): ReasoningFamily {
  const {
    key,
    lesson,
    prompt,
    editions,
    graph,
    marks,
    explain,
    solve,
    ...metadata
  } = definition;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = neutral(prompt).split("@");
  const textCount = parts.length - 1;
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: Values) {
    requireCondition(values.length === textCount);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  function inspect(
    content: string,
    figure: Record<string, unknown> | undefined,
  ) {
    const match = pattern.exec(neutral(content));
    requireCondition(match !== null);
    const values = match.slice(1).map(Number);
    requireCondition(print(values) === content);
    if (graph) values.push(...readGraph(graph, figure));
    else requireCondition(figure === undefined);
    const [answer, evidence] = solve(values as unknown as Given);
    return proof(answer, ...evidence);
  }
  return {
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [answer, ...paragraphs] = explain(values);
      const solution = response(
        answer,
        ...marks.map((guide, i) => mark(paragraphs[i], ...guide)),
      );
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values.slice(0, textCount)),
        ...(graph && { figureSpec: graphSpec(graph, values.slice(textCount)) }),
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /),
        ),
      };
    }),
    solve: (content, figure) => reasoningJosa(inspect(content, figure).answer),
    methodEvidence: (content, figure) => inspect(content, figure).methods,
  };
}
