import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2ThirteenthMixedFamilies } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2ThirteenthMixed";
import { m2WrittenPhase2ThirteenthMixedTargets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2ThirteenthMixed/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const lessons = [
  ["04-06", "4. 함수", false],
  ["04-06", "4. 함수", false],
  ["05-02", "5. 도형의 성질", true],
  ["05-04", "5. 도형의 성질", false],
  ["05-07", "5. 도형의 성질", false],
  ["05-08", "5. 도형의 성질", true],
] as const;

describe("중2 함수 활용과 삼각형·사각형 심화하 서술형", () => {
  for (const [
    index,
    author,
  ] of m2WrittenPhase2ThirteenthMixedFamilies.entries()) {
    it(
      author.title,
      async () => {
        const [lesson, chapter, hasFigure] = lessons[index];
        const family = createReasoningFamily(author);
        const domain = family.paramDomain;
        if (domain.kind !== "finite")
          throw Error("유한한 출제 범위가 필요합니다.");
        expect(domain.size).toBe(12);
        expect(family.difficulties).toEqual(["심화하"]);
        expect(family.formats).toEqual(["서술형"]);
        expect(family.representation).toBe(
          hasFigure ? "figure-required" : "text",
        );

        const targets = m2WrittenPhase2ThirteenthMixedTargets[author.id];
        const bank = getConceptBlankCoreGradeBank("중2").concepts;
        expect(targets.length).toBeGreaterThan(0);
        for (const target of targets) {
          expect(target).toMatch(new RegExp(`^m2-${lesson}-c`));
          expect(bank.find((c) => c.id === target)?.section).toBe(
            `중2::${chapter}::${author.section}`,
          );
        }
        expect(family.instructional?.conceptLinks).toEqual(
          author.prerequisites?.map((id) => ({ id, role: "prerequisite" })),
        );
        for (const id of author.prerequisites ?? []) {
          const previous = getConceptBlankCoreGradeBank(
            id.startsWith("m1-") ? "중1" : "중2",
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

          if (hasFigure) {
            expect(item.figureSpec).not.toBeNull();
            expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
              false,
            );
            const rendered = await renderFigureSpec(item.figureSpec!, {
              strict: true,
            });
            if (!rendered.ok) throw Error(JSON.stringify(rendered));
            expect(rendered.droppedDimensions ?? []).toEqual([]);
            expect(rendered.svg).toContain("<svg");
            for (const label of Object.keys(
              item.figureSpec!.points as object,
            )) {
              expect(rendered.svg).toContain(`data-label="${label}"`);
            }
          } else {
            expect(item.figureSpec).toBeNull();
          }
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
