import { fmtFrac, gcd } from "@/lib/elementary/math";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { gcd, proof, range, requireCondition };
export const tex = String.raw;
export const m = (value: number | string) => `$${value}$`;
export const f = (top: number, bottom: number) => m(fmtFrac(top, bottom));
export const frac = (top: number, bottom: number) =>
  tex`\frac{${top}}{${bottom}}`;
export const ratio = (a: number, b: number) => m(`${a}:${b}`);
export const simplest = (a: number, b: number) =>
  ratio(a / gcd(a, b), b / gcd(a, b));
export const pair = (a: number, b: number) => m(`(${a},${b})`);
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const div = (a: number, b: number, c: number) =>
  m(tex`${a}\div${b}=${c}`);
export const mul = (a: number, b: number, c: number) =>
  m(tex`${a}\times${b}=${c}`);
export const proportion = (a: number, b: number, c: number, d: number) =>
  m(`${a}:${b}=${c}:${d}`);
export const credit = mark;

export function solution(...args: Parameters<typeof response>) {
  const model = response(...args);
  // The display uses newline-separated prose. Keep a single criterion for
  // each method even when its explanation has more than one sentence.
  return {
    ...model,
    steps: model.steps.flatMap((paragraph) => paragraph.split(/(?<=\.) +/)),
  };
}

const sections = [
  "2-4-1 비의 성질 알아보기",
  "2-4-2 간단한 자연수의 비로 나타내기",
  "2-4-3 비례식 알아보기",
  "2-4-4 비례식의 성질 알아보기",
  "2-4-5 비례배분",
] as const;

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5;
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
  const neutral = (s: string) =>
    s.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,3}(?:\\.\\d{1,2})?)") +
      "$",
  );

  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }

  return written({
    ...source,
    id: `reasoning-g6-r20261221-ch24-${key}`,
    grade: "초6",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      branch: key,
      parameters: { values: [...values] },
      content: print(values),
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
