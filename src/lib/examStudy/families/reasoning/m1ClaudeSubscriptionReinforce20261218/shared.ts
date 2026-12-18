import { stableStringify } from "../../../identity";
import { requireCondition } from "../foundations/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { mark, only, read, requireCondition } from "../foundations/shared";
export { proof, response } from "../lessons/shared";

export const tex = String.raw;
export const deg = (n: number | string) => `${n}^{\\circ}`;
export const roman = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{${roman(name)}}`;
export const ang = (name: string) => `\\angle${roman(name)}`;
export const cm = (n: number | string) => `${n}\\,\\mathrm{cm}`;

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a);
}

/** Exact rational in lowest terms, as TeX, with the sign in front. */
export function frac(numerator: number, denominator: number) {
  requireCondition(
    Number.isSafeInteger(numerator) &&
      Number.isSafeInteger(denominator) &&
      denominator !== 0,
  );
  const sign = numerator * denominator < 0 ? "-" : "";
  const [a, b] = [Math.abs(numerator), Math.abs(denominator)];
  const g = gcd(a, b);
  const [n, d] = [a / g, b / g];
  return n === 0 ? "0" : d === 1 ? `${sign}${n}` : `${sign}\\frac{${n}}{${d}}`;
}

/** A printed list of numbers, each in its own math span. */
export const list = (values: readonly (number | string)[]) =>
  values.map((v) => `$${v}$`).join(", ");

// Only locating the integer slots is neutral. The exact printed sentence,
// including the particles after formulas, must be reproduced afterwards.
function neutral(text: string) {
  return text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
}

/** One prompt template whose `@` slots are visible integers. */
export function prompt(template: string) {
  const parts = neutral(template).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(-?\\d{1,6})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(
      parts.length === values.length + 1 &&
        values.every((v) => Number.isSafeInteger(v)),
    );
    let at = 0;
    return reasoningJosa(template.replace(/@/g, () => String(values[at++])));
  };
  return {
    print,
    parse(content: string) {
      const hit = pattern.exec(neutral(content));
      requireCondition(Boolean(hit));
      const values = hit!.slice(1).map(Number);
      requireCondition(print(values) === content);
      return values;
    },
  };
}

type Evidence = { answer: string; methods: string[][] };
type FiguredTask = Omit<ReasoningFamily, "solve" | "methodEvidence"> & {
  inspect(content: string, figure: Record<string, unknown>): Evidence;
};

/** A written family whose givens are split between the prompt and a figure. */
export function figured({ inspect, ...source }: FiguredTask): ReasoningFamily {
  const need = (figure?: Record<string, unknown>) => {
    if (!figure) throw Error("발문에 필요한 그림이 없습니다.");
    return figure;
  };
  return {
    ...source,
    cases: source.cases.map((item) => {
      requireCondition(Boolean(item.figureSpec));
      return {
        ...item,
        content: reasoningJosa(item.content),
        answer: reasoningJosa(item.answer),
        steps: item.steps.map(reasoningJosa),
      };
    }),
    solve: (content, figure) =>
      reasoningJosa(inspect(content, need(figure)).answer),
    methodEvidence: (content, figure) => inspect(content, need(figure)).methods,
  };
}

/** The printed figure must equal the one rebuilt from its own readable data. */
export function sameFigure(
  printed: Record<string, unknown>,
  rebuilt: Record<string, unknown>,
) {
  requireCondition(stableStringify(printed) === stableStringify(rebuilt));
}
