import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, proof, range, requireCondition, response };
export const tex = String.raw;
export const math = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(math).join(", ");
/** Match the result at the end of a displayed equality in method evidence. */
export const result = (value: number) => `=${value}$`;

const sections = [
  "1-1-1 덧셈과 뺄셈 / 곱셈과 나눗셈이 섞여 있는 식",
  "1-1-2 덧셈, 뺄셈, 곱셈(나눗셈)이 섞여 있는 식",
  "1-1-3 덧셈, 뺄셈, 곱셈, 나눗셈이 섞여 있는 식",
] as const;

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly [V, V, V, V];
  explain(values: V): ReturnType<typeof response>;
  check(values: V): ReturnType<typeof proof>;
}) {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    `^${parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(0|[1-9]\\d{0,3})")}$`,
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let slot = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
  }
  return written({
    ...source,
    id: `reasoning-g5-r20261221-ch11-${key}`,
    grade: "초5",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const { steps, ...solution } = explain(values);
      return {
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        ...solution,
        steps: steps.flatMap((paragraph) => paragraph.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const hit = pattern.exec(neutral(content));
      requireCondition(hit !== null);
      // The tuple slots mirror the printed givens, independently of the edition.
      const values = hit.slice(1).map(Number);
      requireCondition(print(values) === content);
      return check(values as unknown as V);
    },
  });
}
