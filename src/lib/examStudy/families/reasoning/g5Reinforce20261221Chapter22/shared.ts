import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, proof, range, requireCondition, response };
export const tex = String.raw;
export const m = (value: number | string) => `$${value}$`;
export const list = (values: readonly number[]) => values.map(m).join(", ");
export type Fraction = readonly [number, number];
export const raw = (top: number, bottom: number) =>
  bottom === 1 ? String(top) : tex`\frac{${top}}{${bottom}}`;
export const frac = (top: number, bottom: number) => m(fmtFrac(top, bottom));
export const show = (value: Fraction) => fmtFrac(...value);
export const plus = (a: Fraction, b: Fraction) => addFrac(...a, ...b);
export const minus = (a: Fraction, b: Fraction) => subFrac(...a, ...b);
export const times = (a: Fraction, b: Fraction) => mulFrac(...a, ...b);
export const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
export const fractionForm = tex`$\frac{@}{@}$`;
export const mixedForm = tex`$@\frac{@}{@}$`;

export const equalFractions = "e5-1-4-1-c1";
export const reduction = "e5-1-4-2-c1";
export const comparing = "e5-1-4-4-c2";
export const adding = "e5-1-5-1-c1";
export const subtracting = "e5-1-5-3-c1";
export const multiples = "e5-1-2-1-c2";
export const factorPairs = "e5-1-2-2-c2";
export const bounds = "e5-2-1-3-c2";
export const roundingUp = "e5-2-1-4-c3";
export const rectangularArea = "e5-1-6-2-c2";

const sections = [
  "2-2-1 (분수)×(자연수)의 계산",
  "2-2-2 (자연수)×(분수)의 계산",
  "2-2-3 진분수의 곱셈",
  "2-2-4 여러 가지 분수의 곱셈",
] as const;

export const familyId = (key: string) => `reasoning-g5-r20261221-ch22-${key}`;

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
  lesson: 1 | 2 | 3 | 4;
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
import { addFrac, fmtFrac, mulFrac, subFrac } from "@/lib/elementary/math";
