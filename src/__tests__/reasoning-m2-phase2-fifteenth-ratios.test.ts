import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2FifteenthRatiosFamilies } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2FifteenthRatios";
import { m2WrittenPhase2FifteenthRatiosTargets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2FifteenthRatios/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

describe("중2 중점·무게중심·넓이와 부피의 비 심화하 서술형", () => {
  for (const [
    index,
    author,
  ] of m2WrittenPhase2FifteenthRatiosFamilies.entries()) {
    it(
      author.title,
      async () => {
        const family = createReasoningFamily(author);
        const domain = family.paramDomain;
        if (domain.kind !== "finite")
          throw Error("유한한 문항 범위가 필요합니다.");
        expect(domain.size).toBe([16, 14, 12, 24, 12][index]);
        expect(family.course).toBe("중2");
        expect(family.difficulties).toEqual(["심화하"]);
        expect(family.formats).toEqual(["서술형"]);
        const figureRequired = index === 0 || index === 2;
        expect(family.representation).toBe(
          figureRequired ? "figure-required" : "text",
        );
        const chapter = "7. 닮음의 활용";
        const middleTwo = getConceptBlankCoreGradeBank("중2").concepts;
        const targets = m2WrittenPhase2FifteenthRatiosTargets[author.id];
        expect(targets.length).toBeGreaterThanOrEqual(1);
        for (const id of targets)
          expect(middleTwo.find((concept) => concept.id === id)?.section).toBe(
            `중2::${chapter}::${author.section}`,
          );
        for (const id of author.prerequisites ?? []) {
          const prior = id.startsWith("m1-")
            ? getConceptBlankCoreGradeBank("중1").concepts
            : middleTwo;
          expect(prior.some((concept) => concept.id === id)).toBe(true);
          expect(id.localeCompare(targets[0])).toBeLessThan(0);
        }

        const stems = new Set<string>();
        for (const [variant, parameters] of domain.enumerate().entries()) {
          const item = family.generate(0, variant);
          expect(family.verify(item).errors, item.content).toEqual([]);
          expect(item.parameters).toEqual(parameters);
          expect(family.generate(domain.size, variant)).toEqual(item);
          expect(family.verify({ ...item, answer: "검산 실패" }).valid).toBe(
            false,
          );
          expect(
            family.verify({ ...item, content: item.content + " 추가 조건." })
              .valid,
          ).toBe(false);
          expect(item.solution).toBeTruthy();
          checkSolutionProse(item.solution!.split("\n"));
          stems.add(item.content);

          if (figureRequired) {
            const spec = item.figureSpec;
            if (!spec) throw Error("필수 그림이 빠졌습니다.");
            const figure = await renderFigureSpec(spec, { strict: true });
            if (!figure.ok)
              throw Error(JSON.stringify({ figure, parameters, spec }));
            expect(figure.droppedDimensions ?? []).toEqual([]);
            for (const point of author.geometryPoints!)
              expect(figure.svg).toContain(`data-label="${point}"`);
            expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
              false,
            );
            expect(
              family.verify({ ...item, figureSpec: { ...spec, labels: {} } })
                .valid,
            ).toBe(false);
          } else {
            expect(item.figureSpec).toBeNull();
          }
          for (const formula of [item.content, item.answer, item.solution]
            .join("\n")
            .matchAll(/\$([^$\n]+)\$/g))
            expect(formula[1]).not.toMatch(
              /\\(?:triangle|angle)\s*[A-Z]|\\(?:overline|overleftrightarrow)\{[A-Z]/u,
            );

          const rubric = item.rubric;
          if (rubric?.revision !== 2)
            throw Error("서술형 채점 기준이 필요합니다.");
          assertNativeRubric(rubric);
          expect(rubric.totalPoints).toBe(7);
          const methods = rubric.criteria.filter(
            ({ role }) => role === "method",
          );
          expect(methods).toHaveLength(3);
          for (const [i, criterion] of methods.entries()) {
            expect(criterion).toMatchObject({
              points: 2,
              scoring: { partial: [{ points: 1 }] },
              carryForward: {
                fromFactKeys: methods
                  .slice(0, i)
                  .map((previous) => previous.factKey),
                rule: "preserve-method-points",
              },
            });
          }
          expect(rubric.criteria.at(-1)).toMatchObject({
            role: "answer",
            points: 1,
            expected: item.answer,
            carryForward: { fromFactKeys: [] },
          });
        }
        expect(stems.size).toBe(domain.size);
      },
      30_000,
    );
  }
});
