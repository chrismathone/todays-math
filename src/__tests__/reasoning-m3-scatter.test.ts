import { expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3ScatterFamilies } from "@/lib/examStudy/families/reasoning/m3Scatter";

it.each(m3ScatterFamilies)(
  "$id · verifies every visible prompt, plotted point and five-point rubric",
  (author) => {
    const family = createReasoningFamily(author);
    const prompts = new Set<string>();
    const branchCounts = new Map<string, number>();
    for (const [index, entry] of author.cases.entries()) {
      const draft = family.generate(0, index);
      expect(family.verify(draft)).toEqual({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
        errors: [],
      });
      expect(author.solve(draft.content.replaceAll(" ", "\n"))).toBe(
        draft.answer,
      );
      const spec = draft.figureSpec!;
      const points = spec.points as [number, number][];
      expect(spec.kind).toBe("scatterPlot");
      for (const [x, y] of points)
        expect(draft.content).toContain(`(${x},${y})`);
      const alteredFigure = { ...spec, points: points.slice(1) };
      expect(() => author.solve(draft.content, alteredFigure)).toThrow();
      expect(family.verify({ ...draft, figureSpec: alteredFigure }).valid).toBe(
        false,
      );
      expect(
        family.verify({ ...draft, answer: draft.answer + " 다른 답" }).valid,
      ).toBe(false);
      expect(
        draft.solution
          .split("\n")
          .every((paragraph) => paragraph.endsWith("다.")),
      ).toBe(true);
      expect(draft.solution).not.toMatch(/(?:^|\n)\s*(?:\d+[.)]|[①-⑨])|[?？]/);
      const rubric = draft.rubric;
      expect(rubric?.totalPoints).toBe(5);
      if (rubric?.revision !== 2)
        throw new Error("Expected a native five-point rubric");
      expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 1]);
      expect(
        rubric.criteria
          .filter(({ role }) => role === "method")
          .map(({ scoring }) => scoring.partial.map(({ points }) => points)),
      ).toEqual([[1], [1]]);
      prompts.add(draft.content);
      branchCounts.set(entry.branch, (branchCounts.get(entry.branch) ?? 0) + 1);
    }
    expect(prompts.size).toBe(author.cases.length);
    expect([...branchCounts.values()].every((count) => count === 12)).toBe(
      true,
    );
    expect(branchCounts.size).toBe(author.difficulty === "심화중" ? 2 : 3);
  },
);
