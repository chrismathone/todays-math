import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { independentAnswer, type CheckKey } from "./independent";

export * from "./quantities";
export { only, range, requireCondition };
export const prefix = "reasoning-g5-r20261221-ch14-";

export const sections = [
  "1-4-1 크기가 같은 분수 알아보기",
  "1-4-2 분수를 간단하게 나타내기",
  "1-4-3 통분",
  "1-4-4 분수의 크기 비교",
  "1-4-5 분수와 소수의 크기 비교",
] as const;
const levels = ["심화하", "심화중", "심화상"] as const;
type ConceptId = `e${3 | 4 | 5}-${number}-${number}-${number}-c${number}`;
type Method = [
  fact: string,
  explanation: string,
  partial: string,
  alternative: string,
  error: string,
];

export function result(answer: string, ...methods: [Method, Method, Method]) {
  return { answer, methods };
}

export function family<const V extends readonly number[]>(config: {
  key: CheckKey;
  lesson: 1 | 2 | 3 | 4 | 5;
  level: 0 | 1 | 2;
  title: string;
  insight: string;
  prerequisites: readonly ConceptId[];
  prompt: string;
  editions: readonly [V, V, V, V];
  solve(values: V): ReturnType<typeof result>;
}): ReasoningFamily {
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(config.prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(\\d{1,3}(?:\\.\\d{1,3})?)") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(
      config.prompt.replace(/@/g, () => String(values[index++])),
    );
  }
  function read(content: string) {
    const match = pattern.exec(normalize(content));
    requireCondition(match !== null);
    const values = match.slice(1).map(Number);
    requireCondition(print(values) === content);
    return values;
  }

  const author = written({
    id: prefix + config.key,
    grade: "초5",
    section: sections[config.lesson - 1],
    difficulty: levels[config.level],
    title: config.title,
    insight: config.insight,
    prerequisites: config.prerequisites,
    directSelectionOnly: true,
    cases: config.editions.map((values) => {
      const { answer, methods } = config.solve(values);
      const model = response(
        answer,
        ...methods.map(([, explanation, partial, alternative, error]) =>
          mark(explanation, partial, alternative, error),
        ),
      );
      return {
        parameters: { values: [...values] },
        content: print(values),
        branch: config.key,
        ...model,
        steps: model.steps.flatMap((paragraph) => paragraph.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const values = read(content);
      const { methods } = config.solve(values as unknown as V);
      return proof(
        independentAnswer[config.key](values),
        ...methods.map(([fact]) => reasoningJosa(fact)),
      );
    },
  });
  return {
    ...author,
    solve(content, figure) {
      requireCondition(figure === undefined);
      return reasoningJosa(independentAnswer[config.key](read(content)));
    },
  };
}
