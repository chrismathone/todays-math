import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { verifyPrinted } from "./verifyPrinted";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export const sections = [
  "2-1-1 진분수의 덧셈",
  "2-1-2 진분수의 뺄셈",
  "2-1-3 대분수의 덧셈",
  "2-1-4 대분수의 뺄셈",
] as const;

export const prefix = "reasoning-g4-r20261221-ch21-";
export * from "./format";

export function line(
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return mark(full, partial, alternative, error);
}

function judged(answer: string, ...lines: ReturnType<typeof mark>[]) {
  const model = response(answer, ...lines);
  return {
    ...model,
    steps: model.steps.flatMap((text) => text.split(/(?<=\.) /u)),
  };
}

export { judged, only, range, requireCondition };

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  work(values: V): ReturnType<typeof judged>;
}) {
  const { key, lesson, prompt, editions, work, ...source } = config;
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
  const print = (values: readonly number[]) => {
    requireCondition(values.length + 1 === parts.length);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  };
  const cases = editions.map((values) => ({
    parameters: { values: [...values] },
    content: print(values),
    branch: key,
    ...work(values),
  }));
  requireCondition(
    new Set(cases.map((item) => item.answer)).size === cases.length,
  );
  return written({
    ...source,
    id: prefix + key,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases,
    inspect(content) {
      const tokens = grammar.exec(neutral(content));
      requireCondition(tokens !== null);
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      const result = verifyPrinted(key, values);
      return {
        answer: result.answer,
        methods: result.methods.map((row) => row.map(reasoningJosa)),
      };
    },
  });
}
