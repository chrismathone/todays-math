import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2FourteenthFoundationsFamilies } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2FourteenthFoundations";
import { m2WrittenPhase2FourteenthFoundationsTargets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2FourteenthFoundations/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";

const lessons = ["01-02", "01-06", "01-06", "01-08", "01-08"];

describe("중2 순환소수·단항식·다항식 심화하 서술형", () => {
  for (const [
    index,
    author,
  ] of m2WrittenPhase2FourteenthFoundationsFamilies.entries()) {
    it(
      author.title,
      () => {
        const lesson = lessons[index];
        const family = createReasoningFamily(author);
        const domain = family.paramDomain;
        if (domain.kind !== "finite")
          throw Error("유한한 출제 범위가 필요합니다.");
        expect(domain.size).toBe([16, 12, 12, 12, 14][index]);
        expect(family.directSelectionOnly).toBe(true);
        expect(family.difficulties).toEqual(["심화하"]);
        expect(family.formats).toEqual(["서술형"]);
        expect(family.representation).toBe("text");

        const targets = m2WrittenPhase2FourteenthFoundationsTargets[author.id];
        const bank = getConceptBlankCoreGradeBank("중2").concepts;
        expect(targets.length).toBeGreaterThan(0);
        for (const target of targets) {
          expect(target).toMatch(new RegExp(`^m2-${lesson}-c`));
          expect(bank.find((c) => c.id === target)?.section).toBe(
            `중2::1. 수와 식::${author.section}`,
          );
        }
        expect(family.instructional?.conceptLinks).toEqual(
          author.prerequisites?.map((id) => ({ id, role: "prerequisite" })),
        );
        for (const id of author.prerequisites ?? []) {
          const previous = getConceptBlankCoreGradeBank(
            id.startsWith("e3-") ? "초3" : id.startsWith("m1-") ? "중1" : "중2",
          ).concepts;
          expect(previous.some((c) => c.id === id)).toBe(true);
          expect(
            id.slice(0, 8).localeCompare(targets[0].slice(0, 8)),
          ).toBeLessThan(0);
        }

        for (const [variant, parameters] of domain.enumerate().entries()) {
          const item = family.generate(0, variant);
          expect(item.parameters).toEqual(parameters);
          expect(family.generate(domain.size, variant)).toEqual(item);
          expect(family.verify(item), item.content).toMatchObject({
            valid: true,
            errors: [],
          });
          for (const change of [
            { answer: "다른 결론" },
            { content: `${item.content} 임의 조건` },
            { solution: "단계 번호가 있는 해설" },
          ]) {
            expect(family.verify({ ...item, ...change }).valid).toBe(false);
          }
          checkSolutionProse(item.solution!.split("\n"));
          for (const paragraph of item.solution!.split("\n"))
            expect(paragraph.endsWith(".")).toBe(true);

          expect(item.figureSpec).toBeNull();
          const rubric = item.rubric;
          if (rubric?.revision !== 2)
            throw Error("서술형 채점 기준이 필요합니다.");
          assertNativeRubric(rubric);
          expect(rubric.totalPoints).toBe(7);
          const methods = rubric.criteria.filter(
            (criterion) => criterion.role === "method",
          );
          expect(methods).toHaveLength(3);
          for (const [i, criterion] of methods.entries()) {
            expect(criterion.points).toBe(2);
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward).toMatchObject({
              fromFactKeys: methods
                .slice(0, i)
                .map((previous) => previous.factKey),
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
      },
      30_000,
    );
  }
});
