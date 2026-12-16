import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2SeventeenthPrimesFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SeventeenthPrimes";
import { m1WrittenPhase2SeventeenthPrimesTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SeventeenthPrimes/targets";

const expressions = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/gu)].map(([, value]) => value);

function solvePowerReading(content: string) {
  const [minimumBase, first, middle, last] = expressions(content).map(Number);
  expect(minimumBase).toBe(2);
  const matches = [];
  // Every possible translation is positive and less than the first reading.
  for (let offset = 1; offset < first; offset++) {
    const start = first - offset;
    const end = last - offset;
    for (let base = minimumBase; base <= start; base++) {
      if (start * base ** 3 !== end) continue;
      let exponent = 1;
      while (base ** exponent < start) exponent++;
      if (base ** exponent !== start) continue;
      const readings = [start * base, start * base ** 2];
      for (const [index, value] of readings.entries()) {
        if (value + offset === middle)
          matches.push([base, exponent, offset, index === 0 ? "셋째" : "둘째"]);
      }
    }
  }
  return matches;
}

describe("중1 소수와 소인수분해 심화중 서술형 17차", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((concept) => [
      concept.id,
      concept.section.split("::").at(-1),
    ]),
  );
  for (const author of authors) {
    it(`checks every printed case, concept and native criterion for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(family.directSelectionOnly).toBe(true);
      expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
      expect(targets[author.id]).toEqual(["m1-01-01-c6"]);
      expect(author.prerequisites).toEqual(["m1-01-01-c5"]);
      for (const id of [...targets[author.id], ...author.prerequisites!])
        expect(concepts.get(id)).toBe("소수와 거듭제곱");

      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(712, index)).toEqual(item);
        const printed = [
          ...expressions(item.answer).map(Number),
          item.answer.match(/지워진 기록은 (둘째|셋째)$/u)?.[1],
        ];
        expect(solvePowerReading(item.content)).toEqual([printed]);
        expect(item.figureSpec).toBeNull();
        expect(item.difficulty).toBe("심화중");
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        const solution = item.solution ?? "";
        expect(solution).not.toMatch(/(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u);
        const { rubric } = item;
        if (rubric?.revision !== 2) throw new Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        expect(
          rubric.criteria.map(({ role, points }) => [role, points]),
        ).toEqual([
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
        for (const expression of expressions(
          [item.content, item.answer, solution].join("\n"),
        )) {
          expect(() =>
            renderToString(expression, { strict: "error", throwOnError: true }),
          ).not.toThrow();
        }
      }
    });
  }
});
