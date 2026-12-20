import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { proof, range, requireCondition, response, mark };

export const prefix = "reasoning-g6-r20261221-ch25-";
export const sections = [
  "2-5-1 원주와 원주율 알아보기",
  "2-5-2 원주와 지름 구하기",
  "2-5-3 원의 넓이 어림하기",
  "2-5-4 원의 넓이 구하는 방법 알아보기",
] as const;

export const m = (value: number | string) => `$${value}$`;
export const cm = (value: number | string) => m(`${value}\\,\\mathrm{cm}`);
export const area = (value: number | string) => m(`${value}\\,\\mathrm{cm}^2`);
export const round = (value: number) => Math.round(value * 10000) / 10000;
export const circ = (diameter: number) => (314 * diameter) / 100;
export const disk = (radius: number) => (314 * radius * radius) / 100;
export const sq = (value: number) => value * value;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const bounds = (low: number, high: number) =>
  `${area(low)}보다 크고 ${area(high)}보다 작다.`;

export function family<const V extends readonly number[]>({
  key,
  lesson,
  prompt,
  editions,
  explain,
  check,
  ...source
}: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): ReturnType<typeof proof>;
}) {
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,5}(?:\\.\\d{1,4})?|0\\.\\d{1,4})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...source,
    id: `${prefix}${key}`,
    grade: "초6",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const solution = explain(values);
      return {
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /u),
        ),
      };
    }),
    inspect(content) {
      const tokens = grammar.exec(normalize(content));
      requireCondition(tokens !== null);
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      // Slot order comes from the same template used to print the typed givens.
      return check(values as unknown as V);
    },
  });
}
