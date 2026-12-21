import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, range, requireCondition, response };
export const idPrefix = "reasoning-g4-r20261221-ch24-";
export const sections = [
  "2-4-1 수직과 수선",
  "2-4-2 평행과 평행선",
  "2-4-3 평행선 사이의 거리",
  "2-4-4 사다리꼴",
  "2-4-5 평행사변형",
  "2-4-6 마름모",
  "2-4-7 여러 가지 사각형",
] as const;

export const m = (n: number | string) => "$" + n + "$";
export const deg = (n: number) => m(n + "^\\circ");
export const cm = (n: number) => m(n + "\\,\\mathrm{cm}");
export const mm = (n: number) => m(n + "\\,\\mathrm{mm}");
export const eq = (lhs: string, result: number) => m(lhs + "=" + result);
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const join = (values: readonly string[]) => values.join(", ");
export const pair = (a: number, b: number) => m("(" + a + ", " + b + ")");
export function pairs<T>(values: readonly T[]) {
  return values.flatMap((left, i) =>
    values.slice(i + 1).map((right) => [left, right] as const),
  );
}

type Proof = readonly [
  answer: string,
  first: string,
  second: string,
  third: string,
];

function neutral(text: string) {
  return text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
}

export function author(
  lesson: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  difficulty: ReasoningFamily["difficulty"],
) {
  return function family(config: {
    key: string;
    title: string;
    insight: string;
    prerequisites: readonly string[];
    prompt: string;
    editions: readonly (readonly number[])[];
    explain(values: readonly number[]): ReturnType<typeof response>;
    check(values: readonly number[]): Proof;
  }): ReasoningFamily {
    const { key, prompt, editions, explain, check, ...details } = config;
    const parts = neutral(prompt).split("@");
    const grammar = new RegExp(
      "^" +
        parts
          .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("(0|[1-9]\\d{0,2})") +
        "$",
    );
    function print(values: readonly number[]) {
      requireCondition(parts.length === values.length + 1);
      let slot = 0;
      return reasoningJosa(prompt.replace(/@/g, () => String(values[slot++])));
    }
    return written({
      ...details,
      id: idPrefix + key,
      grade: "초4",
      section: sections[lesson - 1],
      difficulty,
      directSelectionOnly: true,
      cases: editions.map((values) => {
        const solution = explain(values);
        return {
          parameters: { values: [...values] },
          branch: key,
          content: print(values),
          ...solution,
          steps: solution.steps.flatMap((paragraph) =>
            paragraph.split(/(?<=\.) /u),
          ),
        };
      }),
      inspect(content) {
        const match = grammar.exec(neutral(content));
        requireCondition(match !== null);
        // Solve from the exact visible conditions, independent of the edition table and explanation.
        const values = match.slice(1).map(Number);
        requireCondition(print(values) === content);
        const [answer, ...facts] = check(values);
        return { answer, methods: facts.map((fact) => [fact]) };
      },
    });
  };
}
