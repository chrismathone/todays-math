import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2TenthInequalitiesFamilies } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2Tenth";
import { m2WrittenPhase2TenthInequalitiesAnchors } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2Tenth/inequalitiesAnchors";

describe("Middle 2 advanced-low written inequality families", () => {
  it.each(m2WrittenPhase2TenthInequalitiesFamilies)(
    "verifies every printed case and rubric of $title",
    (author) => {
      const family = createReasoningFamily(author);
      const size =
        author.id === "reasoning-m2-phase2-reversed-odd-digits" ? 30 : 20;
      expect(family).toMatchObject({
        course: "중2",
        formats: ["서술형"],
        difficulties: ["심화하"],
        directSelectionOnly: true,
        representation: "text",
        paramDomain: { kind: "finite", size },
      });
      const targets = m2WrittenPhase2TenthInequalitiesAnchors[author.id];
      expect(targets.length).toBeGreaterThan(0);
      expect(author.prerequisites?.some((id) => targets.includes(id))).toBe(
        false,
      );
      const drafts = author.cases.map((_, variant) =>
        family.generate(0, variant),
      );
      expect(new Set(drafts.map((draft) => draft.content)).size).toBe(size);
      for (const draft of drafts) {
        expect(draft.figureSpec).toBeNull();
        expect(family.verify(draft)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        expect(draft.solution.split("\n").length).toBeGreaterThanOrEqual(5);
        expect(draft.solution).not.toMatch(/[?？]|(?:^|\n)\s*\d+[.)]/u);
        if (draft.rubric?.revision !== 2) throw Error("Missing native rubric");
        expect(draft.rubric.totalPoints).toBe(7);
        const methods = draft.rubric.criteria.filter(
          (criterion) => criterion.role === "method",
        );
        expect(methods).toHaveLength(3);
        for (const [index, criterion] of methods.entries()) {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.any(String) },
          ]);
          expect(criterion.scoring.partial[0].condition).not.toBe(
            criterion.scoring.full,
          );
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: methods.slice(0, index).map((step) => step.factKey),
          });
        }
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(family.verify({ ...draft, solution: draft.answer }).valid).toBe(
          false,
        );
      }
    },
  );
});
