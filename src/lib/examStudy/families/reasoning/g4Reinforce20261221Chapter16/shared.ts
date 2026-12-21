import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { range };
export const tex = String.raw;
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const equations = (values: readonly string[]) =>
  values.map(m).join(", ");
export const mul = (a: number, b: number) => tex`${a}\times${b}`;
export const div = (a: number, b: number) => tex`${a}\div${b}`;
export const eq = (expression: string, value: number) =>
  m(`${expression}=${value}`);
export const add = (a: number, b: number) => eq(`${a}+${b}`, a + b);
export const sub = (a: number, b: number) => eq(`${a}-${b}`, a - b);
export const times = (a: number, b: number) => eq(mul(a, b), a * b);
export const quotient = (a: number, b: number) => eq(div(a, b), a / b);

export const sections = [
  "1-6-1 수의 배열에서 규칙 찾기",
  "1-6-2 도형의 배열에서 규칙 찾기",
  "1-6-3 계산식에서 규칙 찾기",
  "1-6-4 규칙적인 계산식 찾기",
  "1-6-5 등호(=)를 사용하여 나타내기",
] as const;
export const familyPrefix = "reasoning-g4-r20261221-ch16-";
type Lesson = 1 | 2 | 3 | 4 | 5;

export function step(
  full: string,
  partial: string,
  alternative: string,
  error: string,
  ...facts: string[]
) {
  const credit = mark(full, partial, alternative, error);
  return { credit, facts };
}

export function worked(
  answer: string,
  ...steps: [
    ReturnType<typeof step>,
    ReturnType<typeof step>,
    ReturnType<typeof step>,
  ]
) {
  const scored = steps.map((line) => line.credit);
  return {
    model: {
      ...response(answer, ...scored),
      steps: scored.flatMap((line) => line.full.split(/(?<=\.) /u)),
    },
    evidence: proof(
      answer,
      ...steps.map(({ credit, facts }) =>
        facts.map((fact) => {
          if (credit.full.includes(fact)) return fact;
          // Numeric givens may be printed inside a complete equation.
          const number = /^\$(\d+)\$$/.exec(fact)?.[1];
          const formula =
            number &&
            [...credit.full.matchAll(/\$[^$\n]+\$/g)]
              .map(([match]) => match)
              .find((math) => new RegExp(`\\b${number}\\b`).test(math));
          if (!formula)
            throw Error(`풀이 근거가 빠졌습니다. ${fact}: ${credit.full}`);
          return formula;
        }),
      ),
    ),
  };
}

export function chapterFamily<const Values extends readonly number[]>(
  lesson: Lesson,
  config: {
    key: string;
    title: string;
    insight: string;
    difficulty: ReasoningFamily["difficulty"];
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly [Values, Values, Values, Values];
    derive(values: Values): ReturnType<typeof worked>;
  },
) {
  const { key, prompt, editions, derive, ...source } = config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const parser = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^\${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,3})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let cursor = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[cursor++])));
  }

  const id = familyPrefix + key;
  const family = written({
    ...source,
    id,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      branch: key,
      content: print(values),
      ...derive(values).model,
    })),
    inspect(content) {
      const match = parser.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      // The parser reads each numeric slot of this family's printed task.
      return derive(values as unknown as Values).evidence;
    },
  });
  return family;
}
