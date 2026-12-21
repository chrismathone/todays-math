// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { isoscelesParallelTrim } from "@/lib/examStudy/families/reasoning/m2Phase2Written/isoscelesParallelTrim";
import { isoscelesSharedBase } from "@/lib/examStudy/families/reasoning/m2Phase2Written/isoscelesSharedBase";
import { parallelogramDiagonalAngleRecords } from "@/lib/examStudy/families/reasoning/m2Phase2Written/parallelogramDiagonalAngleRecords";
import { parallelogramSplitPerimeters } from "@/lib/examStudy/families/reasoning/m2Phase2Written/parallelogramSplitPerimeters";
import { rightCableStations } from "@/lib/examStudy/families/reasoning/m2Phase2Written/rightCableStations";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";

const families = [
  isoscelesSharedBase,
  isoscelesParallelTrim,
  rightCableStations,
  parallelogramSplitPerimeters,
  parallelogramDiagonalAngleRecords,
];

describe.each(families)("$id", (author) => {
  it("uses the printed givens to verify every deterministic case and scoring method", () => {
    const family = createReasoningFamily(author);
    const domain = family.paramDomain;
    if (domain.kind !== "finite") throw Error("Expected a finite domain");
    expect(family.directSelectionOnly).toBe(true);
    expect(family.unitSections).toEqual([author.section]);
    expect(family.difficulties).toEqual(["심화하"]);
    expect(family.formats).toEqual(["서술형"]);
    expect(family.representation).toBe("text");
    expect(domain.size).toBe(32);
    const printedStems = new Set<string>();
    for (const [index, parameters] of domain.enumerate().entries()) {
      const item = family.generate(0, index);
      printedStems.add(item.content);
      expect(item.parameters).toEqual(parameters);
      expect(item.figureSpec).toBeNull();
      expect(family.generate(domain.size, domain.size + index)).toEqual(item);
      expect(author.solve(item.content)).toBe(item.answer);
      expect(family.verify(item)).toEqual({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
        errors: [],
      });
      const rubric = item.rubric;
      if (rubric?.revision !== 2) throw Error("Expected a native rubric");
      expect(rubric.totalPoints).toBe(7);
      expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
      expect(rubric.criteria[2].carryForward.fromFactKeys).toEqual([
        "step-1",
        "step-2",
      ]);
      for (const criterion of rubric.criteria.slice(0, 3)) {
        expect(criterion.scoring.partial[0]).toMatchObject({ points: 1 });
        expect(criterion.scoring.partial[0].condition).not.toBe(
          criterion.scoring.full,
        );
      }
      checkSolutionProse(item.solution.split("\n"));
      const strings = [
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
      for (const printed of strings) {
        for (const [, math] of printed.matchAll(/\$([^$\n]+)\$/g)) {
          katex.renderToString(math, { strict: "error", throwOnError: true });
        }
      }

      const invalidGivens = item.content.replace(/\$\d+\$/, "$0$");
      expect(invalidGivens).not.toBe(item.content);
      expect(() => author.solve(invalidGivens)).toThrow();
      expect(() => author.solve(item.content, {})).toThrow();
      expect(() => author.solve(item.content + " 조건을 바꾼다.")).toThrow();
      expect(family.verify({ ...item, content: invalidGivens }).valid).toBe(
        false,
      );
      expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
      expect(
        family.verify({ ...item, solution: "조건을 만족한다." }).valid,
      ).toBe(false);
      const wrongRubric = structuredClone(rubric);
      wrongRubric.criteria[1].scoring.partial[0].condition =
        wrongRubric.criteria[1].errors[0];
      expect(family.verify({ ...item, rubric: wrongRubric }).valid).toBe(false);
    }
    expect(printedStems.size).toBe(domain.size);
  });
});
