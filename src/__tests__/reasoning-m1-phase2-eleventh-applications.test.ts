import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2EleventhApplicationsFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EleventhApplications";
import { m1WrittenPhase2EleventhApplicationsTargets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2EleventhApplications/targets";

describe("중1 일차방정식 활용 심화하 서술형", () => {
  for (const author of m1WrittenPhase2EleventhApplicationsFamilies) {
    it(author.title, () => {
      const family = createReasoningFamily(author);
      const domain = family.paramDomain;
      if (domain.kind !== "finite")
        throw Error("유한한 문항 범위가 필요합니다.");
      expect(domain.size).toBe(
        author.id === "reasoning-m1-phase2-odd-list-cut" ? 10 : 8,
      );
      expect(family.course).toBe("중1");
      expect(family.difficulties).toEqual(["심화하"]);
      expect(family.formats).toEqual(["서술형"]);
      expect(family.representation).toBe("text");

      const bank = getConceptBlankCoreGradeBank("중1").concepts;
      const targets = m1WrittenPhase2EleventhApplicationsTargets[author.id];
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets) {
        expect(bank.find((concept) => concept.id === id)?.section).toBe(
          `중1::3. 방정식::${author.section}`,
        );
      }
      expect(author.prerequisites?.length).toBeGreaterThan(0);
      for (const id of author.prerequisites ?? []) {
        expect(bank.some((concept) => concept.id === id)).toBe(true);
        expect(id.localeCompare(targets[0])).toBeLessThan(0);
      }

      for (const [index, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, index);
        expect(item.parameters).toEqual(parameters);
        expect(item.figureSpec).toBeNull();
        expect(family.generate(domain.size, index)).toEqual(item);
        expect(family.verify(item).errors, item.content).toEqual([]);
        expect(family.verify({ ...item, answer: "다른 답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: item.content + " " }).valid,
        ).toBe(false);

        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("서술형 채점 기준이 필요합니다.");
        assertNativeRubric(rubric);
        expect(rubric.totalPoints).toBe(7);
        const methods = rubric.criteria.filter(({ role }) => role === "method");
        for (const [index, criterion] of methods.entries()) {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial[0]?.points).toBe(1);
          expect(criterion.carryForward).toMatchObject({
            fromFactKeys: methods.slice(0, index).map(({ factKey }) => factKey),
            rule: "preserve-method-points",
          });
        }
        expect(rubric.criteria.at(-1)).toMatchObject({
          role: "answer",
          points: 1,
          expected: item.answer,
          carryForward: { fromFactKeys: [] },
        });
      }
    });
  }
});
