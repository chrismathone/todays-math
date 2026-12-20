import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { range, requireCondition };
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const pairs = (values: readonly (readonly number[])[]) =>
  values.map((pair) => m(`(${pair.join(", ")})`)).join(", ");
export const familyId = (key: string) => `reasoning-g5-r20261221-ch21-${key}`;
export const place = "e4-1-1-7-c2";
export const division = "e4-1-3-6-c2";
export const multiples = "e5-1-2-1-c2";
export const commonMultiples = "e5-1-2-5-c1";
export const addition = "e5-1-1-1-c1";
export const correspondence = "e5-1-3-1-c1";
export const closedBounds = "e5-2-1-1-c3";
export const openBounds = "e5-2-1-2-c3";
export const ceiling = "e5-2-1-4-c1";
export const floor = "e5-2-1-5-c1";

const sections = [
  "2-1-1 이상과 이하 알아보기",
  "2-1-2 초과와 미만 알아보기",
  "2-1-3 수의 범위를 알고 문제 해결하기",
  "2-1-4 올림 알아보기",
  "2-1-5 버림 알아보기",
  "2-1-6 반올림 알아보기와 어림의 활용",
] as const;

type Checkpoint = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
];
export function worked(
  answer: string,
  first: Checkpoint,
  second: Checkpoint,
  third: Checkpoint,
) {
  const result = response(
    answer,
    mark(...first),
    mark(...second),
    mark(...third),
  );
  return {
    ...result,
    steps: result.steps.flatMap((step) => step.split(/(?<=\.) /)),
  };
}

export function family<const Edition extends readonly number[]>({
  key,
  lesson,
  prompt,
  editions,
  explain,
  check,
  ...metadata
}: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Edition[];
  explain(values: Edition): ReturnType<typeof worked>;
  check(
    values: Edition,
  ): readonly [
    answer: string,
    ...evidence: (number | string | readonly (number | string)[])[],
  ];
}) {
  const normalize = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(prompt).split("@");
  const grammar = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,3})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...metadata,
    id: familyId(key),
    grade: "초5",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      ...explain(values),
      parameters: { values: [...values] },
      content: print(values),
      branch: key,
    })),
    inspect(content) {
      const match = grammar.exec(normalize(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [answer, ...evidence] = check(values as unknown as Edition);
      return proof(answer, ...evidence);
    },
  });
}
