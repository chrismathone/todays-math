import { describe, expect, it } from "vitest";
import { bank as gradeFive } from "@/lib/concept-blank/bank/e5";
import { bank as gradeNine } from "@/lib/concept-blank/bank/m3";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2NinthQuadraticFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthQuadratic";
import { m3WrittenPhase2NinthQuadraticTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2NinthQuadratic/targets";

const entries = m3WrittenPhase2NinthQuadraticFamilies.map((author) => ({
  title: author.title,
  author,
  family: createReasoningFamily(author),
}));

describe("Middle 3 advanced-high written quadratic strategies", () => {
  it.each(entries)(
    "verifies and grades all variants of $title",
    ({ author, family }) => {
      expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
      expect(family.directSelectionOnly).toBe(true);
      expect(family.formats).toEqual(["서술형"]);
      expect(family.difficulties).toEqual(["심화상"]);
      const drafts = author.cases.map((_, index) => family.generate(0, index));
      expect(new Set(drafts.map(({ content }) => content)).size).toBe(8);
      for (const draft of drafts) {
        expect(draft.figureSpec).toBeNull();
        expect(family.verify(draft)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...draft, content: draft.content + " 설명하시오." })
            .valid,
        ).toBe(false);
        if (draft.rubric?.revision !== 2)
          throw Error("Missing native grading rubric");
        expect(draft.rubric.totalPoints).toBe(7);
        expect(draft.rubric.criteria.map(({ points }) => points)).toEqual([
          2, 2, 2, 1,
        ]);
        const methods = draft.rubric.criteria.slice(0, 3);
        for (const [index, criterion] of methods.entries()) {
          expect(draft.solution).toContain(criterion.expected);
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.any(String) },
          ]);
          expect(criterion.scoring.partial[0].condition).not.toBe(
            criterion.scoring.full,
          );
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: methods.slice(0, index).map(({ factKey }) => factKey),
          });
        }
      }
    },
  );

  it.each(entries)(
    "links lesson targets and earlier prerequisites for $title",
    ({ author, family }) => {
      const concepts = new Map(
        [...gradeFive.concepts, ...gradeNine.concepts].map((entry) => [
          entry.id,
          entry,
        ]),
      );
      const targets = m3WrittenPhase2NinthQuadraticTargets[author.id];
      expect(targets).toHaveLength(2);
      for (const id of targets)
        expect(concepts.get(id)?.section.split("::").at(-1)).toBe(
          author.section,
        );
      expect(family.instructional?.conceptLinks).toEqual(
        author.prerequisites?.map((id) => ({ id, role: "prerequisite" })),
      );
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(concepts.get(id)?.section.split("::").at(-1)).not.toBe(
          author.section,
        );
      }
    },
  );
});
