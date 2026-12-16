import { renderToString } from "katex";
import { expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { preserveWindowCountsBySignFlips as author } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwentiethOrder";
import { m1WrittenPhase2TwentiethOrderTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TwentiethOrder/targets";

function choicesFromPrintedGivens(content: string) {
  const cards = [
    ...content.split("한 장에 하나씩")[0].matchAll(/\$(-?\d+)\$/gu),
  ].map(([, n]) => Number(n));
  const windows = [
    ...content.matchAll(/\$(-?\d+)\$ 이상 \$(-?\d+)\$ 이하/gu),
  ].map(([, lo, hi]) => [Number(lo), Number(hi)]);
  const required = Number(
    /\$(-?\d+)\$(?:이|가) 적힌 카드를 반드시/u.exec(content)?.[1],
  );
  expect(cards).toHaveLength(6);
  expect(windows).toHaveLength(2);
  expect(cards).toContain(required);

  // For each final sign assignment, compare the two windows to their initial
  // counts. Compute the moved cards by comparing full assignments afterward.
  function assignments(i: number): number[][] {
    if (i === cards.length) return [[]];
    return assignments(i + 1).flatMap((others) =>
      [-Math.abs(cards[i]), Math.abs(cards[i])].map((n) => [n, ...others]),
    );
  }
  const negativeCount = cards.filter((n) => n < 0).length;
  const feasible = assignments(0).filter((final) => {
    if (final[cards.indexOf(required)] !== -required) return false;
    if (final.filter((n) => n < 0).length !== negativeCount) return false;
    return windows.every(([lo, hi]) => {
      const includes = (n: number) => n >= lo && n <= hi;
      return cards.filter(includes).length === final.filter(includes).length;
    });
  });
  const changes = feasible.map((final) =>
    cards.filter((n, i) => n !== final[i]),
  );
  const minimum = Math.min(...changes.map((group) => group.length));
  const sets = changes
    .filter((group) => group.length === minimum)
    .map((group) => group.sort((a, b) => a - b).join(","));
  return { minimum, sets };
}

it("verifies each J10202 pair of windows directly from its printed cards", () => {
  const family = createReasoningFamily(author);
  expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
  expect(family.directSelectionOnly).toBe(true);
  expect(family.unitSections).toEqual(["수의 대소관계"]);
  const bank = getConceptBlankCoreGradeBank("중1");
  const concept = (id: string) => bank.concepts.find((item) => item.id === id);
  const targetIds = targets[author.id as keyof typeof targets];
  expect(targetIds.map((id) => concept(id)?.term)).toEqual([
    "수직선과 수의 크기",
    "절댓값이 같은 두 수",
    "부등호 $\\ge$, $\\le$",
  ]);
  expect(targetIds.map((id) => concept(id)?.section)).toEqual(
    Array(3).fill("중1::2. 정수와 유리수::수의 대소관계"),
  );
  expect(author.prerequisites?.map((id) => concept(id)?.term)).toEqual([
    "수직선",
  ]);
  expect(author.prerequisites?.map((id) => concept(id)?.section)).toEqual([
    "중1::2. 정수와 유리수::정수와 유리수",
  ]);

  const counts = new Set<number>();
  for (const index of author.cases.keys()) {
    const item = family.generate(0, index);
    expect(family.generate(80, index)).toEqual(item);
    expect(item.difficulty).toBe("심화중");
    expect(item.figureSpec).toBeNull();
    const { minimum, sets } = choicesFromPrintedGivens(item.content);
    expect(minimum).toBe(4);
    expect(item.answer).toContain(`최소 $${minimum}$장`);
    expect(
      [...item.answer.matchAll(/\$\\\{([^{}]+)\\\}\$/gu)]
        .map(([, set]) => set)
        .sort(),
    ).toEqual(sets.sort());
    counts.add(sets.length);

    const checked = family.verify(item);
    expect(checked, checked.errors.join("\n")).toMatchObject({
      valid: true,
      checks: ["independent-solution", "native-rubric"],
    });
    expect(family.verify({ ...item, answer: "최소 $2$장" }).valid).toBe(false);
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
  expect(counts).toEqual(new Set([1, 2, 4]));
});
