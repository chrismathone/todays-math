import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2NinthAlgebraFamilies as authors } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthAlgebra";
import { m3WrittenPhase2NinthAlgebraTargets as targets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthAlgebra/targets";

const math = (text: string) =>
  Array.from(text.matchAll(/\$([^$\n]+)\$/g), ([, expression]) => expression);
const numbers = (expression: string) =>
  (expression.match(/\d+/g) ?? []).map(Number);
const range = (length: number) => Array.from({ length }, (_, i) => i);
const pairs = (text: string) =>
  Array.from(text.matchAll(/\$\((\d+),(\d+)\)\$/g), ([, a, b]) => [
    Number(a),
    Number(b),
  ]);

function integers(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

function multiply(coefficients: number[], factors: number[]) {
  const product = Array<number>(coefficients.length + factors.length - 1).fill(
    0,
  );
  coefficients.forEach((coefficient, i) =>
    factors.forEach((factor, j) => {
      product[i + j] += coefficient * factor;
    }),
  );
  return product;
}

function signed(expression: string) {
  return (expression.match(/[+-]?\d+/g) ?? []).map(Number);
}

const solveFromPrint: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m3-high-product-triple-coefficients"(item) {
    const [, , , printedSum, , printedLinear, printedCap] = math(item.content);
    const sum = Number(printedSum);
    const hits = [];
    for (const a of integers(1, sum)) {
      for (const b of integers(1, sum)) {
        for (const c of integers(1, sum)) {
          if (!(a < b && b < c)) continue;
          const [constant, linear, quadratic] = [a, b, c].reduce<number[]>(
            (acc, v) => multiply(acc, [v, 1]),
            [1],
          );
          if (
            quadratic === sum &&
            linear === Number(printedLinear) &&
            constant <= Number(printedCap)
          ) {
            hits.push(`(${a},${b},${c})`);
          }
        }
      }
    }
    expect(math(item.answer).slice(1)).toEqual(hits);
    expect(hits.length).toBeGreaterThan(0);
  },
  "reasoning-m3-high-product-alternating-coefficients"(item) {
    const [lower, upper, a, second, fourth, sum] = math(item.content)
      .filter((expression) => /^\d+$/.test(expression))
      .map(Number);
    const hits = integers(lower, upper).flatMap((c) => {
      const b = c + a - second;
      const d = c - fourth;
      if (b < lower || b > upper || d < lower || d > upper) return [];
      const coefficients = multiply([1, -1, 1], [a, b, c, d]);
      return coefficients.reduce((x, y) => x + y, 0) === sum
        ? [`Q(x)=${d === 1 ? "" : d}x^3+${c}x^2+${b}x+${a}`]
        : [];
    });
    expect(math(item.answer)).toEqual(hits);
    if (!hits.length) expect(item.answer).toContain("다항식은 없다");
  },
  "reasoning-m3-high-factoring-repeated-quartic"(item) {
    const [, cubic, , quadratic, , constant] = numbers(math(item.content)[0]);
    const sequence = integers(-constant, constant);
    const hits = [];
    // Neither constant can be 0 and |a²b²| bounds each of |a|, |b|.
    for (const a of sequence) {
      const b = cubic / 2 - a;
      if (!Number.isInteger(b) || a >= b) continue;
      const [d, m, z, w] = [a, b, a, b].reduce<number[]>(
        (acc, v) => multiply(acc, [v, 1]),
        [1],
      );
      if (d === constant && z === quadratic && w === cubic) {
        hits.push([m, a, b]);
      }
    }
    if (!hits.length) {
      expect(item.answer).toContain("정수 $m$은 없다");
    } else {
      expect(hits).toHaveLength(1);
      const [m, a, b] = hits[0];
      const [value, form] = math(item.answer);
      expect(value).toBe(`m=${m}`);
      const constants = [...form.matchAll(/\(x([+-]\d+)\)\^2/g)].map(([, v]) =>
        Number(v),
      );
      expect(constants).toEqual([a, b]);
    }
  },
  "reasoning-m3-high-factoring-affine-factors"(item) {
    const [, mixed, yy, , x, y, c] = numbers(math(item.content)[2]);
    const hits = [];
    // Positive product and sum force positive coefficients and constants.
    for (const r of integers(1, yy)) {
      const s = yy / r;
      if (!Number.isInteger(s) || r > s) continue;
      for (const a of integers(1, c)) {
        const b = c / a;
        if (!Number.isInteger(b)) continue;
        // The known pure terms, plus (1,1), (1,0) and (0,1),
        // determine the mixed term and both linear terms.
        if (
          (1 + r + a) * (1 + s + b) === 1 + mixed + yy + x + y + c &&
          (1 + a) * (1 + b) === 1 + x + c &&
          (r + a) * (s + b) === yy + y + c
        ) {
          hits.push(`(x+${r === 1 ? "" : r}y+${a})(x+${s}y+${b})`);
        }
      }
    }
    expect(math(item.answer)).toEqual(hits);
    if (!hits.length) expect(item.answer).toContain("인수분해할 수 없다");
  },
  "reasoning-m3-high-factor-use-cubic-collisions"(item) {
    const [, k] = numbers(math(item.content)[1]);
    const seen = new Map<number, number[]>();
    // n³-kn = n(n²-k) is strictly increasing where n² >= k,
    // and those values cannot coincide with negative values.
    for (const n of integers(1, k)) {
      const value = n ** 3 - k * n;
      const group = seen.get(value) ?? [];
      group.push(n);
      seen.set(value, group);
    }
    const hits = [...seen.entries()]
      .flatMap(([value, group]) =>
        group.flatMap((a, i) =>
          group.slice(i + 1).map((b) => ({ a, b, value })),
        ),
      )
      .sort((a, b) => a.a - b.a || a.b - b.b);
    expect(pairs(item.answer)).toEqual(hits.map(({ a, b }) => [a, b]));
    expect(
      math(item.answer)
        .filter((v) => /^-?\d+$/.test(v))
        .map(Number),
    ).toEqual(hits.map(({ value }) => value));
    if (!hits.length) expect(item.answer).toContain("순서쌍은 없다");
  },
  "reasoning-m3-high-factor-use-integer-quotients"(item) {
    const [[, pSquare, p, q], [, rSquare, r, secondQ]] = math(item.content)
      .slice(0, 2)
      .map(signed);
    expect(secondQ).toBe(q);
    // Use |p+q| for a separate bound on the reduced first fraction:
    // if |n-q| is larger the residual is a nonzero proper fraction.
    const center = -q;
    const bound = -p - q;
    const hits = integers(center - bound, center + bound).filter((n) => {
      const denominators = [(n + p) * (n + q), (n + r) * (n + q)].map(BigInt);
      const numerators = [n * n + pSquare, n * n + rSquare].map(BigInt);
      return denominators.every(
        (v, i) => v !== BigInt(0) && numerators[i] % v === BigInt(0),
      );
    });
    expect(math(item.answer).slice(1).map(Number)).toEqual(hits);
  },
};

describe("중3 다항식·인수분해 심화상 서술형", () => {
  const concepts = new Map(
    (["초5", "중1", "중2", "중3"] as const).flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (c) => [c.id, c.section] as const,
      ),
    ),
  );
  for (const author of authors) {
    it(`verifies all printed cases for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(new Set(author.cases.map((item) => item.branch)).size).toBe(2);
      expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
      expect(family.directSelectionOnly).toBe(true);
      for (const id of targets[family.id])
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets[family.id]).not.toContain(id);
      }
      for (const index of range(author.cases.length)) {
        const item = family.generate(0, index);
        expect(family.generate(author.cases.length, index)).toEqual(item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({
            ...item,
            content: `${item.content} 다음 조건도 확인하시오.`,
          }).valid,
        ).toBe(false);
        expect(item.figureSpec).toBeNull();
        expect(item.difficulty).toBe("심화상");
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        solveFromPrint[family.id](item);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        for (const [index, criterion] of rubric.criteria.entries()) {
          if (criterion.role === "method") {
            expect(item.solution).toContain(criterion.expected);
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward.fromFactKeys).toHaveLength(index);
          } else {
            expect(criterion.role).toBe("answer");
            expect(criterion.expected).toBe(item.answer);
          }
        }
        const altered = structuredClone(rubric);
        altered.criteria[0].scoring.partial[0].condition = "답만 적었다.";
        expect(family.verify({ ...item, rubric: altered }).valid).toBe(false);
        const texts = [
          item.content,
          item.solution!,
          item.answer,
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
        ];
        for (const expression of texts.flatMap(math)) {
          expect(() =>
            renderToString(expression, { strict: "error", throwOnError: true }),
          ).not.toThrow();
        }
      }
    });
  }
});
