import { fmtFrac, lcm } from "@/lib/elementary/math";
import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, range, requireCondition };
export const tex = String.raw;
export const m = (body: string | number) => `$${body}$`;
export const raw = (n: number, d: number) => tex`\frac{${n}}{${d}}`;
export const f = (n: number, d: number) => m(fmtFrac(n, d));
export const numbers = (values: readonly number[]) => values.map(m).join(", ");
export const labels = ["가", "나", "다", "라"] as const;

export function grid(denominators: readonly number[]) {
  const d = denominators.reduce(lcm, 1);
  return {
    d,
    at: (n: number, den: number, whole = 0) => (d / den) * n + whole * d,
    unit: m(raw(1, d)),
    value: (n: number) => f(n, d),
    part: (n: number) => m(raw(n, d)),
  };
}

export function ticks(terms: readonly number[], operator: "+" | "-") {
  const total = terms
    .slice(1)
    .reduce(
      (acc, term) => (operator === "+" ? acc + term : acc - term),
      terms[0],
    );
  return m(`${terms.join(operator)}=${total}`);
}

export function addTrace(terms: readonly number[], d: number) {
  const sum = terms.reduce((acc, term) => acc + term, 0);
  return equation([
    terms.map((n) => fmtFrac(n, d)).join("+"),
    terms.map((n) => raw(n, d)).join("+"),
    raw(sum, d),
    fmtFrac(sum, d),
  ]);
}

export function diffTrace(a: number, b: number, d: number) {
  return equation([
    `${fmtFrac(a, d)}-${fmtFrac(b, d)}`,
    `${raw(a, d)}-${raw(b, d)}`,
    raw(a - b, d),
    fmtFrac(a - b, d),
  ]);
}

function equation(parts: readonly string[]) {
  return m(parts.filter((part, index) => part !== parts[index - 1]).join("="));
}

export function uniqueBest<T>(items: readonly T[], score: (item: T) => number) {
  requireCondition(items.length > 0);
  const best = Math.max(...items.map(score));
  const winners = items.filter((item) => score(item) === best);
  requireCondition(winners.length === 1);
  return winners[0];
}

export function result(
  answer: string,
  first: MethodMark,
  second: MethodMark,
  third: MethodMark,
) {
  const solution = response(answer, first, second, third);
  return { ...solution, steps: solution.steps.flatMap(sentences) };
}

function sentences(paragraph: string) {
  return paragraph.split(/(?<=\.) (?=[가-힣$])/u);
}

const sections = [
  "1-5-1 진분수의 덧셈",
  "1-5-2 대분수의 덧셈",
  "1-5-3 진분수의 뺄셈",
  "1-5-4 대분수의 뺄셈",
] as const;
export const prefix = "reasoning-g5-r20261221-ch15-";

/** Slots provide the complete visible conditions. The solver rereads the
 * printed problem, then checks the result independently of its explanation. */
export function family<const V extends readonly number[]>(source: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  title: string;
  difficulty: ReasoningFamily["difficulty"];
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof result>;
  solve(values: V): string;
}) {
  const { key, lesson, prompt, editions, explain, solve, ...metadata } = source;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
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
    ...metadata,
    grade: "초5",
    section: sections[lesson - 1],
    id: prefix + key,
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      ...explain(values),
      content: print(values),
      branch: key,
      parameters: { values: [...values] },
    })),
    inspect(content) {
      const hit = pattern.exec(neutral(content));
      requireCondition(hit !== null && hit[0] === neutral(content));
      // The template has the same slots as the edition tuples. All values here
      // come from the printed question.
      const values = hit.slice(1).map(Number) as unknown as V;
      requireCondition(print(values) === content);
      const answer = solve(values);
      const explanation = explain(values);
      requireCondition(answer === explanation.answer);
      return proof(
        answer,
        ...explanation.methods.map((method) => sentences(method.full)),
      );
    },
  });
}
