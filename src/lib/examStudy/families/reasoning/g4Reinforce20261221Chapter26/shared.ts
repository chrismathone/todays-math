import { stableStringify } from "../../../identity";
import { mark, requireCondition } from "../foundations/shared";
import { response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { idPrefix } from "./targets";

export { only, requireCondition } from "../foundations/shared";
export { range } from "../lessons/shared";
export { polyName } from "@/lib/elementary/format";

export const result = (value: number) => "=" + value + "$";
export const m = (value: number | string) => "$" + value + "$";
export const deg = (value: number) => m(value + "^\\circ");
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const cm = (value: number) => m(value + "\\,\\mathrm{cm}");
export const point = (name: string) => m("\\mathrm{" + name + "}");
export const segment = (name: string) =>
  m("\\overline{\\mathrm{" + name + "}}");
export const row = (value: number) => m(value) + "행";
export const col = (value: number) => m(value) + "열";

const sections = [
  "2-6-1 다각형",
  "2-6-2 정다각형",
  "2-6-3 대각선",
  "2-6-4 모양 만들기와 채우기",
] as const;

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
  conclusion: string,
) {
  return response(
    answer,
    opening,
    mark(...first),
    mark(...second),
    mark(...third),
    conclusion,
  );
}

type Fact = string | readonly string[];
type Checked = [answer: string, first: Fact, second: Fact, third: Fact];
const neutral = (text: string) =>
  text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  geometryPoints?: string;
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof write>;
  check(values: V): Checked;
  figure?(values: V): Record<string, unknown>;
}): ReasoningFamily {
  const { key, lesson, prompt, editions, explain, check, figure, ...source } =
    config;
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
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
    const match = pattern.exec(neutral(content));
    requireCondition(match !== null);
    // Conditions come from the printed question. The finite table is used only for generation.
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
    grade: "초4",
    id: idPrefix + key,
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
      const [, ...facts] = inspect(content, spec);
      return facts.map((fact) => (typeof fact === "string" ? [fact] : fact));
    },
  };
}
