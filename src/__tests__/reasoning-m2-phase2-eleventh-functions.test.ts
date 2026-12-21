import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2EleventhFunctionsFamilies } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2EleventhFunctions";
import { m2WrittenPhase2EleventhFunctionsTargets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2EleventhFunctions/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

describe("중2 함수와 절편·기울기 심화하 서술형", () => {
  for (const [
    index,
    author,
  ] of m2WrittenPhase2EleventhFunctionsFamilies.entries()) {
    it(`${author.title}의 모든 사례를 다시 풀고 출제 상태를 확인한다`, async () => {
      const family = createReasoningFamily(author);
      const domain = family.paramDomain;
      if (domain.kind !== "finite")
        throw Error("유한한 문항 범위가 필요합니다.");
      expect(domain.size).toBe([12, 12, 16, 16, 12, 14][index]);
      expect(family.course).toBe("중2");
      expect(family.difficulties).toEqual(["심화하"]);
      expect(family.formats).toEqual(["서술형"]);
      expect(family.representation).toBe(
        [0, 1, 4].includes(index) ? "figure-required" : "text",
      );
      const bank = getConceptBlankCoreGradeBank("중2").concepts;
      const targets = m2WrittenPhase2EleventhFunctionsTargets[author.id];
      expect(targets.length).toBeGreaterThanOrEqual(2);
      for (const target of targets) {
        expect(bank.find((concept) => concept.id === target)?.section).toBe(
          `중2::4. 함수::${author.section}`,
        );
      }
      for (const id of author.prerequisites ?? []) {
        const previous = getConceptBlankCoreGradeBank(
          id.startsWith("m1-") ? "중1" : "중2",
        ).concepts;
        expect(previous.some((concept) => concept.id === id)).toBe(true);
        expect(id.localeCompare(targets[0])).toBeLessThan(0);
      }
      for (const [variant, parameters] of domain.enumerate().entries()) {
        const item = family.generate(0, variant);
        const verification = family.verify(item);
        expect(
          verification.errors,
          `${item.content}\n${item.solution}`,
        ).toEqual([]);
        expect(verification.valid).toBe(true);
        expect(item.parameters).toEqual(parameters);
        expect(family.generate(domain.size, variant)).toEqual(item);
        expect(family.verify({ ...item, answer: "검산 실패" }).valid).toBe(
          false,
        );
        checkSolutionProse(item.solution!.split("\n"));

        if ([0, 1, 4].includes(index)) {
          expect(item.figureSpec).toBeTruthy();
          const rendered = await renderFigureSpec(item.figureSpec!, {
            strict: true,
          });
          if (!rendered.ok) throw Error(JSON.stringify(rendered));
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          expect(rendered.svg).toContain("<svg");
          const labels = [
            ["입력값", "출력값"],
            ["입력값", "첫째 함숫값", "둘째 함숫값"],
            [],
            [],
            ["P", "Q", "R", "S"],
          ][index];
          for (const label of labels) expect(rendered.svg).toContain(label);
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
        } else expect(item.figureSpec).toBeNull();

        const rubric = item.rubric;
        if (rubric?.revision !== 2)
          throw Error("서술형 채점 기준이 필요합니다.");
        assertNativeRubric(rubric);
        expect(rubric.totalPoints).toBe(5);
        const method = rubric.criteria.filter(
          (criterion) => criterion.role === "method",
        );
        for (const [i, criterion] of method.entries()) {
          expect(criterion.points).toBe(2);
          expect(criterion.scoring.partial[0]?.points).toBe(1);
          expect(criterion.carryForward).toMatchObject({
            fromFactKeys: method.slice(0, i).map((prev) => prev.factKey),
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
    }, 30_000);
  }
});
