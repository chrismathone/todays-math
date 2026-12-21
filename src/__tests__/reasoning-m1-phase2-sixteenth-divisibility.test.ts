import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2SixteenthDivisibilityFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SixteenthDivisibility";
import { m1WrittenPhase2SixteenthDivisibilityTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SixteenthDivisibility/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/gu)].map(([, value]) => value);
const integers = (text: string) =>
  math(text)
    .filter((value) => /^\d+$/u.test(value))
    .map(Number);

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

const solve: Record<string, (content: string) => number[]> = {
  "reasoning-m1-phase2-product-gcd-records": (content) => {
    const a = Number(
      math(content)
        .find((value) => value.startsWith("a="))
        ?.slice(2),
    );
    const [gcdB, gcdC] = integers(content);
    const seen = new Set<number>();
    for (let b = 1; b <= a; b++) {
      if (gcd(a, b) !== gcdB) continue;
      for (let c = 1; c <= a; c++) {
        if (gcd(a, c) === gcdC) {
          const combined = content.includes("함께 신호")
            ? (b * c) / gcd(b, c)
            : b * c;
          seen.add(gcd(a, combined));
        }
      }
    }
    expect(seen.size).toBe(1);
    return [...seen];
  },
  "reasoning-m1-phase2-exact-gcd-additions": (content) => {
    const [a, b, minimum, limit, target] = integers(content);
    const amounts = [];
    for (let amount = minimum; amount <= limit; amount++) {
      const updatedA = content.includes("똑같은 개수") ? a + amount : a;
      if (gcd(updatedA, b + amount) === target) amounts.push(amount);
    }
    return amounts;
  },
  "reasoning-m1-phase2-complementary-batch-splits": (content) => {
    const [total, firstLeft, secondLeft, firstRight, secondRight] =
      integers(content);
    const amounts = [];
    for (let left = firstLeft; left < total; left += firstLeft) {
      if (left % secondLeft !== 0) continue;
      const right = total - left;
      if (right % firstRight === 0 && right % secondRight === 0)
        amounts.push(left, right);
    }
    return amounts;
  },
  "reasoning-m1-phase2-cyclic-mark-alignment": (content) => {
    const [top, bottom] = integers(content);
    const upperPeriod = 2 * top;
    const lowerPeriod = 3 * bottom;
    const commonPeriod =
      (upperPeriod * lowerPeriod) / gcd(upperPeriod, lowerPeriod);
    const stars = new Set<number>();
    for (let mark = 2 * bottom; mark <= 2 * commonPeriod; mark += lowerPeriod)
      stars.add(mark);
    const matches = [];
    for (let mark = top; mark <= 2 * commonPeriod; mark += upperPeriod) {
      if (stars.has(mark)) matches.push(mark);
    }
    return matches.slice(0, 2);
  },
};

describe("중1 소인수분해 심화중 서술형", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((c) => [c.id, c.section]),
  );
  for (const author of authors) {
    it(`checks every printed case and its rubric for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(family.directSelectionOnly).toBe(true);
      const size =
        (
          {
            "reasoning-m1-phase2-product-gcd-records": 14,
            "reasoning-m1-phase2-exact-gcd-additions": 12,
          } as Record<string, number>
        )[author.id] ?? 8;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      for (const id of targets[author.id])
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(concepts.get(id)?.split("::").at(-1)).not.toBe(author.section);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(89 * size, index)).toEqual(item);
        expect(item.difficulty).toBe("심화중");
        expect(item.figureSpec).toBeNull();
        const independent = solve[author.id](item.content);
        expect(
          math(item.answer)
            .flatMap((expression) => expression.match(/\d+/gu) ?? [])
            .map(Number),
        ).toEqual(independent);
        if (!independent.length)
          expect(item.answer).toMatch(/^(?:가능한 배분이|그런 위치가) 없다$/u);
        const verified = family.verify(item);
        expect(verified, verified.errors.join("\n")).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw new Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        expect(rubric.criteria.map((c) => [c.role, c.points])).toEqual([
          ["method", 2],
          ["method", 2],
          ["method", 2],
          ["answer", 1],
        ]);
        for (const [i, criterion] of rubric.criteria.slice(0, 3).entries()) {
          expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: ["step-1", "step-2"].slice(0, i),
          });
        }
        for (const expression of math(
          [item.content, item.answer, item.solution].join("\n"),
        ))
          expect(() =>
            renderToString(expression, { throwOnError: true, strict: "error" }),
          ).not.toThrow();
      }
    });
  }
});
