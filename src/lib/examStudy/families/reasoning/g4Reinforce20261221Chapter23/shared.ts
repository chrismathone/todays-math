import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { only, range };
const sections = [
  "2-3-1 소수 두 자리 수, 세 자리 수 알아보기",
  "2-3-2 소수의 크기 비교하기",
  "2-3-3 소수 사이의 관계",
  "2-3-4 소수 한 자리 수의 덧셈",
  "2-3-5 소수 한 자리 수의 뺄셈",
  "2-3-6 소수 두 자리 수의 덧셈",
  "2-3-7 소수 두 자리 수의 뺄셈",
] as const;

export const prerequisites = {
  tenths: "e3-1-6-6-c4",
  readTenths: "e3-1-6-6-c3",
  compareTenths: "e3-1-6-7-c2",
  countCompare: "e3-1-6-7-c3",
  wholeCarry: "e3-1-1-1-c1",
  carryChain: "e3-1-1-2-c1",
  wholeBorrow: "e3-1-1-3-c1",
  pattern: "e4-1-6-1-c2",
  fixedSum: "e4-1-6-4-c2",
  place: "e4-2-3-1-c4",
  hundredth: "e4-2-3-1-c2",
  thousandth: "e4-2-3-1-c3",
  compare: "e4-2-3-2-c1",
  zero: "e4-2-3-2-c2",
  scale: "e4-2-3-3-c3",
  addTenth: "e4-2-3-4-c1",
  carryTenth: "e4-2-3-4-c2",
  borrowTenth: "e4-2-3-5-c2",
  addHundredth: "e4-2-3-6-c1",
} as const;

export const math = (v: number | string) => `$${v}$`;
export const list = (values: readonly (number | string)[]) =>
  values.map(math).join(", ");

/** Keep arithmetic in whole counts of the indicated decimal unit. */
function decimal(value: number, places: number) {
  requireCondition(Number.isSafeInteger(value) && value >= 0);
  const digits = String(value).padStart(places + 1, "0");
  return `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

export const tenth = (v: number) => decimal(v, 1);
export const hundredth = (v: number) => decimal(v, 2);
export const thousandth = (v: number) => decimal(v, 3);
export const label = (i: number) => "가나다라마바사아자"[i];
export const labels = (indices: readonly number[]) =>
  indices.map(label).join(", ");

export function step(
  evidence: string,
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return {
    evidence: reasoningJosa(evidence),
    mark: mark(full, partial, alternative, error),
  };
}

type Step = ReturnType<typeof step>;
type Lesson = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function family<const G extends readonly number[]>(
  lesson: Lesson,
  config: {
    key: string;
    level: "하" | "중" | "상";
    title: string;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly G[];
    explain(givens: G): {
      answer: string;
      steps: readonly [Step, Step, Step];
    };
    solve(givens: G): string;
  },
): ReasoningFamily {
  const { key, level, prompt, editions, explain, solve, ...metadata } = config;
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const normalized = normalize(prompt);
  const slots = [...normalized.matchAll(/@([123])?/g)].map((m) =>
    Number(m[1] ?? 0),
  );
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const grammar = new RegExp(
    "^" +
      normalized
        .split(/@[123]?/)
        .map(escape)
        .reduce(
          (pattern, part, i) =>
            i === 0
              ? part
              : pattern +
                (slots[i - 1]
                  ? `(\\d{1,4}\\.\\d{${slots[i - 1]}})`
                  : "(\\d{1,4})") +
                part,
          "",
        ) +
      "$",
  );
  function print(givens: readonly number[]) {
    requireCondition(slots.length === givens.length);
    let i = 0;
    return reasoningJosa(
      prompt.replace(/@[123]?/g, () => {
        const places = slots[i];
        const value = givens[i++];
        return places ? decimal(value, places) : String(value);
      }),
    );
  }
  const cases = editions.map((givens) => {
    const { answer, steps } = explain(givens);
    const model = response(answer, ...steps.map((entry) => entry.mark));
    return {
      parameters: { values: [...givens] },
      content: print(givens),
      branch: key,
      ...model,
      steps: model.steps.flatMap((paragraph) =>
        paragraph.split(/(?<=\.) (?=[가-힣$‘])/u),
      ),
    };
  });
  if (
    cases.length < 4 ||
    cases.some((c) => !c.answer || c.steps.length < 5) ||
    new Set(cases.map((c) => c.answer)).size !== cases.length
  ) {
    throw new Error(`${key}: 각 판본에 서로 다른 답이 필요합니다.`);
  }
  return written({
    ...metadata,
    id: `reasoning-g4-r20261221-ch23-${key}`,
    grade: "초4",
    section: sections[lesson - 1],
    difficulty: `심화${level}`,
    directSelectionOnly: true,
    cases,
    inspect(content) {
      const match = grammar.exec(normalize(content));
      requireCondition(match !== null);
      // The slots are decoded from the printed question, including trailing zeroes.
      const values = match
        .slice(1)
        .map((token) => Number(token.replace(".", "")));
      requireCondition(print(values) === content);
      const givens = values as unknown as G;
      return proof(
        solve(givens),
        ...explain(givens).steps.map((entry) => entry.evidence),
      );
    },
  });
}
