import { evalTex, fracText } from "@/lib/middle/judge/texArith";
import { neg, rat } from "@/lib/stepwise/rational";

import {
  compactTwinMath,
  ratKey,
  readTwinScalar,
  singleTwinAnswer,
  type VerifiedTwinTask,
} from "./retryTwinMath";

const CALCULATE =
  /^(?:(?:다음(?:식을|을)?계산하시오|다음식의값을구하시오)@|@의값은)$/u;
const LAWS = /^(덧셈|곱셈)의교환법칙과결합법칙을이용하여다음을계산하시오@$/u;
const FRACTION = String.raw`\\dfrac\{\d{1,4}\}\{[1-9]\d{0,3}\}`;
const VALUE = String.raw`(?:${FRACTION}|\d{1,4})`;
const OPERAND = String.raw`(?:\([+-]?${VALUE}\)|${VALUE})(?:\^\{[234]\})?`;
const FLAT_EXPRESSION = new RegExp(
  String.raw`^[+-]?${OPERAND}(?:(?:[+-]|\\times|\\div)${OPERAND}){1,4}$`,
);
const TO_REPEATING = /^분수@[을를]순환소수로나타내시오$/u;
const DECIMAL_DIGIT =
  /^분수@[을를]소수로나타낼때,소수점아래@번째자리의숫자를구하시오$/u;
const TO_FRACTION =
  /^(?:다음순환소수를기약분수로나타내시오@|순환소수@[을를]기약분수로나타내시오)$/u;

function scalarKey(text: string): string | null {
  const value = singleTwinAnswer(text);
  const parsed = value === null ? null : readTwinScalar(value);
  return parsed && ratKey(parsed);
}

/** Restrict the independent evaluator to a flat series of explicit operands.
 * A same-method match requires a change in the calculation structure. */
export function rationalOperationTwinTask(
  frame: string,
  math: string,
): VerifiedTwinTask | null {
  const laws = LAWS.exec(frame);
  if (!laws && !CALCULATE.test(frame)) return null;
  const source = compactTwinMath(math)
    .replace(/\\[t]?frac\b/g, "\\dfrac")
    .replace(/\\(?:cdot|times)\b|[×·]/g, "\\times")
    .replace(/÷/g, "\\div")
    .replace(/\^([234])(?!\d)/g, "^{$1}");
  if (!FLAT_EXPRESSION.test(source)) return null;
  const [first, ...tail] = source.match(new RegExp(OPERAND, "g"))!;
  const operators = source
    .replace(new RegExp(OPERAND, "g"), "@")
    .match(/(?:\\times|\\div|[+-])(?=@)/g)!;
  const lead = /^[+-]/.test(source) ? operators.shift() : undefined;
  const additive = operators.every((op) => op === "+" || op === "-");
  const multiplicative = operators.every(
    (op) => op === "\\times" || op === "\\div",
  );
  if (
    (!additive && !multiplicative) ||
    (laws?.[1] === "덧셈" && !operators.every((op) => op === "+")) ||
    (laws?.[1] === "곱셈" && !operators.every((op) => op === "\\times"))
  )
    return null;
  const operands = [first, ...tail].map((token) =>
    /^(\(?[+-]?(?:\\dfrac\{\d+\}\{\d+\}|\d+)\)?)(?:\^\{([234])\})?$/.exec(
      token,
    )!,
  );
  const values = operands.map(([, base]) =>
    readTwinScalar(base.replace(/[()]/g, ""))!,
  );
  if (values.some((value) => !value.n)) return null;
  const fractions = values.filter((value) => value.d !== 1);
  const powers = operands.filter(([, , exponent]) => exponent).length;
  if (
    (!fractions.length && !powers) ||
    (multiplicative && values.some((value) => Math.abs(value.n) === value.d))
  )
    return null;
  const answer = evalTex(source);
  if (!answer) return null;
  let productSign = 1;
  const identity = operands
    .map(([, , exponent], i) => {
      const value = values[i];
      const evenPower = exponent && Number(exponent) % 2 === 0;
      const operator = i === 0 ? lead : operators[i - 1];
      const signed = rat(evenPower ? Math.abs(value.n) : value.n, value.d);
      const term = operator === "-" ? neg(signed) : signed;
      if (additive) return [ratKey(term), exponent ?? ""].join("^");
      productSign *= Math.sign(term.n);
      const magnitude = Math.abs(term.n);
      const factor =
        operator === "\\div" ? rat(term.d, magnitude) : rat(magnitude, term.d);
      return [ratKey(factor), exponent ?? ""].join("^");
    })
    .sort();
  const division = operators.includes("\\div");
  const subtraction = operators.includes("-");
  const printedValue = fracText(answer);
  return {
    method:
      "rational:" +
      (laws
        ? laws[1] + "-laws"
        : additive
          ? subtraction
            ? "subtract-and-add"
            : "add"
          : division
            ? "reciprocal-product"
            : "multiply"),
    topology: JSON.stringify([
      values.length,
      fractions.length,
      additive ? new Set(fractions.map((value) => value.d)).size : powers,
      multiplicative ? operators.filter((op) => op === "\\div").length : 0,
    ]),
    identity: JSON.stringify([additive ? "sum" : productSign, identity]),
    answer: printedValue.includes("/") ? printedValue : printedValue + "/1",
    readAnswer: scalarKey,
  };
}

function repeatingScalar(text: string) {
  const value = singleTwinAnswer(text);
  const match =
    value && /^(\d{1,3})\.(\d{0,3})\\overline\{(\d{1,4})\}$/.exec(value);
  if (!match) return null;
  const [, whole, prefix, cycle] = match;
  const shift = 10 ** prefix.length;
  const periods = 10 ** cycle.length - 1;
  return rat(
    (Number(whole) * shift + Number(prefix)) * periods + Number(cycle),
    shift * periods,
  );
}

function repeatingKey(text: string): string | null {
  const value = repeatingScalar(text);
  return value && ratKey(value);
}

function reducedFractionKey(text: string): string | null {
  const answer = singleTwinAnswer(text);
  const parts =
    answer && /^\\[dt]?frac\{([1-9]\d{0,8})\}\{([1-9]\d{0,8})\}$/.exec(answer);
  if (!parts) return null;
  const [numerator, denominator] = parts.slice(1).map(Number);
  const value = rat(numerator, denominator);
  return value.d === denominator && denominator > 1 ? ratKey(value) : null;
}

function recurringDenominator(denominator: number): boolean {
  while (denominator % 2 === 0) denominator /= 2;
  while (denominator % 5 === 0) denominator /= 5;
  return denominator !== 1;
}

export function rationalDecimalTwinTask(
  frame: string,
  parts: readonly string[],
): VerifiedTwinTask | null {
  if (parts.length === 1 && TO_FRACTION.test(frame)) {
    const value = repeatingScalar(parts[0]);
    if (!value || !recurringDenominator(value.d)) return null;
    const answer = ratKey(value);
    return {
      method: "rational-decimal:to-fraction",
      topology: "overline",
      identity: "to-fraction:" + answer,
      answer,
      readAnswer: reducedFractionKey,
    };
  }
  const digit = parts.length === 2 && DECIMAL_DIGIT.test(frame);
  if (!digit && !(parts.length === 1 && TO_REPEATING.test(frame))) return null;
  const source = compactTwinMath(parts[0]);
  if (!/^\\[dt]?frac\{[1-9]\d{0,3}\}\{[1-9]\d{0,3}\}$/.test(source))
    return null;
  const value = readTwinScalar(source)!;
  if (!recurringDenominator(value.d)) return null;
  const fraction = ratKey(value);
  if (!digit) {
    return {
      method: "rational-decimal:to-repeating",
      topology: "fraction",
      identity: "to-repeating:" + fraction,
      answer: fraction,
      readAnswer: repeatingKey,
    };
  }
  if (!/^[1-9]\d{0,2}$/.test(parts[1])) return null;
  const place = Number(parts[1]);
  let remainder = value.n % value.d;
  for (let i = 1; i < place; i += 1) remainder = (10 * remainder) % value.d;
  return {
    method: "rational-decimal:long-division-digit",
    topology: "fraction-and-place",
    identity: JSON.stringify([ratKey(rat(value.n % value.d, value.d)), place]),
    answer: ratKey(rat(Math.floor((10 * remainder) / value.d))),
    readAnswer: scalarKey,
  };
}
