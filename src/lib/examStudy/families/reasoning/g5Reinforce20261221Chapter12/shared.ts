import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { range };
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) =>
  values.length ? values.map(m).join(", ") : "없음";
export const pair = (a: number, b: number) => m(`(${a}, ${b})`);
export const times = (a: number, b: number) => m(`${a}\\times${b}=${a * b}`);
export const quotient = (a: number, b: number) => Math.floor(a / b);
export const divides = (a: number, b: number) => b % a === 0;
export const divisors = (a: number) => range(1, a).filter((d) => divides(d, a));
export const multiples = (a: number, end: number) =>
  range(1, quotient(end, a)).map((k) => k * a);
export function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const common = (a: number, b: number) =>
  divisors(a).filter((d) => divides(d, b));
export const inverse = "e3-1-3-2-c1";
export const remainder = "e3-2-2-3-c1";
export const exact = "e3-2-2-3-c2";
export const factors = "e5-1-2-2-c2";
export const divisor = "e5-1-2-1-c1";
export const multiple = "e5-1-2-1-c2";
export const commonDivisor = "e5-1-2-3-c1";
export const greatest = "e5-1-2-3-c2";
export const commonMultiple = "e5-1-2-5-c1";
export const least = "e5-1-2-5-c2";

const sections = {
  1: "약수와 배수",
  2: "약수와 배수의 관계",
  3: "공약수와 최대공약수",
  4: "최대공약수 구하는 방법",
  5: "공배수와 최소공배수",
  6: "최소공배수 구하는 방법",
} as const;

const prefix = "reasoning-g5-r20261221-ch12-";
type Row = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
];
type Facts = readonly [
  readonly (string | number)[],
  readonly (string | number)[],
  readonly (string | number)[],
];

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: keyof typeof sections;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): readonly [answer: string, Row, Row, Row];
  check(values: V): readonly [answer: string, Facts];
}) {
  const { key, lesson, prompt, editions, explain, check, ...source } = config;
  const id = `${prefix}${key}`;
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
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...source,
    id,
    grade: "초5",
    section: `1-2-${lesson} ${sections[lesson]}`,
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [answer, ...rows] = explain(values);
      const solved = response(answer, ...rows.map((row) => mark(...row)));
      return {
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        ...solved,
        steps: solved.steps.flatMap((text) => text.split(/(?<=\.) /u)),
      };
    }),
    inspect(content) {
      const tokens = grammar.exec(neutral(content));
      requireCondition(tokens !== null);
      // Read givens from the printed question for the independent check.
      const values = tokens.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [answer, facts] = check(values as unknown as V);
      return proof(answer, ...facts);
    },
  });
}
