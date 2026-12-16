import { intBetween } from "@/lib/elementary/rng";
import { shuffle } from "@/lib/middle/m1Shared";
import { nativeNumericChoice } from "./shared";

const tex = String.raw;
const section = "일차식의 뜻Ⅰ";
const indexes = [1, 2, 3, 4, 5] as const;

function polynomial(terms: readonly { coefficient: number; part: string }[]) {
  return terms
    .map(({ coefficient, part }, i) => {
      const sign = coefficient < 0 ? "-" : i === 0 ? "" : "+";
      const magnitude = Math.abs(coefficient);
      return `${sign}${magnitude === 1 && part ? "" : magnitude}${part}`;
    })
    .join("");
}

export const M1_LINEAR_MEANING_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "one-term-deletion-keeps-linear-and-constant",
    title: "항 하나를 지워 계수보다 큰 상수항을 남기는 일차식 찾기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "항 하나를 지워 일차식을 만들려면 이차 이상의 항이 하나뿐이고 일차항이 남아야 한다. 상수항을 보존하면서 계수 비교까지 만족하는지 살핀다.",
    make(rng) {
      const formerDegree = intBetween(rng, 2, 4);
      const first = -intBetween(rng, 2, 9);
      const constant = first + intBetween(rng, 1, Math.abs(first) - 1);
      const high = (degree: number) => ({
        coefficient: intBetween(rng, 1, 8),
        part: `x^{${degree}}`,
      });
      const linear = (coefficient: number) => ({ coefficient, part: "x" });
      const fixed = (coefficient: number) => ({ coefficient, part: "" });
      const rows = shuffle(rng, [
        {
          terms: [high(formerDegree), linear(first), fixed(constant)],
          reason: "valid",
        },
        { terms: [high(formerDegree), fixed(constant)], reason: "no-linear" },
        {
          terms: [
            high(formerDegree + 1),
            high(formerDegree),
            linear(first),
            fixed(constant),
          ],
          reason: "two-high",
        },
        { terms: [high(formerDegree), linear(first)], reason: "no-constant" },
        {
          terms: [high(formerDegree), linear(-constant), fixed(first)],
          reason: "order",
        },
      ]).map((row, i) => ({
        ...row,
        label: indexes[i],
        text: polynomial(row.terms),
      }));
      const correct = rows.find(({ reason }) => reason === "valid")!;
      const [a, b, c, d] = indexes.filter((label) => label !== correct.label);
      const lines = rows
        .map(({ label, text }) => `번호 ${label}의 식은 $${text}$이다.`)
        .join("\n");
      const explanation = rows
        .map(({ label, terms, reason }) => {
          if (reason === "no-linear")
            return `식 $${label}$에는 일차항이 없어 지운 뒤에도 일차식이 될 수 없다.`;
          if (reason === "two-high")
            return `식 $${label}$에는 차수가 $2$ 이상인 항이 두 개 있어서 하나를 지워도 차수가 $2$ 이상이다.`;
          if (reason === "no-constant")
            return `식 $${label}$에는 남길 상수항이 없다.`;
          const remaining = polynomial(terms.slice(1));
          const coefficient = terms[1].coefficient;
          const constant = terms[2].coefficient;
          return `식 $${label}$에서 차수가 $2$ 이상인 항을 지우면 $${remaining}$이 남는다. 상수항은 $${constant}$, $x$의 계수는 $${coefficient}$이므로 상수항이 계수보다 ${reason === "valid" ? "크다" : "작다"}.`;
        })
        .join("\n");
      return {
        parameters: { rows: rows.map(({ text }) => text) },
        stem: tex`아래 다섯 식 중 하나에서 항을 정확히 하나 지운다. 남은 식은 $x$에 대한 일차식이어야 하고, 상수항이 남아 있어야 한다. 또 남은 식의 상수항이 $x$의 계수보다 커야 한다. 이 조건을 만족시킬 수 있는 처음 식의 번호는?

${lines}`,
        answer: correct.label,
        distractors: [a, b, c, d],
        solution: tex`일차식이 되려면 차수가 $2$ 이상인 항은 모두 없어지고 $x$의 계수가 $0$이 아닌 일차항은 남아 있어야 한다. 이 문제에서는 상수항도 남겨야 하므로 지울 수 있는 항은 차수가 $2$ 이상인 항 하나뿐이다.

${explanation}

따라서 조건을 만족시킬 수 있는 식은 $${correct.label}$이다.`,
      };
    },
    solve(stem) {
      const rows = [...stem.matchAll(/번호 (\d+)의 식은 \$([^$]+)\$이다/g)];
      if (rows.length !== 5) return NaN;
      const valid = rows.filter(([, , expression]) => {
        const terms = [
          ...expression.matchAll(/([+-]?)(\d*)(x(?:\^\{(\d+)\})?)?/g),
        ]
          .filter(([whole]) => whole)
          .map(([, sign, coefficient, x, exponent]) => ({
            coefficient: (sign === "-" ? -1 : 1) * Number(coefficient || 1),
            degree: x ? Number(exponent || 1) : 0,
          }));
        return terms.some((_, deletion) => {
          const rest = terms.filter((_, i) => i !== deletion);
          const linear = rest.find(({ degree }) => degree === 1);
          const constant = rest.find(({ degree }) => degree === 0);
          return (
            rest.every(({ degree }) => degree <= 1) &&
            linear !== undefined &&
            constant !== undefined &&
            constant.coefficient > linear.coefficient
          );
        });
      });
      return valid.length === 1 ? Number(valid[0][1]) : NaN;
    },
  }),
  nativeNumericChoice({
    key: "fix-one-letter-and-read-remaining-linear-coefficient",
    title: "한 문자에 수를 넣고 남은 문자의 차수와 계수 판단",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "한 문자를 수로 고정하면 같은 항도 남겨 둔 문자에 따라 차수가 달라진다. 이차항이 없어지는 두 경우를 먼저 가리고, 남은 일차항의 계수 부호를 비교한다.",
    make(rng) {
      const negativeX = Boolean(intBetween(rng, 0, 1));
      const a = intBetween(rng, 2, 8);
      const b = intBetween(rng, 2, 9);
      const c = intBetween(rng, 2, 10) * (negativeX ? -1 : 1);
      const d = intBetween(rng, 2, 10) * (negativeX ? 1 : -1);
      const e = intBetween(rng, 2, 9);
      const expression = polynomial([
        { coefficient: a, part: "x^2y" },
        { coefficient: -b, part: "xy^2" },
        { coefficient: c, part: "x" },
        { coefficient: d, part: "y" },
        { coefficient: e, part: "" },
      ]);
      const cases = shuffle(rng, [
        { variable: "x", value: 0 },
        { variable: "y", value: 0 },
        { variable: "x", value: -intBetween(rng, 1, 5) },
        { variable: "y", value: intBetween(rng, 1, 5) },
        { variable: "y", value: -intBetween(rng, 3, 5) },
      ]).map((row, i) => ({ ...row, label: indexes[i] }));
      const matchingLetter = negativeX ? "y" : "x";
      const correct = cases.find(
        ({ variable, value }) => variable === matchingLetter && value === 0,
      )!;
      const [w1, w2, w3, w4] = indexes.filter(
        (label) => label !== correct.label,
      );
      const lines = cases
        .map(
          ({ variable, value, label }) =>
            `기록 ${label}에는 $${variable}=${value}$가 적혀 있다.`,
        )
        .join("\n");
      const remainingX = polynomial([
        { coefficient: c, part: "x" },
        { coefficient: e, part: "" },
      ]);
      const remainingY = polynomial([
        { coefficient: d, part: "y" },
        { coefficient: e, part: "" },
      ]);
      return {
        parameters: {
          a,
          b,
          c,
          d,
          e,
          cases: cases.map(({ variable, value }) => [variable, value]),
        },
        stem: tex`식 $${expression}$이 있다. 아래 각 기록에 적힌 대로 한 문자에 수를 대입하고 다른 한 문자는 그대로 둔다. 남은 문자에 대한 일차식이 되고 그 문자의 계수가 음수인 기록의 번호는?

${lines}`,
        answer: correct.label,
        distractors: [w1, w2, w3, w4],
        solution: tex`$x$에 $0$이 아닌 수를 넣으면 $-${b}xy^2$에서 $y^2$의 계수가 $0$이 아니다. 다른 항에는 $y^2$가 없으므로 남는 식의 차수는 $2$이다. $y$에 $0$이 아닌 수를 넣으면 $${a}x^2y$에서 $x^2$의 계수가 $0$이 아니고 다른 항에는 $x^2$가 없어 역시 차수는 $2$이다.

$x=0$을 넣으면 $x$가 들어 있는 항이 모두 없어져 $${remainingY}$가 남는다. 이때 $y$의 계수는 $${d}$이다. $y=0$을 넣으면 $y$가 들어 있는 항이 모두 없어져 $${remainingX}$가 남는다. 이때 $x$의 계수는 $${c}$이다.

두 경우 모두 일차식이지만 남은 문자의 계수가 음수인 것은 $${matchingLetter}=0$을 넣은 경우이다. 따라서 기록 $${correct.label}$이 조건에 맞는다.`,
      };
    },
    solve(stem) {
      const coefficients =
        /식 \$(\d+)x\^2y-(\d+)xy\^2([+-]\d+)x([+-]\d+)y\+(\d+)\$/.exec(stem);
      const cases = [
        ...stem.matchAll(/기록 (\d+)에는 \$([xy])=(-?\d+)\$가 적혀 있다/g),
      ];
      if (!coefficients || cases.length !== 5) return NaN;
      const [, a, b, c, d, e] = coefficients.map(Number);
      const evaluate = (x: number, y: number) =>
        a * x * x * y - b * x * y * y + c * x + d * y + e;
      const valid = cases.filter(([, , variable, printed]) => {
        const fixed = Number(printed);
        const at = (remaining: number) =>
          variable === "x"
            ? evaluate(fixed, remaining)
            : evaluate(remaining, fixed);
        // After substitution the degree is at most two. Equal differences
        // over successive unit steps eliminate the quadratic term.
        const firstDifference = at(1) - at(0);
        return firstDifference < 0 && at(2) - at(1) === firstDifference;
      });
      return valid.length === 1 ? Number(valid[0][1]) : NaN;
    },
  }),
];
