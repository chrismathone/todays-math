import { fmtFrac } from "@/lib/elementary/math";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { proof, range };
export const tex = String.raw;
export const math = (value: number | string) => `$${value}$`;
export const f = (top: number, bottom: number) => math(fmtFrac(top, bottom));
export const raw = (top: number, bottom: number) =>
  bottom === 1 ? String(top) : tex`\frac{${top}}{${bottom}}`;
export const list = (values: readonly number[]) => values.map(math).join(", ");
export const pairs = (values: readonly (readonly number[])[]) =>
  values.map((row) => math(`(${row.join(", ")})`)).join(", ");

export const sectionNames = [
  "1-1-1 (자연수)÷(자연수)의 몫을 분수로 나타내기",
  "1-1-2 (분수)÷(자연수) 알아보기",
  "1-1-3 (대분수)÷(자연수) 알아보기",
] as const;

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): ReturnType<typeof proof>;
}) {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("([1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...source,
    id: `reasoning-g6-r20261221-ch11-${key}`,
    grade: "초6",
    section: sectionNames[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values),
    })),
    inspect(content) {
      const tokens = grammar.exec(normalize(content));
      requireCondition(tokens !== null);
      // This tuple has the same slots as the typed editions, but its values
      // come entirely from the question on the page.
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}

/** A sentence for each observable method, with an intermediate and an error. */
export const credit = mark;
export const solution = response;
