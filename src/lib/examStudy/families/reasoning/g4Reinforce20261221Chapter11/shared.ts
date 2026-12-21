import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, requireCondition, range } from "../lessons/shared";
export const m = (n: number | string) => `$${n}$`;
export const list = (numbers: readonly number[]) => numbers.map(m).join(", ");
export const eq = (left: number | string, right: number) =>
  m(`${left}=${right}`);
export const times = String.raw`\times `;
export const div = String.raw`\div `;
export const prefix = "reasoning-g4-r20261221-ch11-";

export const prerequisites = {
  carry: "e3-1-1-2-c1",
  exchange: "e3-1-1-4-c3",
  subtract: "e3-1-1-4-c1",
  multiply: "e3-1-4-2-c2",
  tens: "e3-1-4-1-c2",
  share: "e3-1-3-1-c1",
  inverse: "e3-1-3-3-c1",
  remainder: "e3-2-2-3-c3",
  tenThousand: "e4-1-1-1-c1",
  places: "e4-1-1-2-c1",
  zero: "e4-1-1-2-c2",
  million: "e4-1-1-3-c4",
  hundredMillion: "e4-1-1-4-c2",
  trillion: "e4-1-1-5-c2",
  interval: "e4-1-1-6-c1",
} as const;

const sections = [
  "1-1-1 1000이 10개인 수 알아보기",
  "1-1-2 다섯 자리 수 알아보기",
  "1-1-3 10000이 몇십 개, 몇백 개, 몇천 개인 수 알아보기",
  "1-1-4 억 알아보기",
  "1-1-5 조 알아보기",
  "1-1-6 수 뛰어서 세기",
  "1-1-7 수의 크기 비교",
] as const;

type Method = ReturnType<typeof mark>;
type Lesson = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function family<const Givens extends readonly number[]>(config: {
  key: string;
  lesson: Lesson;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Givens[];
  answer(values: readonly number[]): string;
  model(values: Givens): [readonly number[], Method, Method, Method];
  check(values: Givens): {
    answer: readonly number[];
    evidence: [number, number, number];
  };
}): ReasoningFamily {
  const { key, lesson, prompt, editions, answer, model, check, ...metadata } =
    config;
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,15})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(
      parts.length === values.length + 1 && values.every(Number.isSafeInteger),
    );
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };
  function inspect(content: string) {
    const match = pattern.exec(normalize(content));
    requireCondition(match !== null);
    const values = match.slice(1).map(Number);
    requireCondition(print(values) === content);
    // This tuple comes from the visible question, not the finite case table.
    return values as unknown as Givens;
  }
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = model(values);
      const solution = response(answer(result), ...methods);
      const sentences = solution.steps.flatMap((step) =>
        step.split(/(?<=\.) /),
      );
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps:
          sentences.length >= 5
            ? sentences
            : [...sentences, `답은 다음과 같다. ${solution.answer}`],
      };
    }),
    inspect(content) {
      const values = inspect(content);
      const result = check(values);
      const [, ...methods] = model(values);
      // The checker computes each number independently. The model tells us
      // whether that number is printed alone, in a list or within a calculation.
      const evidence = result.evidence.map((number, i) => {
        const span = methods[i].full
          .match(/\$[^$]+\$/g)
          ?.find((formula) => formula.match(/\d+/g)?.includes(String(number)));
        if (!span)
          throw new Error(`${key}: 채점 근거 ${i + 1}에 ${number} 없음`);
        return span;
      });
      return proof(answer(result.answer), ...evidence);
    },
  });
}

export function verified(
  answer: readonly number[],
  evidence: [number, number, number],
) {
  requireCondition([...answer, ...evidence].every(Number.isSafeInteger));
  return { answer, evidence };
}
