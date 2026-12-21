import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2EighthAlgebraFamilies as authors } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2EighthAlgebra";
import { m3WrittenPhase2EighthAlgebraTargets as targets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2EighthAlgebra/targets";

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

const solveFromPrint: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m3-medium-product-sum-of-squares"(item) {
    const [, , , sum, form] = math(item.content);
    const [total] = numbers(sum);
    const [p, q] = numbers(form);
    const values = (x: number, y: number) => [p * x + q * y, p * y - q * x];
    const energy = (x: number, y: number) =>
      values(x, y).reduce((s, v) => s + v * v, 0);
    const [, , multiplier] = math(item.answer);
    expect(energy(2, 3)).toBe(Number(multiplier) * 13);
    expect(energy(3, 2)).toBe(Number(multiplier) * 13);
    const hits = range(total).filter(
      (x) => x > 0 && x < total - x && values(x, total - x).includes(0),
    );
    expect(pairs(item.answer)).toEqual(hits.map((x) => [x, total - x]));
    if (hits.length)
      expect(math(item.answer)).toContain(
        `E=${energy(hits[0], total - hits[0])}`,
      );
    else expect(item.answer).toContain("순서쌍은 없다");
  },
  "reasoning-m3-medium-product-degree-overlap"(item) {
    const [n] = numbers(math(item.content)[1]);
    const [, , count] = [...item.content.matchAll(/\$(\d+)\$/g)].map(([, v]) =>
      Number(v),
    );
    // Compare each complete monomial product and use its exponent as a key.
    // For t > n the shifted blocks do not overlap, so no coefficient can be 3.
    const hits = range(n).flatMap((offset) => {
      const t = offset + 1;
      const exponents = range(n + 1).flatMap((power) =>
        [0, t, 2 * t].map((shift) => power + shift),
      );
      const distinct = [...new Set(exponents)];
      const triples = distinct.filter(
        (value) =>
          exponents.filter((exponent) => value === exponent).length === 3,
      );
      return triples.length === count
        ? [`t=${t}`, String(Math.max(...distinct))]
        : [];
    });
    expect(math(item.answer)).toEqual(hits.length ? hits : ["t"]);
  },
  "reasoning-m3-medium-factoring-common-linear-factors"(item) {
    const [, ...left] = numbers(math(item.content)[0]);
    const [, ...right] = numbers(math(item.content)[1]);
    const [a, b, c] = [left[0], left[2], left[3]];
    const [d, e, f] = [right[0], right[2], right[3]];
    // All common roots are among the integer roots of the even quadratic
    // difference, whose positive root is no larger than the constant difference.
    const limit = f - c;
    const roots = range(2 * limit + 1)
      .map((i) => i - limit)
      .filter(
        (x) =>
          x ** 3 + a * x ** 2 - b * x - c === 0 &&
          x ** 3 + d * x ** 2 - e * x - f === 0,
      )
      .reverse();
    expect(math(item.answer)).toEqual(
      roots.map((x) => (x < 0 ? `x+${-x}` : `x-${x}`)),
    );
  },
  "reasoning-m3-medium-factoring-split-square-difference"(item) {
    const [, a, c, , b, d] = numbers(math(item.content)[0]);
    const factors = Array.from(
      math(item.answer)[0].matchAll(/\((x[^()]*)\)/g),
      ([, factor]) => factor,
    );
    const parseFactor = (factor: string) => {
      const parts = numbers(factor);
      if (parts.length === 1) return [parts[0], 1];
      const [, linear, constant] = parts;
      const discriminant = linear ** 2 - 4 * constant;
      expect(Number.isInteger(Math.sqrt(discriminant))).toBe(false);
      return [constant, linear, 1];
    };
    // Expand the printed answer's factors and compare every coefficient to
    // the original difference of squares. Check any leftover factor separately.
    const expanded = factors.map(parseFactor).reduce(
      (acc, next) => {
        const product = Array<number>(acc.length + next.length - 1).fill(0);
        acc.forEach((u, i) =>
          next.forEach((v, j) => {
            product[i + j] += u * v;
          }),
        );
        return product;
      },
      [1],
    );
    expect(expanded).toEqual([
      c * c - d * d,
      2 * (a * c - b * d),
      a * a + 2 * c - b * b,
      2 * a,
      1,
    ]);
  },
  "reasoning-m3-medium-factor-use-grouped-value-gcd"(item) {
    const [p, q, x] = math(item.content);
    const n = numbers(x)[0];
    const evaluate = (polynomial: string) => {
      const [, quadratic, , linear, constant] = numbers(polynomial);
      return n ** 3 + quadratic * n ** 2 + linear * n + constant;
    };
    const first = evaluate(p);
    const second = evaluate(q);
    if (item.parameters.minimalMultiplier) {
      const smallest = range(second)
        .map((i) => i + 1)
        .find((k) => (first * k) % second === 0);
      expect(Number(math(item.answer).at(-1))).toBe(smallest);
      return;
    }
    const divisors = range(Math.floor(Math.sqrt(first)))
      .map((i) => i + 1)
      .filter((i) => first % i === 0)
      .flatMap((i) => [i, first / i]);
    expect(Number(math(item.answer)[0])).toBe(
      Math.max(...divisors.filter((i) => second % i === 0)),
    );
  },
  "reasoning-m3-medium-factor-use-telescoping-square-product"(item) {
    const printed = math(item.content);
    const [start] = numbers(printed[0]);
    const [p, q] = numbers(
      printed.find((form) => form.startsWith(String.raw`\frac`))!,
    );
    const product = (end: number) =>
      range(end - start + 1)
        .map((i) => BigInt(i + start))
        .reduce(
          ([numerator, denominator], k) => [
            numerator * (k * k - BigInt(1)),
            denominator * k * k,
          ],
          [BigInt(1), BigInt(1)],
        );
    if (item.parameters.compareLowerBound) {
      expect(item.answer).toBe("기준보다 작은 값을 만드는 자연수는 없다.");
      // Each factor splits into forward and backward ratios. The backward
      // product always exceeds (start - 1)/start when combined with the forward product.
      expect(p * start).toBeLessThanOrEqual(q * (start - 1));
      for (const finish of [start, start + 1, 200]) {
        const [num, den] = product(finish);
        expect(num * BigInt(start * finish)).toBe(
          den * BigInt((start - 1) * (finish + 1)),
        );
      }
      return;
    }
    const [answer] = numbers(math(item.answer).at(-1)!);
    expect(answer).toBeGreaterThan(start);
    const [num, den] = product(answer);
    const [prevNum, prevDen] = product(answer - 1);
    expect(num * BigInt(q)).toBeLessThanOrEqual(den * BigInt(p));
    expect(prevNum * BigInt(q)).toBeGreaterThan(prevDen * BigInt(p));
  },
};

describe("중3 다항식·인수분해 심화중 서술형", () => {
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
      const size =
        (
          {
            "reasoning-m3-medium-factor-use-grouped-value-gcd": 10,
            "reasoning-m3-medium-factor-use-telescoping-square-product": 12,
          } as Record<string, number>
        )[family.id] ?? 8;
      expect(new Set(author.cases.map((item) => item.branch)).size).toBe(
        size > 8 ? 3 : 2,
      );
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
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
