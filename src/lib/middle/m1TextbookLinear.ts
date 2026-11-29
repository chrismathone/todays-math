import { intBetween, pick } from "../elementary/rng";
import type { Rng } from "../elementary/types";
import { attempt, defType, shuffle, type Body } from "./m1Shared";
import {
  addPoly,
  addQ,
  divQ,
  renderPoly,
  scalePoly,
  type Polynomial,
} from "./textbookAlgebra";
import { q, render, texQ, type Rational } from "./textbookArithmetic";
import type { TypeEntry } from "./types";

const signedInt = (rng: Rng, max = 8) =>
  pick(rng, [-1, 1]) * intBetween(rng, 1, max);
const bracket = (s: string) => `(${s})`;
const signedFactor = (s: string) => (s.startsWith("-") ? bracket(s) : s);
const affine = (rng: Rng): Polynomial => [q(signedInt(rng)), q(signedInt(rng))];
const fraction = (rng: Rng) =>
  attempt(60, () => {
    const value = q(signedInt(rng, 7), intBetween(rng, 2, 6));
    return value.d > 1 ? value : null;
  });
const coefficient = (rng: Rng) =>
  rng() < 0.3 ? fraction(rng) : q(signedInt(rng));
const tidySize = (values: Polynomial) =>
  values.every((v) => Math.abs(v.n) <= 180 && v.d <= 60);
const sumText = (parts: string[]) =>
  parts.map((s, i) => (i && !s.startsWith("-") ? `+${s}` : s)).join("");
function term(value: Rational, symbol: string) {
  if (!value.n || !symbol) return texQ(value);
  return (
    (Math.abs(value.n) === value.d ? (value.n < 0 ? "-" : "") : texQ(value)) +
    symbol
  );
}

type Line = { input: string; answer: string; work?: string };
function worksheet(rows: Line[], rule: string): Body {
  const line = (i: number, s: string) =>
    `${rows.length > 1 ? `(${i + 1}) ` : ""}$${s}$`;
  return {
    content:
      "다음 식을 간단히 하시오.\n" +
      rows.map((r, i) => line(i, r.input)).join("\n"),
    answer: rows.map((r, i) => line(i, r.answer)).join("\n"),
    solution:
      rule +
      "\n" +
      rows
        .map((r, i) => line(i, `${r.work ?? r.input}=${r.answer}`))
        .join("\n"),
    facts: { count: rows.length },
  };
}

// A scalar acts on a monomial or on both coefficients of an affine expression.
// Division has its own printed order; a second factor can precede a divisor.
type Action = "multiply" | "divide" | "chain";
function scalarLine(rng: Rng, binomial: boolean, action: Action): Line {
  return attempt(250, () => {
    const scalar =
      rng() < 0.5
        ? fraction(rng)
        : q(pick(rng, [-1, 1]) * intBetween(rng, 2, 9));
    const decimal = !binomial && rng() < 0.1;
    const x = decimal
      ? q(pick(rng, [-1, 1]) * pick(rng, [3, 7, 9, 13, 17]), 10)
      : coefficient(rng);
    const first = action === "chain" ? intBetween(rng, 2, 5) : 1;
    const multiple = action === "multiply" ? scalar : divQ(q(first), scalar);
    let p: Polynomial = [binomial ? coefficient(rng) : q(0), x];
    if (!decimal && rng() < 0.45) {
      // Sometimes build from an integral result, so the reciprocal or factor
      // cancels cleanly in an exercise without forcing all answers to be integral.
      const unit = [
        binomial ? q(signedInt(rng, 5)) : q(0),
        q(signedInt(rng, 5)),
      ];
      p = scalePoly(unit, rng() < 0.5 ? q(multiple.d) : divQ(q(1), multiple));
    }
    const body = decimal
      ? `${render({ kind: "value", value: x, notation: "decimal" })}x`
      : renderPoly(p);
    const block = binomial ? bracket(body) : body;
    const values = scalePoly(p, multiple);
    if (!tidySize(values)) return null;
    const factor = texQ(scalar);
    let input: string;
    if (action !== "multiply") {
      input = `${first === 1 ? "" : first}${block}\\div${signedFactor(factor)}`;
    } else if (binomial && rng() < 0.5) {
      input = `${factor}${block}`;
    } else if (rng() < 0.7) {
      input = `${block}\\times${signedFactor(factor)}`;
    } else {
      input = `${factor}\\times${signedFactor(block)}`;
    }
    return { input, answer: renderPoly(values) };
  });
}
function scalars(rng: Rng): Body {
  const count = pick(rng, [1, 1, 1, 2, 4, 6]);
  const shape = pick(rng, ["mono", "affine", "both"] as const);
  const operation = pick(rng, ["multiply", "divide", "mixed"] as const);
  const rows = Array.from({ length: count }, (_, i) => {
    const binomial = shape === "affine" || (shape === "both" && i >= count / 2);
    const mixedAction = (shape === "both" ? i % 2 === 0 : i < count / 2)
      ? "multiply"
      : "divide";
    let action: Action = operation === "mixed" ? mixedAction : operation;
    if (binomial && count === 1 && rng() < 0.15) action = "chain";
    return scalarLine(rng, binomial, action);
  });
  return worksheet(
    rows,
    "곱하는 수를 각 항에 곱한다. 나눗셈은 나누는 수의 역수를 곱하는 것으로 바꾼다.",
  );
}

type LikeShape = "mono" | "affine" | "quadratic" | "twoVariables";
function collected(rng: Rng, shape: LikeShape): Line {
  return attempt(120, () => {
    const symbols =
      shape === "mono"
        ? Array<string>(intBetween(rng, 2, 3)).fill("x")
        : shape === "affine"
          ? pick(rng, [
              ["x", "", "x", ""],
              ["", "x", "", "x"],
              ["x", "", "x"],
              ["", "x", ""],
            ])
          : shape === "quadratic"
            ? ["x^{2}", "x", "x^{2}", "x", ""]
            : ["x", "y", "x", "y"];
    const coefficients = symbols.map(() => coefficient(rng));
    const terms = symbols.map((symbol, i) => term(coefficients[i]!, symbol));
    const subtractGroup = shape === "twoVariables" && rng() < 0.33;
    const totals = new Map<string, Rational>();
    symbols.forEach((symbol, i) => {
      const v = coefficients[i]!;
      totals.set(
        symbol,
        addQ(
          totals.get(symbol) ?? q(0),
          subtractGroup && i >= 2 ? q(-v.n, v.d) : v,
        ),
      );
    });
    if (!tidySize([...totals.values()])) return null;
    const input = subtractGroup
      ? `${sumText(terms.slice(0, 2))}-${bracket(sumText(terms.slice(2)))}`
      : sumText(terms);
    const answer =
      sumText(
        ["x^{2}", "x", "y", ""].flatMap((symbol) => {
          const v = totals.get(symbol);
          return v?.n ? [term(v, symbol)] : [];
        }),
      ) || "0";
    return { input, answer };
  });
}
function collectTerms(rng: Rng): Body {
  const count = pick(rng, [1, 1, 1, 2, 3, 4]);
  const mode = pick(rng, [
    "mono",
    "affine",
    "quadratic",
    "twoVariables",
    "progression",
    "twoVariablesLast",
  ] as const);
  const changeAt =
    mode === "progression" && count > 1
      ? intBetween(rng, 1, count - 1)
      : Math.max(1, Math.floor(count / 2));
  const rows = Array.from({ length: count }, (_, i) => {
    const shape =
      mode === "twoVariablesLast" && i === count - 1
        ? "twoVariables"
        : mode === "progression" || mode === "twoVariablesLast"
          ? i < changeAt
            ? "mono"
            : "affine"
          : mode;
    return collected(rng, shape);
  });
  return worksheet(
    rows,
    "문자와 차수가 같은 항은 계수를 더하고, 상수항은 따로 계산한다.",
  );
}

type PairShape = "plain" | "weighted" | "quotients";
type Piece = { input: string; value: Polynomial };
function productPiece(p: Polynomial, factor: Rational): Piece {
  return {
    input: term(factor, bracket(renderPoly(p))),
    value: scalePoly(p, factor),
  };
}
function cancellingProducts(rng: Rng, sign: number): [Piece, Piece] {
  const a = fraction(rng),
    b = fraction(rng);
  const positiveB = q(Math.abs(b.n), b.d);
  // Both expanded coefficients have magnitude |a.n * b.n|. The other
  // coefficient is independent, so cancellation can leave x, a constant or 0.
  const index = pick(rng, [0, 1]),
    left = [...affine(rng)],
    right = [...affine(rng)];
  left[index] = q(positiveB.n * a.d);
  right[index] = q(-sign * a.n * positiveB.d);
  return [productPiece(left, a), productPiece(right, positiveB)];
}
function piece(
  rng: Rng,
  shape: PairShape,
  right: boolean,
  denominator: number,
): Piece {
  if (shape === "plain") {
    const p = [
      !right && rng() < 0.12 ? q(0) : coefficient(rng),
      coefficient(rng),
    ];
    return {
      input: p[0]!.n ? bracket(renderPoly(p)) : renderPoly(p),
      value: p,
    };
  }
  let p = affine(rng);
  if (shape === "quotients") {
    const multiplier = !right && rng() < 0.22 ? intBetween(rng, 2, 4) : 1;
    const numerator =
      multiplier === 1
        ? renderPoly(p)
        : `${multiplier}${bracket(renderPoly(p))}`;
    return {
      input: `\\dfrac{${numerator}}{${denominator}}`,
      value: scalePoly(p, q(multiplier, denominator)),
    };
  }
  let factor = rng() < 0.3 ? fraction(rng) : q(signedInt(rng, 5));
  if (right) factor = q(Math.abs(factor.n), factor.d);
  if (factor.d > 1 && rng() < 0.55) p = scalePoly(p, q(factor.d));
  return productPiece(p, factor);
}
function pair(rng: Rng, shape: PairShape): Line {
  return attempt(150, () => {
    const sign = pick(rng, [-1, 1]),
      op = sign < 0 ? "-" : "+";
    const den = intBetween(rng, 2, 6);
    const [a, b] =
      shape === "weighted" && rng() < 0.13
        ? cancellingProducts(rng, sign)
        : ([
            piece(rng, shape, false, den),
            piece(
              rng,
              shape,
              true,
              pick(
                rng,
                [2, 3, 4, 5, 6].filter((d) => d !== den),
              ),
            ),
          ] as const);
    const result = addPoly(a.value, scalePoly(b.value, q(sign)));
    if (!tidySize(result)) return null;
    const input = a.input + op + b.input;
    const work =
      shape === "plain"
        ? undefined
        : `${bracket(renderPoly(a.value))}${op}${bracket(renderPoly(b.value))}`;
    return { input, work, answer: renderPoly(result) };
  });
}
function polynomialPairs(rng: Rng): Body {
  const count = pick(rng, [1, 1, 2, 4, 6]);
  // A run may focus on one operation or progress from removing brackets to
  // distributing coefficients, then combining polynomial numerators.
  const stages = pick(rng, [
    ["plain"],
    ["weighted"],
    ["quotients"],
    ["plain", "weighted"],
    ["weighted", "quotients"],
    ["plain", "weighted", "quotients"],
    ["mono", "weighted"],
  ] as const);
  const sequence = Array.from(
    { length: count },
    (_, i) => stages[Math.floor((i * stages.length) / count)]!,
  );
  if (stages.length > 1 && count > 2) {
    // Vary how much practice each operation receives within the same sheet.
    sequence[intBetween(rng, 0, count - 1)] = pick(rng, stages);
    if (rng() < 0.3) sequence.reverse();
  }
  const rows = sequence.map((stage) => {
    return stage === "mono"
      ? count === 1
        ? pair(rng, "weighted")
        : collected(rng, "mono")
      : pair(rng, stage);
  });
  return worksheet(
    rows,
    "괄호 앞의 수와 부호를 각 항에 적용한다. 분수는 통분하여 동류항끼리 모은다.",
  );
}

function recoverSum(rng: Rng): Body {
  const operand = affine(rng),
    wrong = affine(rng);
  const original = addPoly(wrong, operand),
    correct = addPoly(original, operand);
  const a = renderPoly(operand),
    b = renderPoly(wrong);
  return {
    content: `어떤 식에 더할 식은 $${a}$이다. 실수로 이를 뺀 결과가 $${b}$일 때, 바르게 계산한 식을 구하시오.`,
    answer: `$${renderPoly(correct)}$`,
    solution: `뺀 식을 다시 더하면 처음 식은 $${bracket(b)}+${bracket(a)}=${renderPoly(original)}$이다.\n처음 식에 한 번 더 더하면 $${bracket(renderPoly(original))}+${bracket(a)}=${renderPoly(correct)}$이다.`,
    facts: {
      operandX: operand[1]!.n,
      operandConstant: operand[0]!.n,
      wrongX: wrong[1]!.n,
      wrongConstant: wrong[0]!.n,
    },
  };
}

function likePairs(rng: Rng): Body {
  const variable = pick(rng, ["x", "y"]),
    other = variable === "x" ? "y" : "x";
  const linear = (symbol: string) => term(coefficient(rng), symbol);
  const pairOf = (first: string, second: string, like: boolean) => ({
    first,
    second,
    like,
  });
  const choices = shuffle(rng, [
    attempt(60, () => {
      const first = linear(variable),
        second = linear(variable);
      return first === second ? null : pairOf(first, second, true);
    }),
    pairOf(texQ(q(signedInt(rng))), texQ(fraction(rng)), true),
    pairOf(
      linear(variable),
      `\\dfrac{${intBetween(rng, 2, 8)}}{${variable}}`,
      false,
    ),
    pairOf(linear(other), texQ(q(signedInt(rng))), false),
    pairOf(linear(other), linear(`${other}^{2}`), false),
  ]);
  const marks = ["①", "②", "③", "④", "⑤"];
  const answer = choices
    .flatMap((c, i) => (c.like ? [marks[i]!] : []))
    .join(", ");
  return {
    content:
      `두 항이 동류항인 쌍을 모두 고르시오. (정답 2개)\n` +
      choices
        .map((c, i) => `${marks[i]} $${c.first}$, $${c.second}$`)
        .join("\n"),
    answer,
    solution: `같은 문자에 같은 지수가 붙은 두 항은 동류항이고, 두 상수항도 동류항이다. 이 조건을 만족하는 쌍은 ${answer}이다.`,
    facts: { choices: choices.length },
  };
}

const families = [
  ["L01", "단항식과 일차식에 수를 곱하거나 나누기", "기본", scalars],
  ["L02", "문자와 차수에 따라 동류항 모으기", "기본", collectTerms],
  ["L03", "괄호와 분수를 포함한 두 식의 합과 차", "응용", polynomialPairs],
  ["L04", "잘못 뺀 일차식에서 바른 합 구하기", "응용", recoverSum],
  ["L05", "동류항인 두 항의 쌍 고르기", "기본", likePairs],
] as const;
export const M1_TEXTBOOK_LINEAR: TypeEntry[] = families.map(
  ([id, title, level, gen]) =>
    defType(
      "textbook-20261125",
      "교과서 문자와 식",
      id,
      title,
      "일차식의 뜻Ⅱ",
      level,
      gen,
    ),
);
