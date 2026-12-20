import { fmtFrac, simplify } from "@/lib/elementary/math";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, proof, range, requireCondition, response };

export const tex = String.raw;
export const math = (value: number | string) => "$" + value + "$";
export const raw = (n: number | string, d: number | string) =>
  tex`\frac{${n}}{${d}}`;
export const fraction = (n: number | string, d: number | string) =>
  math(raw(n, d));
export const reduced = (n: number, d: number) => {
  const [top, bottom] = simplify(n, d);
  return bottom === 1 ? String(top) : raw(top, bottom);
};
export const f = (n: number, d: number) => math(reduced(n, d));
export const equals = (n: number, d = 1) => "=" + reduced(n, d) + "$";
export const mixed = (n: number, d: number) => math(fmtFrac(n, d));

const sections = [
  "2-1-1 분모가 같은 (분수)÷(분수) 알아보기",
  "2-1-2 분모가 다른 (분수)÷(분수) 알아보기",
  "2-1-3 (자연수)÷(분수) 알아보기",
  "2-1-4 (분수)÷(분수)를 (분수)×(분수)로 나타내기",
  "2-1-5 (가분수)÷(분수), (대분수)÷(분수) 알아보기",
] as const;

export function forLesson(lesson: 1 | 2 | 3 | 4 | 5) {
  return function family<const V extends readonly number[]>(config: {
    key: string;
    difficulty: ReasoningFamily["difficulty"];
    title: string;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly [V, V, V, V];
    explain(values: V): ReturnType<typeof response>;
    check(values: V): ReturnType<typeof proof>;
  }): ReasoningFamily {
    const { key, prompt, editions, explain, check, ...source } = config;
    const neutral = (value: string) =>
      value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
    const parts = neutral(prompt).split("@");
    const grammar = new RegExp(
      "^" +
        parts
          .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("([1-9]\\d{0,2})") +
        "$",
    );
    function print(values: readonly number[]) {
      requireCondition(values.length === parts.length - 1);
      let index = 0;
      return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
    }
    return written({
      ...source,
      id: "reasoning-g6-r20261221-ch21-" + key,
      grade: "초6",
      section: sections[lesson - 1],
      directSelectionOnly: true,
      cases: editions.map((values) => {
        const solution = explain(values);
        // Keep each scored criterion whole while presenting its statements
        // as separate sentences in the native solution.
        const steps = solution.steps.flatMap((line) => line.split(/(?<=\.) /u));
        return {
          parameters: { values: [...values] },
          branch: key,
          content: print(values),
          ...solution,
          steps,
        };
      }),
      inspect(content) {
        const tokens = grammar.exec(neutral(content));
        requireCondition(tokens !== null);
        // The grammar supplies all tuple slots from the printed givens.
        const values = tokens.slice(1).map(Number);
        requireCondition(print(values) === content);
        return check(values as unknown as V);
      },
    });
  };
}
