import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, proof, range, requireCondition, response };
export const tex = String.raw;
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const pair = (left: number, right: number) => m(`(${left}, ${right})`);
export const pairs = (values: readonly (readonly [number, number])[]) =>
  values.map(([left, right]) => pair(left, right)).join(", ");
export const addSubtract = "e5-1-1-1-c1";
export const parentheses = "e5-1-1-3-c2";
export const inverse = "e3-1-3-2-c2";
export const remainder = "e4-1-3-6-c2";
export const splitProduct = "e4-1-3-2-c2";
export const factors = "e5-1-2-1-c1";
export const multiples = "e5-1-2-5-c3";

const sections = [
  "1-3-1 두 양 사이의 대응 관계",
  "1-3-2 대응 관계를 식으로 나타내기",
  "1-3-3 생활 속에서 대응 관계를 찾아 식으로 나타내기",
] as const;

export const familyId = (key: string) => `reasoning-g5-r20261221-ch13-${key}`;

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
  lesson: 1 | 2 | 3;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Edition[];
  explain(values: Edition): ReturnType<typeof response>;
  check(values: Edition): ReturnType<typeof proof>;
}) {
  const normalize = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const parts = normalize(prompt).split("@");
  const pattern = new RegExp(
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
    cases: editions.map((values) => {
      const solution = explain(values);
      return {
        ...solution,
        parameters: { values: [...values] },
        content: print(values),
        branch: key,
        steps: solution.steps.flatMap((line) => line.split(/(?<=\.) /)),
      };
    }),
    inspect(content) {
      const match = pattern.exec(normalize(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      // The anchored template supplies exactly the slots of the edition tuple.
      return check(values as unknown as Edition);
    },
  });
}
