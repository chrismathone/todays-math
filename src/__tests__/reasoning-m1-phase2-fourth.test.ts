import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2FourthFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Fourth";
import { m1WrittenPhase2FourthAnchors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Fourth/anchors";

describe("중1 방정식 세 차시의 심화하 서술형", () => {
  for (const author of m1WrittenPhase2FourthFamilies) {
    it(`${author.title}의 모든 발문에서 풀이 근거를 다시 확인한다`, () => {
      const family = createReasoningFamily(author);
      const domain = family.paramDomain;
      if (domain.kind !== "finite")
        throw Error("유한한 출제 범위가 필요합니다.");
      const bank = getConceptBlankCoreGradeBank("중1").concepts;
      const targets = m1WrittenPhase2FourthAnchors[author.id];
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets) {
        expect(bank.find((concept) => concept.id === id)?.section).toBe(
          `중1::3. 방정식::${author.section}`,
        );
      }
      for (const id of author.prerequisites ?? []) {
        const concept = bank.find((entry) => entry.id === id);
        expect(concept).toBeDefined();
        expect(concept!.section.endsWith(`::${author.section}`)).toBe(false);
        expect(id.localeCompare(targets[0])).toBeLessThan(0);
      }
      expect(domain.size).toBe(author.cases.length);
      for (const [index, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, index);
        expect(item.parameters).toEqual(parameters);
        expect(item.difficulty).toBe("심화하");
        expect(item.figureSpec).toBeNull();
        const verification = family.verify(item);
        expect(verification.errors, item.content).toEqual([]);
        expect(verification.valid).toBe(true);
        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("서술형 채점 기준이 필요합니다.");
        expect(rubric.totalPoints).toBe(5);
        const [first, second, answer] = rubric.criteria;
        expect(first.scoring.partial[0]?.points).toBe(1);
        expect(second.scoring.partial[0]?.points).toBe(1);
        expect(second.carryForward.fromFactKeys).toEqual([first.factKey]);
        expect(answer.carryForward.fromFactKeys).toEqual([]);
      }
    });
  }
});
