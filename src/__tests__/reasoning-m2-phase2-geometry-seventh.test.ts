// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { rectangleFoldBoundary } from "@/lib/examStudy/families/reasoning/m2Phase2Written/rectangleFoldBoundary";
import { trapezoidCrossedParallels } from "@/lib/examStudy/families/reasoning/m2Phase2Written/trapezoidCrossedParallels";
import { similarityNotchCorrespondence } from "@/lib/examStudy/families/reasoning/m2Phase2Written/similarityNotchCorrespondence";
import { checkSolutionProse } from "@/lib/examStudy/families/reasoning/proofread";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const families = [
  rectangleFoldBoundary,
  trapezoidCrossedParallels,
  similarityNotchCorrespondence,
];

describe.each(families)("$id", (author) => {
  it("verifies every deterministic variant, solution and native criterion", () => {
    const family = createReasoningFamily(author);
    const domain = family.paramDomain;
    if (domain.kind !== "finite") throw Error("Expected a finite domain");
    expect(family.directSelectionOnly).toBe(true);
    expect(family.unitSections).toEqual([author.section]);
    expect(family.difficulties).toEqual(["심화하"]);
    expect(family.formats).toEqual(["서술형"]);
    expect(domain.size).toBe(
      author === similarityNotchCorrespondence ? 16 : 18,
    );
    const printed = new Set<string>();
    for (const [index, parameters] of domain.enumerate().entries()) {
      const item = family.generate(0, index);
      printed.add(item.content);
      expect(item.parameters).toEqual(parameters);
      expect(family.generate(domain.size, domain.size + index)).toEqual(item);
      const verification = family.verify(item);
      expect(verification.errors, item.content).toEqual([]);
      expect(verification.valid).toBe(true);
      const rubric = item.rubric;
      if (rubric?.revision !== 2) throw Error("Expected a native rubric");
      expect(rubric.totalPoints).toBe(7);
      expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
      expect(
        rubric.criteria
          .slice(0, 3)
          .map((criterion) => criterion.carryForward.fromFactKeys),
      ).toEqual([[], ["step-1"], ["step-1", "step-2"]]);
      for (const criterion of rubric.criteria.slice(0, 3)) {
        expect(criterion.scoring.partial[0]).toMatchObject({ points: 1 });
        expect(criterion.scoring.partial[0].condition).not.toBe(
          criterion.scoring.full,
        );
      }
      checkSolutionProse(item.solution.split("\n"));
      const text = [
        item.content,
        item.answer,
        item.solution,
        ...rubric.criteria.flatMap((criterion) => [
          criterion.expected,
          ...criterion.alternatives,
          ...criterion.errors,
          ...criterion.scoring.partial.map(({ condition }) => condition),
        ]),
      ];
      for (const part of text) {
        for (const [, math] of part.matchAll(/\$([^$\n]+)\$/g)) {
          katex.renderToString(math, { strict: "error", throwOnError: true });
        }
      }
      const invalidGivens = item.content.replace(/\$\d+\$/, "$0$");
      expect(invalidGivens).not.toBe(item.content);
      expect(() =>
        author.solve(invalidGivens, item.figureSpec ?? undefined),
      ).toThrow();
      expect(() =>
        author.solve(
          item.content + " 조건을 바꾼다.",
          item.figureSpec ?? undefined,
        ),
      ).toThrow();
      expect(() => author.solve(item.content, {})).toThrow();
      expect(family.verify({ ...item, content: invalidGivens }).valid).toBe(
        false,
      );
      expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
      expect(
        family.verify({ ...item, solution: "조건을 만족한다." }).valid,
      ).toBe(false);
      const wrongRubric = structuredClone(rubric);
      wrongRubric.criteria[1].scoring.partial[0].condition =
        wrongRubric.criteria[1].errors[0];
      expect(family.verify({ ...item, rubric: wrongRubric }).valid).toBe(false);
    }
    expect(printed.size).toBe(domain.size);
  });
});

it("renders every notched polygon figure in strict mode with both complete outlines", async () => {
  for (const { figureSpec } of similarityNotchCorrespondence.cases) {
    if (!figureSpec) throw Error("Expected a geometry figure");
    const result = await renderFigureSpec(figureSpec, { strict: true });
    if (!result.ok) throw Error(result.error);
    expect(result.droppedDimensions ?? []).toEqual([]);
    expect(result.svg).toMatch(/^<svg[\s>]/);
    expect(result.svg.match(/<line\b/g)).toHaveLength(12);
    for (const point of "ABCDEFGHIJKL") {
      expect(result.svg).toContain(`data-label="${point}"`);
    }
  }
}, 45_000);
