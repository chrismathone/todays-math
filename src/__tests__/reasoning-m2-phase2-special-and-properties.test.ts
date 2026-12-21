// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { parallelMidlineMarks } from "@/lib/examStudy/families/reasoning/m2Phase2Written/parallelMidlineMarks";
import { sharedRightCorrection } from "@/lib/examStudy/families/reasoning/m2Phase2Written/sharedRightCorrection";
import { swappedEquationLabels } from "@/lib/examStudy/families/reasoning/m2Phase2Written/swappedEquationLabels";
import { upperGraphRecord } from "@/lib/examStudy/families/reasoning/m2Phase2Written/upperGraphRecord";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";

const cases = [
  {
    author: sharedRightCorrection,
    difficulty: "심화중",
    targets: ["m2-03-05-c2", "m2-03-05-c3"],
    prerequisites: ["m2-03-02-c5"],
    omitted: "각각",
    methodCount: 3,
  },
  {
    author: swappedEquationLabels,
    difficulty: "심화중",
    targets: ["m2-03-05-c2"],
    prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
    omitted: "한 식에서만",
    methodCount: 3,
  },
  {
    author: parallelMidlineMarks,
    difficulty: "심화상",
    targets: ["m2-04-04-c1", "m2-04-04-c5"],
    prerequisites: ["m2-04-02-c7", "m2-04-02-c3"],
    omitted: "오른쪽 아래로",
    methodCount: 4,
  },
  {
    author: upperGraphRecord,
    difficulty: "심화상",
    targets: ["m2-04-04-c1", "m2-04-04-c3"],
    prerequisites: ["m2-04-03-c3", "m2-04-02-c2"],
    omitted: "큰 값",
    methodCount: 4,
  },
];

describe.each(cases)(
  "$author.id",
  ({ author, difficulty, targets, prerequisites, omitted, methodCount }) => {
    it("independently verifies every variant, written rubric and KaTeX span", () => {
      const family = createReasoningFamily(author);
      expect(family.difficulties).toEqual([difficulty]);
      expect(family.formats).toEqual(["서술형"]);
      expect(conceptsOfStrategy(author.id)).toEqual(targets);
      expect(author.prerequisites).toEqual(prerequisites);
      const expandsMidline = author === parallelMidlineMarks;
      expect(new Set(author.cases.map(({ branch }) => branch)).size).toBe(
        expandsMidline ? 3 : 2,
      );
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw Error("Expected a finite domain");
      expect(domain.size).toBe(expandsMidline ? 24 : 16);

      const stems = new Set<string>();
      for (const [i, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, i);
        stems.add(item.content);
        expect(item.parameters).toEqual(parameters);
        expect(family.generate(0, i + domain.size)).toEqual(item);
        expect(family.verify(item)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        checkSolutionProse(item.solution.split("\n"));
        const { rubric } = item;
        if (rubric?.revision !== 2) throw Error("Expected rubric revision 2");
        const criteriaCount = item.parameters.lowestKnown ? 3 : methodCount;
        expect(rubric.totalPoints).toBe(2 * criteriaCount + 1);
        expect(
          rubric.criteria.slice(0, -1).map(({ points }) => points),
        ).toEqual(Array(criteriaCount).fill(2));
        expect(rubric.criteria.at(-1)?.points).toBe(1);
        for (const [method, row] of rubric.criteria.entries()) {
          if (method < criteriaCount) {
            expect(row.scoring.partial[0].points).toBe(1);
            expect(row.carryForward.fromFactKeys).toEqual(
              Array.from({ length: method }, (_, j) => `step-${j + 1}`),
            );
          }
          const printed = [
            row.expected,
            ...row.alternatives,
            ...row.errors,
            ...row.scoring.partial.map(({ condition }) => condition),
          ];
          for (const value of printed) validateMath(value);
        }
        for (const value of [item.content, item.answer, item.solution])
          validateMath(value);
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...item, solution: "조건을 만족한다." }).valid,
        ).toBe(false);
      }
      expect(stems.size).toBe(domain.size);

      for (const item of author.cases) {
        const essential = item.parameters.lowestKnown
          ? "이웃한 두 절편의 차"
          : omitted;
        expect(item.content).toContain(essential);
        expect(() =>
          author.solve(item.content.replace(essential, "")),
        ).toThrow();
        expect(() => author.solve(item.content, {})).toThrow();
      }
    });
  },
);

function validateMath(value: string) {
  for (const [, math] of value.matchAll(/\$([^$\n]+)\$/g)) {
    katex.renderToString(math, { strict: "error", throwOnError: true });
  }
}
