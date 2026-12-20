import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only } from "../foundations/shared";
export { range };
export const m = (value: number | string) => `$${value}$`;
export const cm = (value: number) => `$${value}$ cm`;
export const area = (value: number, unit = "cm") =>
  `$${value}\\,\\mathrm{${unit}}^2$`;
export const list = (values: readonly number[]) => m(values.join(", "));
export const pairs = (values: readonly (readonly number[])[]) =>
  m(values.map(([a, b]) => `(${a}, ${b})`).join(", "));
export const eq = (expression: string, value: number) =>
  m(`${expression}=${value}`);
export const product = (a: number, b: number) => eq(`${a}\\times${b}`, a * b);

const sections = {
  1: "정다각형과 사각형의 둘레",
  2: "1cm², 직사각형과 정사각형의 넓이",
  3: "1cm²보다 더 큰 넓이의 단위",
  4: "평행사변형과 삼각형의 넓이",
  5: "마름모와 사다리꼴의 넓이",
} as const;

export const prefix = "reasoning-g5-r20261221-ch16-";
export const inverse = "e3-1-3-2-c1";
export const exact = "e3-2-2-3-c2";
export const remainder = "e3-2-2-3-c1";
export const factors = "e5-1-2-2-c2";
export const multiple = "e5-1-2-1-c2";
export const common = "e5-1-2-3-c1";
export const commonMultiple = "e5-1-2-5-c1";
export const fixedSum = "e4-1-6-4-c2";
export const pattern = "e4-1-6-2-c2";
export const parallel = "e4-2-4-3-c2";
export const square = "e4-2-4-7-c3";
export const rectangle = "e4-2-4-7-c2";
export const regular = "e4-2-6-2-c1";
export const perimeter = "e5-1-6-1-c3";
export const rectangleArea = "e5-1-6-2-c2";
export const triangleArea = "e5-1-6-4-c4";

type Row = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
];
type Facts = readonly (readonly (string | number)[])[];

export function family<const V extends readonly [number, ...number[]]>(config: {
  key: string;
  lesson: keyof typeof sections;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly [V, V, V, V];
  explain(values: V): readonly [answer: string, Row, Row, Row];
  check(values: V): readonly [answer: string, Facts];
}) {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("([1-9]\\d{0,6})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(values.length === parts.length - 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...source,
    id: prefix + key,
    grade: "초5",
    section: `1-6-${lesson} ${sections[lesson]}`,
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [answer, ...rows] = explain(values);
      const solved = response(answer, ...rows.map((row) => mark(...row)));
      return {
        ...solved,
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        steps: solved.steps.flatMap((line) => line.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const match = grammar.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [answer, facts] = check(values as unknown as V);
      return proof(answer, ...facts);
    },
  });
}
