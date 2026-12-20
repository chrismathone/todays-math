import { requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, requireCondition } from "../foundations/shared";
export { proof, range, response } from "../lessons/shared";

const sections = {
  1: "2-6-1 평균 알아보기",
  2: "2-6-2 평균을 이용하여 문제해결하기",
  3: "2-6-3 일이 일어날 가능성",
} as const;

export const prefix = "reasoning-g5-r20261221-ch26-";
export const sum = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0);
export const m = (value: string | number) => "$" + value + "$";
export const list = (values: readonly number[]) => m(values.join(", "));
export const tuples = (rows: readonly (readonly number[])[]) =>
  m(rows.map((row) => "(" + row.join(", ") + ")").join(", "));
export const eq = (expression: string, result: number) =>
  m(expression + "=" + result);
export const add = (a: number, b: number) => eq(a + "+" + b, a + b);
export const sub = (a: number, b: number) => eq(a + "-" + b, a - b);
export const times = (a: number, b: number) => eq(a + "\\times" + b, a * b);
export const divide = (a: number, b: number) => eq(a + "\\div" + b, a / b);

type Checked = { answer: string; methods: readonly (readonly string[])[] };

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: keyof typeof sections;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly [V, V, V, V];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): Checked;
}) {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  // Ignore only numeric postpositions during capture. Check the full text again.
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

  function print(values: readonly number[]) {
    requireCondition(values.length === parts.length - 1);
    let slot = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
  }

  return written({
    ...source,
    id: prefix + key,
    grade: "초5",
    section: sections[lesson],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const solved = explain(values);
      return {
        ...solved,
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        steps: solved.steps.flatMap((line) => line.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      // The capture has the same numeric slots as the authored editions.
      return check(values as unknown as V);
    },
  });
}
