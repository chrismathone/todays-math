import { n } from "@/lib/elementary/format";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only, requireCondition } from "../foundations/shared";
export { n } from "@/lib/elementary/format";
export { range } from "../lessons/shared";

export const prefix = "reasoning-g3-r20261221-ch24-";
export const sections = [
  "2-4-1 분수로 나타내기",
  "2-4-2 분수만큼은 얼마인지 알아보기 (1)",
  "2-4-3 분수만큼은 얼마인지 알아보기 (2)",
  "2-4-4 진분수와 가분수 알아보기",
  "2-4-5 대분수 알아보기",
  "2-4-6 분모가 같은 분수의 크기 비교",
] as const;

export const p = {
  share: "e3-1-3-1-c1",
  groups: "e3-1-3-1-c7",
  reverse: "e3-1-3-3-c1",
  remainder: "e3-2-2-3-c3",
  whole: "e3-1-6-2-c5",
  parts: "e3-1-6-2-c3",
  unitParts: "e3-1-6-3-c2",
  equalOne: "e3-1-6-3-c3",
  compare: "e3-1-6-4-c2",
  bundle: "e3-2-4-1-c1",
  oneShare: "e3-2-4-2-c2",
  manyShares: "e3-2-4-3-c2",
  proper: "e3-2-4-4-c1",
  improper: "e3-2-4-4-c2",
  convert: "e3-2-4-5-c2",
  unpack: "e3-2-4-5-c3",
} as const;

export const f = (a: number, b: number) => n(`\\frac{${a}}{${b}}`);
export const mixed = (a: number, b: number) =>
  a % b === 0
    ? n(a / b)
    : a < b
      ? f(a, b)
      : n(`${Math.floor(a / b)}\\frac{${a % b}}{${b}}`);
export const add = (...values: number[]) =>
  n(`${values.join("+")}=${values.reduce((sum, term) => sum + term, 0)}`);
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) => n(`${a}\\times${b}=${a * b}`);
export const div = (a: number, b: number) => n(`${a}\\div${b}=${a / b}`);
export const split = (a: number, b: number) =>
  n(`${a}=${b}\\times${Math.floor(a / b)}+${a % b}`);
export const list = (values: readonly number[]) => values.map(n).join(", ");

type Values = readonly number[];
type Three<T> = readonly [T, T, T];
type Facts = Three<readonly (string | number)[]>;
type MarkGuide = readonly [partial: string, alternative: string, error: string];

export function family<const Given extends Values>(definition: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  marks: Three<MarkGuide>;
  explain(
    values: Given,
  ): readonly [answer: string, ...paragraphs: Three<string>];
  solve(values: Given): readonly [answer: string, evidence: Facts];
}) {
  const { key, lesson, prompt, editions, marks, explain, solve, ...metadata } =
    definition;
  // Parse the visible givens, then validate the exact printed question.
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: Values) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }

  return written({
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
        content: print(values),
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /),
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [answer, evidence] = solve(values as unknown as Given);
      return proof(answer, ...evidence);
    },
  });
}
