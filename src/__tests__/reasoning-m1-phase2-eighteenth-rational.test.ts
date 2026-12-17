import { renderToString } from "katex";
import { expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { sharedNonintegerDenominator as author } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EighteenthRational";
import { m1WrittenPhase2EighteenthRationalTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EighteenthRational/targets";

function solvePrinted(content: string) {
  const cards = [...content.matchAll(/(-?)\\frac\{(\d+)\}\{(\d+)\}/gu)].map(
    ([, minus, numerator, denominator]) => [
      Number(minus + numerator),
      Number(denominator),
    ],
  );
  expect(cards).toHaveLength(4);
  const limit = Number(/\$(\d+)\$ 이하인 자연수/u.exec(content)?.[1]);
  expect(limit).toBeGreaterThan(0);
  const matches: number[] = [];
  for (let k = 1; k <= limit; k++) {
    // Find the first positive denominator that gives an integer numerator.
    const denominators = cards.map(([n, d]) => {
      let trial = 1;
      while ((k * n * trial) % d !== 0) trial++;
      return trial;
    });
    const [a, b, c, d] = denominators;
    if (a === 1 && b === 1 && c > 1 && c === d) matches.push(k);
  }
  return matches;
}

it("verifies all printed J10201 cases and the native partial-credit rubric", () => {
  const family = createReasoningFamily(author);
  expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
  expect(family.directSelectionOnly).toBe(true);
  expect(family.unitSections).toEqual(["정수와 유리수"]);
  const targetIds = targets[author.id as keyof typeof targets];
  expect(targetIds).toEqual(["m1-02-01-c5", "m1-02-01-c8"]);
  expect(author.prerequisites).toEqual(["m1-01-03-c2", "m1-01-04-c3"]);
  const bank = getConceptBlankCoreGradeBank("중1");
  for (const id of targetIds) {
    expect(bank.concepts.find((concept) => concept.id === id)?.section).toBe(
      "중1::2. 정수와 유리수::정수와 유리수",
    );
  }
  for (const id of author.prerequisites ?? []) {
    expect(bank.concepts.find((concept) => concept.id === id)?.section).toMatch(
      /^중1::1\. 소인수분해::/u,
    );
  }

  const solutionCounts = [];
  for (const index of author.cases.keys()) {
    const item = family.generate(0, index);
    expect(family.generate(80, index)).toEqual(item);
    expect(item.figureSpec).toBeNull();
    expect(item.difficulty).toBe("심화중");
    const matches = solvePrinted(item.content);
    solutionCounts.push(matches.length);
    expect(item.answer).toBe(
      matches.length
        ? matches.map((k) => "$" + k + "$").join(", ")
        : "조건을 만족하는 자연수는 없다.",
    );
    const checked = family.verify(item);
    expect(checked, checked.errors.join("\n")).toMatchObject({
      valid: true,
      checks: ["independent-solution", "native-rubric"],
    });
    expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
    const solution = item.solution ?? "";
    expect(solution).not.toMatch(/(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u);
    const { rubric } = item;
    if (rubric?.revision !== 2) throw new Error("Expected native rubric");
    expect(rubric.totalPoints).toBe(7);
    expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
    for (const [i, criterion] of rubric.criteria.slice(0, 3).entries()) {
      expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
      expect(criterion.carryForward).toMatchObject({
        rule: "preserve-method-points",
        fromFactKeys: ["step-1", "step-2"].slice(0, i),
      });
    }
    for (const [, expression] of [item.content, item.answer, solution]
      .join("\n")
      .matchAll(/\$([^$\n]+)\$/gu)) {
      expect(() =>
        renderToString(expression, { strict: "error", throwOnError: true }),
      ).not.toThrow();
    }
  }
  expect(solutionCounts).toContain(0);
  expect(solutionCounts).toContain(1);
  expect(solutionCounts.some((count) => count > 1)).toBe(true);
});
