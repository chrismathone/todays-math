import katex from "katex";
import { describe, expect, it } from "vitest";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { exponentEqualityBases } from "@/lib/examStudy/families/reasoning/m2Phase2Written/exponentEqualityBases";
import { powerSumDivisibility } from "@/lib/examStudy/families/reasoning/m2Phase2Written/powerSumDivisibility";
import { polynomialTransfer } from "@/lib/examStudy/families/reasoning/m2Phase2Written/polynomialTransfer";
import { removeHighestTerm } from "@/lib/examStudy/families/reasoning/m2Phase2Written/removeHighestTerm";
import { overtakeBetweenMarkers } from "@/lib/examStudy/families/reasoning/m2Phase2Written/overtakeBetweenMarkers";
import { trapezoidCutTolerance } from "@/lib/examStudy/families/reasoning/m2Phase2Written/trapezoidCutTolerance";
import { contentDigest } from "@/lib/examStudy/identity";

describe.each([
  exponentEqualityBases,
  powerSumDivisibility,
  polynomialTransfer,
  removeHighestTerm,
  overtakeBetweenMarkers,
  trapezoidCutTolerance,
])("$id", (author) => {
  it("re-solves every printed variant and preserves the authored reasoning branches", () => {
    const family = createReasoningFamily(author);
    const domain = family.paramDomain;
    if (domain.kind !== "finite") throw Error("Expected a bounded domain");
    expect(domain.size).toBe(author === overtakeBetweenMarkers ? 10 : 8);
    const branches = Map.groupBy(author.cases, ({ branch }) => branch);
    expect([...branches.values()].map((rows) => rows.length)).toEqual(
      author === overtakeBetweenMarkers ? [4, 4, 2] : [4, 4],
    );

    const digests = new Set<string>();
    for (const [index, parameters] of domain.enumerate().entries()) {
      const item = family.generate(0, index);
      expect(item.parameters).toEqual(parameters);
      expect(item.difficulty).toBe("심화하");
      expect(item.questionType).toBe("서술형");
      expect(item.figureSpec).toBeNull();
      expect(family.verify(item)).toEqual({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
        errors: [],
      });
      expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
      expect(item.solution).not.toMatch(/^\s*\d+[.)]/m);
      if (item.rubric?.revision !== 2) throw Error("Expected a native rubric");
      const methods = item.rubric.criteria.filter(
        (row) => row.role === "method",
      );
      expect(methods.length).toBeGreaterThanOrEqual(3);
      for (const [index, row] of methods.entries()) {
        expect(row.scoring.partial[0]).toMatchObject({ points: 1 });
        expect(row.carryForward.fromFactKeys).toEqual(
          methods.slice(0, index).map(({ factKey }) => factKey),
        );
      }
      const text = [
        item.content,
        item.answer,
        item.solution ?? "",
        ...item.rubric.criteria.flatMap((row) => [
          row.expected,
          ...row.errors,
          ...row.alternatives,
          ...row.scoring.partial.map((part) => part.condition),
        ]),
      ];
      for (const part of text) {
        expect(part.match(/\$/g)?.length ?? 0).toBe(
          [...part.matchAll(/\$([^$]+)\$/g)].length * 2,
        );
        for (const [, math] of part.matchAll(/\$([^$]+)\$/g)) {
          katex.renderToString(math, { strict: "error", throwOnError: true });
        }
      }
      expect(() => author.solve(item.content + " 조건 더하기")).toThrow();
      digests.add(contentDigest(item));
    }
    expect(digests.size).toBe(domain.size);
  });
});
