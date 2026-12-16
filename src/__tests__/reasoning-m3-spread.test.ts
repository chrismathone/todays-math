import { expect, it } from "vitest";
import type { NativeRubricR2 } from "@/contracts/nativeDescriptive.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3SpreadFamilies } from "@/lib/examStudy/families/reasoning/middle3";
import { varianceAfterScoreCap } from "@/lib/examStudy/families/reasoning/m3Spread/representativeCorrections";
import { roundedVarianceFrequencies } from "@/lib/examStudy/families/reasoning/m3Spread/varianceConstraints";

it.each(m3SpreadFamilies)(
  "$id · independently verifies all generated cases and the five-point rubric",
  (author) => {
    const family = createReasoningFamily(author);
    const visible = new Set<string>();
    const branches = new Set<string>();
    for (let index = 0; index < author.cases.length; index++) {
      const draft = family.generate(-7, index);
      expect(family.verify(draft), draft.content).toEqual({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
        errors: [],
      });
      expect(author.solve(draft.content.replaceAll(" ", "\n"))).toBe(
        draft.answer,
      );
      expect(() => author.solve(draft.content, {})).toThrow();
      expect(
        family.verify({ ...draft, answer: draft.answer + " 틀린 결론" }).valid,
      ).toBe(false);
      expect(
        family.verify({
          ...draft,
          solution: draft.solution.split("\n").slice(1).join("\n"),
        }).valid,
      ).toBe(false);
      expect(draft.solution).not.toMatch(/(?:^|\n)\s*(?:\d+[.)]|[①-⑨])|[?？]/);
      expect(
        draft.solution
          .split("\n")
          .every((paragraph) => paragraph.endsWith("다.")),
      ).toBe(true);
      const rubric = draft.rubric as NativeRubricR2;
      expect(rubric.revision).toBe(2);
      expect(rubric.totalPoints).toBe(5);
      expect(rubric.criteria.map((criterion) => criterion.points)).toEqual([
        2, 2, 1,
      ]);
      for (const criterion of rubric.criteria.filter(
        ({ role }) => role === "method",
      )) {
        expect(criterion.scoring.partial.map(({ points }) => points)).toEqual([
          1,
        ]);
      }
      visible.add(draft.content);
    }
    for (const entry of author.cases) branches.add(entry.branch);
    expect(visible.size).toBe(author.cases.length);
    expect(branches.size).toBeGreaterThanOrEqual(2);
  },
);

it("solves a fresh attainable cap and rejects an unattainable total using only printed data", () => {
  const source = varianceAfterScoreCap.cases[0].content;
  const question = source.replace(
    /\\frac\{\d+\}\{6\}/,
    String.raw`\frac{58}{6}`,
  );
  expect(varianceAfterScoreCap.solve(question)).toContain("$11$점");
  const unattainable = question.replace("{58}", "{56}");
  expect(() => varianceAfterScoreCap.solve(unattainable)).toThrow();
});

it("includes exact half-up ties and excludes the same variance at an upper rounding boundary", () => {
  const cases = roundedVarianceFrequencies.cases.filter(
    ({ branch }) => branch === "반올림 하한 포함",
  );
  expect(cases).toHaveLength(2);
  for (const { content, answer } of cases) {
    expect(roundedVarianceFrequencies.solve(content)).toBe(answer);
    const lowerTarget = content.replace(
      /반올림하면 \$(\d+)\$/u,
      (_, target) => `반올림하면 $${Number(target) - 1}$`,
    );
    expect(lowerTarget).not.toBe(content);
    const alternativeAnswer = roundedVarianceFrequencies.solve(lowerTarget);
    expect(alternativeAnswer).not.toBe(answer);
    expect(alternativeAnswer).toMatch(/분산은 \$[46]\$이다\.$/);
  }
});
