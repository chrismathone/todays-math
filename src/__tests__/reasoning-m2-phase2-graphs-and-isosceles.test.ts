// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { balancedGraphTravel } from "@/lib/examStudy/families/reasoning/m2Phase2Written/balancedGraphTravel";
import { referenceSlopeSigns } from "@/lib/examStudy/families/reasoning/m2Phase2Written/referenceSlopeSigns";
import { axisAreaBalance } from "@/lib/examStudy/families/reasoning/m2Phase2Written/axisAreaBalance";
import { exteriorAngleChain } from "@/lib/examStudy/families/reasoning/m2Phase2Written/exteriorAngleChain";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";

const families = [
  {
    author: balancedGraphTravel,
    targets: ["m2-04-03-c4", "m2-04-03-c5"],
    prerequisites: ["m2-03-02-c3", "m1-01-04-c3"],
    invalid: (prompt: string) =>
      prompt.replace(
        "가로 이동량을 서로 바꾸었을",
        "가로 이동량을 그대로 두었을",
      ),
  },
  {
    author: referenceSlopeSigns,
    targets: ["m2-04-03-c3", "m2-04-03-c5"],
    prerequisites: ["m2-04-02-c2"],
    invalid: (prompt: string) =>
      prompt.replace(/\$\d+\$(?=만큼 떨어져 있다)/, "$0$"),
  },
  {
    author: axisAreaBalance,
    targets: ["m2-05-01-c8"],
    prerequisites: ["e5-1-6-4-c4"],
    invalid: (prompt: string) => prompt.replace(/\$\d+\$등분/, "$1$등분"),
  },
  {
    author: exteriorAngleChain,
    targets: ["m2-05-01-c7", "m2-05-01-c9"],
    prerequisites: ["m1-06-02-c3", "m2-03-02-c3"],
    invalid: (prompt: string) =>
      prompt.replace(/\$\d+\^\\circ\$(?= 크다)/, "$90^\\circ$"),
  },
];

describe.each(families)(
  "$author.id",
  ({ author, targets, prerequisites, invalid }) => {
    it("keeps target concepts in the lesson and records earlier prerequisites", () => {
      expect(conceptsOfStrategy(author.id)).toEqual(targets);
      expect(author.prerequisites).toEqual(prerequisites);
    });

    it("independently checks every complete written case and its native rubric", () => {
      const family = REASONING_STUDY_FAMILIES.find(
        ({ id }) => id === author.id,
      )!;
      expect(family.unitSections).toEqual([author.section]);
      expect(family.difficulties).toEqual(["심화상"]);
      expect(family.formats).toEqual(["서술형"]);
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw Error("Expected a finite domain");
      expect(domain.size).toBe(24);
      expect(new Set(author.cases.map((item) => item.branch)).size).toBe(2);
      const seen = new Set<string>();
      for (const [index, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, index);
        seen.add(item.content);
        expect(item.parameters).toEqual(parameters);
        expect(family.generate(domain.size * 2, index + domain.size)).toEqual(
          item,
        );
        expect(family.verify(item)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("Expected a native rubric revision 2");
        expect(rubric.totalPoints).toBe(9);
        expect(rubric.criteria.map(({ points }) => points)).toEqual([
          2, 2, 2, 2, 1,
        ]);
        expect(
          rubric.criteria
            .slice(0, 4)
            .map(({ scoring }) => scoring.partial[0].points),
        ).toEqual([1, 1, 1, 1]);
        expect(rubric.criteria[3].carryForward.fromFactKeys).toEqual([
          "step-1",
          "step-2",
          "step-3",
        ]);
        checkSolutionProse(item.solution.split("\n"));
        const printed = [
          item.content,
          item.answer,
          item.solution,
          ...rubric.criteria.flatMap((c) => [
            c.expected,
            ...c.alternatives,
            ...c.errors,
            ...c.scoring.partial.map((part) => part.condition),
          ]),
        ];
        for (const value of printed) {
          for (const [, math] of value.matchAll(/\$([^$\n]+)\$/g)) {
            katex.renderToString(math, { strict: "error", throwOnError: true });
          }
        }
        const draft = author.cases.find(({ parameters }) =>
          Object.entries(parameters).every(
            ([key, val]) => item.parameters[key] === val,
          ),
        )!;
        const malformed = invalid(draft.content);
        expect(malformed).not.toEqual(draft.content);
        expect(() => author.solve(malformed)).toThrow();
        expect(() => author.solve(draft.content + " 조건을 바꾼다.")).toThrow();
        expect(() => author.solve(draft.content, {})).toThrow();
        for (const bad of [
          { ...item, content: malformed },
          { ...item, solution: "조건을 만족한다." },
          { ...item, answer: "$0$" },
          { ...item, parameters: {} },
          { ...item, rubric: { ...rubric, totalPoints: 7 } },
        ])
          expect(family.verify(bad).valid).toBe(false);
      }
      expect(seen.size).toBe(domain.size);
    });
  },
);
