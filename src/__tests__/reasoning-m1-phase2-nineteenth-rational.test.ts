import { renderToString } from "katex";
import { expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { oneNonintegerDenominatorAssignment as author } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2NineteenthRational";
import { m1WrittenPhase2NineteenthRationalTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2NineteenthRational/targets";

function solvePrinted(text: string) {
  const [, numeratorText, denominatorText] =
    /분자에 (.*?)(?:이|가) 하나씩.*?분모 칸에 (.*?)(?:을|를) 각각/u.exec(
      text,
    ) ?? [];
  expect(numeratorText).toBeDefined();
  expect(denominatorText).toBeDefined();
  const read = (part: string) =>
    part.split(", ").map((label) => Number(label.slice(1, -1)));
  const numerators = read(numeratorText);
  const denominators = read(denominatorText);
  expect(new Set(numerators).size).toBe(5);
  expect(new Set(denominators).size).toBe(5);
  expect(numerators.filter((n) => n < 0)).toHaveLength(2);

  // Fix the exceptional fraction first and match the other four from the printed lists.
  function canFill(
    remainingRows: number[],
    remainingDenominators: number[],
  ): boolean {
    if (!remainingRows.length) return true;
    const [n, ...rest] = remainingRows;
    return remainingDenominators.some(
      (d) =>
        Math.abs(n) % d === 0 &&
        canFill(
          rest,
          remainingDenominators.filter((other) => other !== d),
        ),
    );
  }
  const matches: string[] = [];
  for (const n of numerators.filter((n) => n > 0).sort((a, b) => a - b)) {
    for (const d of denominators) {
      if (
        n % d !== 0 &&
        canFill(
          numerators.filter((other) => other !== n),
          denominators.filter((other) => other !== d),
        )
      ) {
        matches.push(String.raw`$\frac{${n}}{${d}}$`);
      }
    }
  }
  return matches;
}

it("verifies all J10201 denominator assignments from the printed givens", () => {
  const family = createReasoningFamily(author);
  expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
  expect(family.directSelectionOnly).toBe(true);
  expect(family.unitSections).toEqual(["정수와 유리수"]);
  const targetIds = targets[author.id as keyof typeof targets];
  expect(targetIds).toEqual(["m1-02-01-c5", "m1-02-01-c8"]);
  expect(author.prerequisites).toEqual(["m1-01-02-c1"]);
  const bank = getConceptBlankCoreGradeBank("중1");
  expect(
    targetIds.map(
      (id) => bank.concepts.find((concept) => concept.id === id)?.section,
    ),
  ).toEqual([
    "중1::2. 정수와 유리수::정수와 유리수",
    "중1::2. 정수와 유리수::정수와 유리수",
  ]);
  expect(
    bank.concepts.find((concept) => concept.id === author.prerequisites?.[0])
      ?.term,
  ).toBe("인수");

  const counts = new Set<number>();
  for (const index of author.cases.keys()) {
    const item = family.generate(0, index);
    expect(family.generate(80, index)).toEqual(item);
    expect(item.figureSpec).toBeNull();
    expect(item.difficulty).toBe("심화중");
    const matches = solvePrinted(item.content);
    counts.add(matches.length);
    expect(item.answer).toBe(matches.join(", "));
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
  expect(counts).toEqual(new Set([2, 3, 4, 6]));
});
