import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2EleventhApplicationsFamilies as authors } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2EleventhApplications";
import { m2WrittenPhase2EleventhApplicationsTargets as targets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2EleventhApplications/targets";

const math = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, expression]) => expression);
const digits = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);
const givens = (text: string) =>
  math(text)
    .filter((v) => /^\d+$/.test(v))
    .map(Number);
const integers = (start: number, end: number) =>
  Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => i + start);

const independentlySolve: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m2-lower-special-invariant-expression"({ content, answer }) {
    const [[a, b, c], [A, B, C], , [p]] = math(content).map(digits);
    expect([A * b, A * c]).toEqual([B * a, C * a]);
    const [coefficient, total] = math(answer);
    const [numerator, denominator = 1] = digits(coefficient);
    // Equate the expression at the two intercepts of the common line.
    expect(coefficient).toMatch(/^t=(?:\d+|\\frac\{\d+\}\{\d+\})$/);
    expect(Number(total) * a).toBe(p * c);
    expect(Number(total) * b * denominator).toBe(c * numerator);
  },
  "reasoning-m2-lower-special-bounded-corrections"({ content, answer }) {
    const [[a, b, c], [A, B, d]] = math(content).map(digits);
    expect(A * b).toBe(a * B);
    for (const limit of integers(0, Math.abs(d) + Math.abs(c))) {
      const possible = integers(c - limit, c + limit).flatMap((rhs) => {
        const scaled = (rhs * A) / a;
        return Number.isInteger(scaled) && Math.abs(scaled - d) <= limit
          ? [[rhs - c, scaled - d]]
          : [];
      });
      if (!possible.length) continue;
      const [symbol, h, ...pairs] = math(answer);
      expect(symbol).toBe("h");
      expect(+h).toBe(limit);
      expect(pairs.map(digits)).toEqual(possible);
      return;
    }
    throw Error("Printed bounds never permit coincidence");
  },
  "reasoning-m2-lower-overlapping-averages"({ content, answer }) {
    const [n, k, a, b, s, m] = givens(content);
    const exclusive = n - k;
    // Remove the common group from the reported total before splitting it.
    const weighted = m * n + s * k - (a + b) * k;
    const x = (b * exclusive - weighted) / (b - a);
    const y = exclusive - x;
    expect(Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0).toBe(
      true,
    );
    expect(givens(answer)).toEqual([x, y]);
    for (const [headcount, average] of [
      [x, a],
      [y, b],
    ]) {
      const score = average * (headcount + k) - s * k;
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100 * headcount);
    }
  },
  "reasoning-m2-lower-crossed-age-snapshots"({ content, answer }) {
    const [p, q] = givens(content);
    const gap = (q - p) / 4;
    const currentTotal = p + 2 * gap;
    const younger = (currentTotal - gap) / 2;
    const older = younger + gap;
    // At the required ratio, the younger age is exactly twice their difference.
    const years = 2 * gap - younger;
    expect([older, younger, years].every(Number.isInteger)).toBe(true);
    expect(younger - gap).toBeGreaterThan(0);
    expect(givens(answer)).toEqual([older, younger, Math.abs(years)]);
    expect(answer).toContain(
      `$${Math.abs(years)}$년 ${years < 0 ? "전" : "후"}`,
    );
  },
  "reasoning-m2-lower-exchange-receipt"({ content, answer }) {
    const [a, b, paid, r, s, cash] = givens(content);
    const net = paid + (content.includes("돌려받았다.") ? -cash : cash);
    const possibilities = integers(1, Math.floor(paid / a)).flatMap((x) => {
      const y = (paid - a * x) / b;
      return Number.isInteger(y) && y > 0 && (a - r) * x + (b + s) * y === net
        ? [[x, y, net]]
        : [];
    });
    expect(possibilities).toEqual([givens(answer)]);
  },
  "reasoning-m2-lower-rectangle-notch-perimeters"({
    content,
    answer,
    figureSpec,
  }) {
    const [p, mouth, k, q] = givens(content);
    const top = content.includes("변 $\\overline{\\mathrm{EF}}$의 가운데");
    const across = ((q - p) * k) / 2;
    const edge = p / 2 - across;
    expect(givens(answer)).toEqual(top ? [edge, across] : [across, edge]);
    expect(edge).toBeGreaterThan(mouth);
    expect(across).toBeGreaterThan((q - p) / 2);
    const points = figureSpec?.points as Record<string, [number, number]>;
    const segments = figureSpec?.segments as Record<
      string,
      [string, string] | { points: [string, string]; dash: string }
    >;
    const length = ([a, b]: [string, string]) =>
      Math.abs(points[a][0] - points[b][0]) +
      Math.abs(points[a][1] - points[b][1]);
    const scale = length(["E", "F"]) / (top ? edge : across);
    expect(length(["E", "H"]) / scale).toBe(top ? across : edge);
    expect(length(["I", "J"]) / scale).toBe(mouth);
    expect(length(["I", "L"]) / scale).toBe((q - p) / 2);
    expect(length(["J", "K"]) / scale).toBe((q - p) / 2);
    expect(length(["L", "K"]) / scale).toBe(mouth);
    expect(
      Math.abs(points.E[top ? 0 : 1] - points.I[top ? 0 : 1]) / scale,
    ).toBe((edge - mouth) / 2);
    expect(
      Object.values(segments)
        .filter((segment): segment is [string, string] =>
          Array.isArray(segment),
        )
        .reduce((sum, segment) => sum + length(segment), 0) / scale,
    ).toBe(q);
    expect(segments.IJ).toEqual({ points: ["I", "J"], dash: "5 4" });
  },
};

describe("중2 특수해와 연립방정식 활용 심화하 서술형", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중2").concepts.map((c) => [c.id, c.section]),
  );
  for (const author of authors) {
    it(`solves every printed case for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(author.grade).toBe("중2");
      expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
      expect(family.directSelectionOnly).toBe(true);
      expect(new Set(author.cases.map((c) => c.branch)).size).toBe(2);
      expect(targets[family.id].length).toBeGreaterThan(0);
      for (const target of targets[family.id])
        expect(concepts.get(target)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(concepts.get(id)?.split("::").at(-1)).not.toBe(author.section);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(912, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        independentlySolve[family.id](item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: `${item.content} 다른 조건이다.` })
            .valid,
        ).toBe(false);
        if (item.figureSpec)
          expect(family.verify({ ...item, figureSpec: {} }).valid).toBe(false);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        rubric.criteria
          .filter((c) => c.role === "method")
          .forEach((c, index) => {
            expect(c.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(c.carryForward).toMatchObject({
              rule: "preserve-method-points",
              fromFactKeys: integers(1, index).map((n) => `step-${n}`),
            });
          });
        const writtenFields = [
          item.content,
          item.answer,
          item.solution,
          JSON.stringify(rubric),
        ];
        for (const field of writtenFields) {
          const value =
            field === writtenFields.at(-1)
              ? field.replaceAll("\\\\", "\\")
              : field;
          for (const expression of math(value ?? ""))
            expect(
              renderToString(expression, {
                strict: "error",
                throwOnError: true,
              }),
            ).toContain("katex");
        }
      }
    });
  }
});
