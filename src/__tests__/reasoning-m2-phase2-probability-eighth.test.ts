// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { calibrationReadouts } from "@/lib/examStudy/families/reasoning/m2Phase2Written/calibrationReadouts";
import { bookingDoubleCount } from "@/lib/examStudy/families/reasoning/m2Phase2Written/bookingDoubleCount";
import { swappedLineSnapshots } from "@/lib/examStudy/families/reasoning/m2Phase2Written/swappedLineSnapshots";
import { mirrorSumLine } from "@/lib/examStudy/families/reasoning/m2Phase2Written/mirrorSumLine";
import { twoLabelProbabilityBounds } from "@/lib/examStudy/families/reasoning/m2Phase2Written/twoLabelProbabilityBounds";
import { fairBlankTickets } from "@/lib/examStudy/families/reasoning/m2Phase2Written/fairBlankTickets";

const families = [
  calibrationReadouts,
  bookingDoubleCount,
  swappedLineSnapshots,
  mirrorSumLine,
  twoLabelProbabilityBounds,
  fairBlankTickets,
];

describe.each(families)("$id", (author) => {
  it("verifies every finite variant from its printed givens and renders its native rubric", () => {
    const family = createReasoningFamily(author);
    const domain = family.paramDomain;
    if (domain.kind !== "finite") throw Error("Expected a finite domain");
    expect(family.directSelectionOnly).toBe(true);
    expect(family.representation).toBe("text");
    expect(family.unitSections).toEqual([author.section]);
    expect(family.difficulties).toEqual(["심화하"]);
    expect(family.formats).toEqual(["서술형"]);
    expect(domain.size).toBeGreaterThanOrEqual(12);
    const printed = new Set<string>();
    for (const [index, parameters] of domain.enumerate().entries()) {
      const item = family.generate(0, index);
      printed.add(item.content);
      expect(item.parameters).toEqual(parameters);
      expect(item.figureSpec).toBeNull();
      expect(author.solve(item.content)).toBe(item.answer);
      expect(family.verify(item).errors, item.content).toEqual([]);
      const rubric = item.rubric;
      if (rubric?.revision !== 2) throw Error("Expected a native rubric");
      expect(rubric.totalPoints).toBe(7);
      expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
      expect(
        rubric.criteria.slice(0, 3).map((c) => c.carryForward.fromFactKeys),
      ).toEqual([[], ["step-1"], ["step-1", "step-2"]]);
      for (const criterion of rubric.criteria.slice(0, 3)) {
        expect(criterion.scoring.partial[0]).toMatchObject({ points: 1 });
        expect(criterion.scoring.partial[0].condition).not.toBe(
          criterion.scoring.full,
        );
      }
      checkSolutionProse(item.solution.split("\n"));
      const text = [
        item.content,
        item.answer,
        item.solution,
        ...rubric.criteria.flatMap((criterion) => [
          criterion.expected,
          ...criterion.alternatives,
          ...criterion.errors,
          ...criterion.scoring.partial.map(({ condition }) => condition),
        ]),
      ];
      for (const part of text) {
        for (const [, math] of part.matchAll(/\$([^$\n]+)\$/g)) {
          katex.renderToString(math, { strict: "error", throwOnError: true });
        }
      }
      expect(() => author.solve(item.content + " 조건을 바꾼다.")).toThrow();
      expect(() => author.solve(item.content, {})).toThrow();
      expect(family.verify({ ...item, answer: "임의의 값" }).valid).toBe(false);
      expect(
        family.verify({ ...item, solution: "조건을 만족한다." }).valid,
      ).toBe(false);
      const wrongRubric = structuredClone(rubric);
      wrongRubric.criteria[1].scoring.partial[0].condition =
        wrongRubric.criteria[1].errors[0];
      expect(family.verify({ ...item, rubric: wrongRubric }).valid).toBe(false);
    }
    expect(printed.size).toBe(domain.size);
  });
});
