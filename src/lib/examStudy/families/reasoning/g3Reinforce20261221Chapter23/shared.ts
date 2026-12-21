import { n } from "@/lib/elementary/format";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, n, range, requireCondition };
export { only } from "../foundations/shared";

export const prefix = "reasoning-g3-r20261221-ch23-";
export const point = (name: string) => n(String.raw`\mathrm{${name}}`);
export const segment = (name: string) =>
  n(String.raw`\overline{\mathrm{${name}}}`);
export const cm = (value: number) => n(String.raw`${value}\,\mathrm{cm}`);
export const mm = (value: number) => n(String.raw`${value}\,\mathrm{mm}`);
export const add = (...values: number[]) =>
  n(values.join("+") + "=" + values.reduce((sum, value) => sum + value, 0));
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) =>
  n(String.raw`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) =>
  n(String.raw`${a}\div${b}=${a / b}`);
export const list = (values: readonly number[]) => values.map(n).join(", ");

export const p = {
  segment: "e3-1-2-1-c1",
  line: "e3-1-2-1-c7",
  equalShare: "e3-1-3-1-c1",
  inverse: "e3-1-3-3-c1",
  ruler: "e3-1-5-1-c3",
  convert: "e3-1-5-1-c2",
  remainder: "e3-2-2-3-c3",
  radius: "e3-2-3-1-c2",
  diameter: "e3-2-3-1-c3",
  halves: "e3-2-3-1-c5",
  sameRadius: "e3-2-3-2-c1",
  double: "e3-2-3-2-c2",
  sameSize: "e3-2-3-2-c3",
} as const;

const sections = [
  "2-3-1 원의 중심, 지름, 반지름",
  "2-3-2 원의 성질",
  "2-3-3 원 그리기",
] as const;

type Evidence = readonly [
  readonly string[],
  readonly string[],
  readonly string[],
];

export function family<const Given extends readonly number[], Result>(config: {
  key: string;
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  answer(result: Result): string;
  explain(values: Given): [Result, MethodMark, MethodMark, MethodMark];
  solve(values: Given): [Result, Evidence];
}) {
  const { key, lesson, prompt, editions, answer, explain, solve, ...metadata } =
    config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const pattern = new RegExp(
    "^" +
      neutral(prompt)
        .split("@")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    let index = 0;
    const text = prompt.replace(/@/g, () => String(values[index++]));
    requireCondition(index === values.length);
    return reasoningJosa(text);
  };
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = explain(values);
      const solution = response(answer(result), ...methods);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps: [
          ...solution.steps.flatMap((paragraph) => paragraph.split(/(?<=\.) /)),
          solution.answer,
        ],
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, evidence] = solve(values as unknown as Given);
      return proof(answer(result), ...evidence);
    },
  });
}
