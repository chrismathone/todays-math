import { describe, expect, it } from "vitest";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { checkReasoningScope } from "@/lib/examStudy/families/reasoning/gradeScope";
import { m2ClaudeSubscriptionOther20261218Families } from "@/lib/examStudy/families/reasoning/m2ClaudeSubscriptionOther20261218";
import { m2ClaudeSubscriptionOther20261218Targets } from "@/lib/examStudy/families/reasoning/m2ClaudeSubscriptionOther20261218/targets";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

/** Lesson cell of each family: the brief's seven 중2 cells. */
const cells: Record<
  string,
  { chapter: string; difficulty: "심화중" | "심화상"; figure: boolean }
> = {
  "reasoning-m2-claude-sub-other-20261218-inequality-crossed-ends": {
    chapter: "2. 부등식",
    difficulty: "심화중",
    figure: false,
  },
  "reasoning-m2-claude-sub-other-20261218-shared-x-intercept": {
    chapter: "4. 함수",
    difficulty: "심화중",
    figure: false,
  },
  "reasoning-m2-claude-sub-other-20261218-similar-rectangle-cut": {
    chapter: "6. 도형의 닮음",
    difficulty: "심화상",
    figure: true,
  },
  "reasoning-m2-claude-sub-other-20261218-similar-rectangle-attach": {
    chapter: "6. 도형의 닮음",
    difficulty: "심화상",
    figure: true,
  },
  "reasoning-m2-claude-sub-other-20261218-diagonal-sss-similarity": {
    chapter: "6. 도형의 닮음",
    difficulty: "심화중",
    figure: true,
  },
  "reasoning-m2-claude-sub-other-20261218-trapezoid-aa-area": {
    chapter: "6. 도형의 닮음",
    difficulty: "심화상",
    figure: true,
  },
  "reasoning-m2-claude-sub-other-20261218-parallelogram-centroid-area": {
    chapter: "7. 닮음의 활용",
    difficulty: "심화상",
    figure: true,
  },
};

/** Change the last number printed in the answer: a wrong final value. */
function bumpAnswer(answer: string) {
  const bumped = answer.replace(/(\d+)(?![\s\S]*\d)/u, (digits) =>
    String(Number(digits) + 1),
  );
  if (bumped === answer) throw Error("바꿀 수가 없는 답입니다.");
  return bumped;
}

describe("중2 심화 서술형 보강 · Claude 구독 2026-12-18 (나머지 일곱 칸)", () => {
  it("일곱 유형이 서로 다른 id 이고 칸 표에 모두 있다", () => {
    const ids = m2ClaudeSubscriptionOther20261218Families.map((f) => f.id);
    expect(new Set(ids).size).toBe(7);
    expect([...ids].sort()).toEqual(Object.keys(cells).sort());
    expect(
      Object.keys(m2ClaudeSubscriptionOther20261218Targets).sort(),
    ).toEqual(Object.keys(cells).sort());
  });

  for (const author of m2ClaudeSubscriptionOther20261218Families) {
    it(
      author.title,
      async () => {
        const cell = cells[author.id];
        const family = createReasoningFamily(author);
        const domain = family.paramDomain;
        if (domain.kind !== "finite")
          throw Error("유한한 문항 범위가 필요합니다.");
        expect(domain.size).toBeGreaterThanOrEqual(4);
        expect(author.directSelectionOnly).toBe(true);
        expect(family.course).toBe("중2");
        expect(family.difficulties).toEqual([cell.difficulty]);
        expect(family.formats).toEqual(["서술형"]);
        expect(family.representation).toBe(
          cell.figure ? "figure-required" : "text",
        );

        const middleTwo = getConceptBlankCoreGradeBank("중2").concepts;
        const targets = m2ClaudeSubscriptionOther20261218Targets[author.id];
        expect(targets.length).toBeGreaterThanOrEqual(1);
        for (const id of targets)
          expect(middleTwo.find((concept) => concept.id === id)?.section).toBe(
            `중2::${cell.chapter}::${author.section}`,
          );
        for (const id of author.prerequisites ?? []) {
          const prior = id.startsWith("m1-")
            ? getConceptBlankCoreGradeBank("중1").concepts
            : middleTwo;
          expect(prior.some((concept) => concept.id === id)).toBe(true);
          expect(id.localeCompare(targets[0])).toBeLessThan(0);
        }

        for (const task of author.cases)
          expect(() =>
            checkReasoningScope(author, task, author.insight),
          ).not.toThrow();

        const stems = new Set<string>();
        const answers = new Set<string>();
        for (const [variant, parameters] of domain.enumerate().entries()) {
          const item = family.generate(0, variant);
          expect(family.verify(item).errors, item.content).toEqual([]);
          expect(item.parameters).toEqual(parameters);
          expect(family.generate(domain.size, variant)).toEqual(item);
          expect(family.verify({ ...item, answer: "검산 실패" }).valid).toBe(
            false,
          );
          expect(
            family.verify({ ...item, answer: bumpAnswer(item.answer) }).valid,
          ).toBe(false);
          expect(
            family.verify({ ...item, content: item.content + " 추가 조건." })
              .valid,
          ).toBe(false);
          expect(item.solution).toBeTruthy();
          checkSolutionProse(item.solution!.split("\n"));
          stems.add(item.content);
          answers.add(item.answer);

          if (cell.figure) {
            const spec = item.figureSpec;
            if (!spec) throw Error("필수 그림이 빠졌습니다.");
            const figure = await renderFigureSpec(spec, { strict: true });
            if (!figure.ok)
              throw Error(JSON.stringify({ figure, parameters, spec }));
            expect(figure.droppedDimensions ?? []).toEqual([]);
            const labels = Object.keys(
              (spec as { labels: Record<string, unknown> }).labels,
            );
            expect(labels.length).toBeGreaterThanOrEqual(4);
            for (const point of labels) {
              expect(author.geometryPoints).toContain(point);
              expect(figure.svg).toContain(`data-label="${point}"`);
            }
            // The figure carries no printed number: values live in the prompt.
            expect(figure.svg).not.toMatch(/data-label="[^"]*\d/);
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
            .matchAll(/\$([^$\n]+)\$/g)) {
            expect(formula[1]).not.toMatch(
              /\\(?:triangle|angle)\s*[A-Z]|\\(?:overline|overleftrightarrow)\{[A-Z]/u,
            );
            // Substituted arithmetic is simplified: no `+(5)` or `_{5-1}`.
            expect(formula[1]).not.toMatch(/[+\-]\(\d+\)|_\{\d+[+-]\d+\}/u);
          }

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
        // Neighbouring editions in the serving cycle differ in answer and in
        // solution branch (the registry-wide rule of reasoningFamilies).
        const cycle = author.cases.map((_, i) => {
          const task = family.generate(0, i);
          return author.cases.find(
            (c) =>
              stableStringify(c.parameters) ===
              stableStringify(task.parameters),
          )!;
        });
        expect(new Set(cycle.map((c) => c.branch)).size).toBeGreaterThan(1);
        for (const [i, entry] of cycle.entries()) {
          const next = cycle[(i + 1) % cycle.length];
          expect(entry.answer).not.toEqual(next.answer);
          expect(entry.branch).not.toEqual(next.branch);
        }
        // Editions differ in their final answers, not only in their numbers.
        expect(answers.size).toBeGreaterThanOrEqual(4);
      },
      60_000,
    );
  }
});
