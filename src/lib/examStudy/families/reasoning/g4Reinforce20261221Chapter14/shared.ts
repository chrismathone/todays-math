export { range } from "../lessons/shared";
import { stableStringify } from "../../../identity";
import { mark, requireCondition } from "../foundations/shared";
import { response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { idPrefix } from "./targets";

export const sections = [
  "1-4-1 점의 이동",
  "1-4-2 평면도형 밀기",
  "1-4-3 평면도형 뒤집기",
  "1-4-4 평면도형 돌리기",
] as const;

export const m = (n: string | number) => "$" + n + "$";
export const deg = (n: number) => m(n + "^\\circ");
export const list = (ns: readonly number[]) => ns.map(m).join(", ");
export const nth = (n: number) => m(n) + "번";
export const spot = (r: number, c: number) => m("(" + r + ", " + c + ")");
export const cells = (ns: readonly (readonly number[])[]) =>
  ns.map(([r, c]) => spot(r, c)).join(", ");
export const count = (n: number) => m(n) + "가지";
export const steps = (n: number) => m(n) + "칸";
export const times = (n: number) => m(n) + "번";
type Credit = [
  full: string,
  partial: string,
  alternative: string,
  error: string,
];

export function write(
  answer: string,
  opening: string,
  first: Credit,
  second: Credit,
  third: Credit,
  closing: string,
) {
  return response(
    answer,
    opening,
    mark(...first),
    mark(...second),
    mark(...third),
    closing,
  );
}

type Checked = [
  answer: string,
  firstEvidence: string,
  secondEvidence: string,
  thirdEvidence: string,
];

function neutral(content: string) {
  return content.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
}

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof write>;
  check(values: V): Checked;
  figure?(values: V): Record<string, unknown>;
}): ReasoningFamily {
  const { key, lesson, prompt, editions, explain, check, figure, ...source } =
    config;
  const parts = neutral(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  function inspect(content: string, spec: Record<string, unknown> | undefined) {
    const match = grammar.exec(neutral(content));
    requireCondition(match !== null);
    // Read exact conditions from the printed question, without consulting the case table.
    const values = match.slice(1).map(Number) as unknown as V;
    requireCondition(print(values) === content);
    requireCondition(
      stableStringify(figure?.(values) ?? null) ===
        stableStringify(spec ?? null),
    );
    return check(values);
  }
  return {
    ...source,
    id: idPrefix + key,
    grade: "초4",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
      ...explain(values),
      figureSpec: figure?.(values),
    })),
    solve(content, spec) {
      return reasoningJosa(inspect(content, spec)[0]);
    },
    methodEvidence(content, spec) {
      return inspect(content, spec)
        .slice(1)
        .map((fact) => [fact]);
    },
  };
}
