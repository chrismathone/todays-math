import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only, range, requireCondition };
export const n = (value: number | string) => `$${value}$`;
export const row = (...values: number[]) => n(values.join(", "));
export const count = (value: number) => `${n(value)}개`;
export const sum = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0);
export const max = Math.max;
export const min = Math.min;
export const mul = String.raw`\times`;

const sectionNames = [
  "2-3-1 어느 방향에서 보았는지 알아보기",
  "2-3-2 쌓은 모양과 쌓기나무의 개수 알아보기 (1)",
  "2-3-3 쌓은 모양과 쌓기나무의 개수 알아보기 (2)",
  "2-3-4 쌓은 모양과 쌓기나무의 개수 알아보기 (3)",
  "2-3-5 쌓은 모양과 쌓기나무의 개수 알아보기 (4)",
  "2-3-6 여러 가지 모양 만들기",
] as const;

type Method = readonly [full: string, partial: string, error: string];
type Worked = readonly [answer: string, ...methods: Method[]];
export type Lesson = 1 | 2 | 3 | 4 | 5 | 6;
export type Tier = "심화하" | "심화중" | "심화상";

export function task<const V extends readonly number[]>(
  lesson: Lesson,
  key: string,
  difficulty: Tier,
  title: string,
  insight: string,
  prerequisites: readonly string[],
  alternate: string,
  prompt: string,
  editions: readonly V[],
  work: (values: V) => Worked,
): ReasoningFamily {
  const slots = prompt.split("@");
  const grammar = new RegExp(
    "^" +
      slots
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: V) {
    requireCondition(values.length === slots.length - 1);
    let slot = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
  }
  return written({
    id: `reasoning-g6-r20261221-ch23-${key}`,
    grade: "초6",
    section: sectionNames[lesson - 1],
    difficulty,
    title,
    insight,
    prerequisites,
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [answer, ...methods] = work(values);
      const solution = response(
        answer,
        ...methods.map(([full, partial, error]) =>
          mark(full, partial, alternate, error),
        ),
      );
      return {
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph
            .split(". ")
            .map((sentence, i, all) =>
              i === all.length - 1 ? sentence : sentence + ".",
            ),
        ),
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
      };
    }),
    inspect(content) {
      // All number slots are inside math spans. Read the printed givens and
      // check the exact reconstruction before solving from those givens.
      const matched = grammar.exec(content);
      requireCondition(matched !== null);
      const values = matched.slice(1).map(Number) as unknown as V;
      requireCondition(print(values) === content);
      const [answer, ...methods] = work(values);
      return proof(
        answer,
        ...methods.map(([full]) => {
          const formulae = reasoningJosa(full).match(/\$[^$\n]+\$/g) ?? [];
          requireCondition(formulae.length > 0);
          return formulae;
        }),
      );
    },
  });
}
