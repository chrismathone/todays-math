// @vitest-environment node
import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2SeventhStatsFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2SeventhStats";
import { m3WrittenPhase2SeventhStatsTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2SeventhStats/targets";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

function math(text: string) {
  return [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, token]) => token);
}

function integers(text: string) {
  return [...text.matchAll(/\d+/g)].map(([number]) => Number(number));
}

function checkExtrema(item: ExamStudyDraft) {
  const [, bounds, fTerm, gTerm] = math(item.content);
  const [left, right] = integers(bounds);
  const [peak, a] = integers(fTerm).slice(0, 2);
  const [base, b] = integers(gTerm).slice(0, 2);
  const f = (x: number) => peak - (x - a) ** 2;
  const g = (x: number) => base + (x - b) ** 2;
  const [ceiling, roots, equalCeiling] = math(item.answer);
  expect([a, b].every((x) => left <= x && x <= right)).toBe(true);
  // Both vertices and both endpoints are integers. Every extremum on
  // the real interval is captured by this grid. The two image intervals
  // are continuous, so overlapping endpoints give an attainable maximum.
  const inputs = Array.from({ length: right - left + 1 }, (_, i) => left + i);
  const fValues = inputs.map(f);
  const gValues = inputs.map(g);
  const common = Math.min(Math.max(...fValues), Math.max(...gValues));
  expect(
    Math.max(Math.min(...fValues), Math.min(...gValues)),
  ).toBeLessThanOrEqual(common);
  expect(Number(ceiling)).toBe(common);
  // Recover both roots from direct evaluations before filtering the interval.
  // The two distinct solutions exhaust the roots of the nonzero quadratic.
  const search = Array.from(
    { length: 2 * (right + peak) + 1 },
    (_, i) => i - right - peak,
  );
  const crossings = search.filter((x) => f(x) === g(x));
  expect(crossings).toHaveLength(2);
  const sharedInputs = crossings.filter((x) => left <= x && x <= right);
  expect(integers(roots)).toEqual(sharedInputs);
  expect(Number(equalCeiling)).toBe(Math.max(...sharedInputs.map(f)));
  expect(item.solution).toContain(
    Number(equalCeiling) === common ? "두 결과는 같다" : "두 결과는 다르다",
  );
}

function checkScatter(item: ExamStudyDraft) {
  const points = math(item.content).map(integers);
  expect(points).toEqual(item.figureSpec?.points);
  // Count the direction of every pair using the signed product instead
  // of the solution's group-by-group cross counts.
  const compare = (data: number[][]) => {
    const directions = data.flatMap(([x, y], i) =>
      data.slice(i + 1).map(([u, v]) => Math.sign((u - x) * (v - y))),
    );
    return [
      directions.filter((n) => n > 0).length,
      directions.filter((n) => n < 0).length,
    ];
  };
  const [aUp, aDown, up, down] = math(item.answer).map(Number);
  expect([aUp, aDown]).toEqual(compare(points.slice(0, 3)));
  expect([aUp, aDown]).toEqual(compare(points.slice(3)));
  expect([up, down]).toEqual(compare(points));
  expect(item.answer.includes("감소 쌍이 더 많아진다")).toBe(down > up);
  expect(item.answer).toContain("양의 상관관계");
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    (sorted[Math.floor((sorted.length - 1) / 2)] +
      sorted[Math.floor(sorted.length / 2)]) /
    2
  );
}

function five(row: number[]) {
  return [
    row[0],
    median(row.slice(0, 3)),
    median(row),
    median(row.slice(4)),
    row[6],
  ];
}

function possibleRecords(summary: number[]) {
  const matches: number[][] = [];
  function visit(row: number[]) {
    if (row.length === 7) {
      if (five(row).every((x, i) => x === summary[i])) matches.push(row);
      return;
    }
    const start = (row.at(-1) ?? summary[0] - 1) + 1;
    for (let value = start; value <= summary[4] - (6 - row.length); value++) {
      visit([...row, value]);
    }
  }
  visit([]);
  return matches;
}

function checkBox(item: ExamStudyDraft) {
  const spec = item.figureSpec as {
    values: number[];
    series2: { values: number[] };
  };
  const a = spec.values;
  const b = spec.series2.values;
  const [min, minA, minB, max, maxA, maxB] = math(item.answer);
  const allA = possibleRecords(a);
  const allB = possibleRecords(b);
  const medians = allA.flatMap((row) =>
    allB.map((other) => median([...row, ...other])),
  );
  expect(Number(min)).toBe(Math.min(...medians));
  expect(Number(max)).toBe(Math.max(...medians));
  expect(Number(min)).toBeLessThan(Number(max));
  for (const [r, s, value] of [
    [minA, minB, min],
    [maxA, maxB, max],
  ]) {
    const aRow = integers(r);
    const bRow = integers(s);
    expect(allA).toContainEqual(aRow);
    expect(allB).toContainEqual(bRow);
    expect(median([...aRow, ...bRow])).toBe(Number(value));
  }
}

const checks: Record<string, (draft: ExamStudyDraft) => void> = {
  "reasoning-m3-lower-extrema-shared-height": checkExtrema,
  "reasoning-m3-lower-scatter-pooled-pairs": checkScatter,
  "reasoning-m3-lower-box-pooled-median": checkBox,
};

describe("중3 이차함수·산점도·상자그림 심화하 서술형", () => {
  const m3 = getConceptBlankCoreGradeBank("중3");
  const concepts = new Map(
    (["중1", "중2", "중3"] as const).flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (c) => [c.id, c.section] as const,
      ),
    ),
  );
  for (const author of m3WrittenPhase2SeventhStatsFamilies) {
    it("verifies all printed variants of " + author.id, async () => {
      const family = createReasoningFamily(author);
      const { paramDomain } = family;
      expect(paramDomain.kind).toBe("finite");
      expect(new Set(author.cases.map(({ branch }) => branch)).size).toBe(2);
      expect(m3WrittenPhase2SeventhStatsTargets[family.id].length).toBeGreaterThan(
        0,
      );
      for (const id of m3WrittenPhase2SeventhStatsTargets[family.id]) {
        expect(
          m3.concepts
            .find((c) => c.id === id)
            ?.section.split("::")
            .at(-1),
        ).toBe(author.section);
      }
      expect(author.prerequisites?.length).toBeGreaterThan(0);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(concepts.get(id)?.split("::").at(-1)).not.toBe(author.section);
      }

      const printedPrompts = new Set<string>();
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(printedPrompts.has(item.content)).toBe(false);
        printedPrompts.add(item.content);
        expect(family.generate(author.cases.length, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        checks[family.id](item);
        if (!item.rubric || item.rubric.revision !== 2 || !item.solution)
          throw Error("Expected native rubric and proof");
        expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③④⑤])\s/m);
        expect(item.rubric.totalPoints).toBe(7);
        const bodies = [item.content, item.answer, item.solution];
        for (const [i, criterion] of item.rubric.criteria.entries()) {
          expect(item.solution).toContain(criterion.expected);
          if (criterion.role === "method") {
            expect(criterion.points).toBe(2);
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward.fromFactKeys).toEqual(
              item.rubric.criteria.slice(0, i).map(({ factKey }) => factKey),
            );
            expect(criterion.scoring.full).toBe(criterion.expected);
          } else {
            expect(criterion.points).toBe(1);
            expect(criterion.expected).toBe(item.answer);
          }
          bodies.push(
            ...criterion.alternatives,
            ...criterion.errors,
            ...criterion.scoring.partial.map(({ condition }) => condition),
          );
        }
        const alteredRubric = structuredClone(item.rubric);
        alteredRubric.criteria[0].scoring.partial[0].condition = "답만 적었다.";
        expect(family.verify({ ...item, rubric: alteredRubric }).valid).toBe(
          false,
        );
        for (const token of bodies.flatMap(math)) {
          expect(() =>
            renderToString(token, { strict: "error", throwOnError: true }),
          ).not.toThrow();
        }
        if (item.figureSpec) {
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          const rendered = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!rendered.ok) throw Error(rendered.error);
          expect(rendered.svg).toContain("<svg");
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          expect(matchesStatisticsFigure(item.figureSpec, rendered.svg)).toBe(
            true,
          );
        } else {
          expect(author.id).toBe("reasoning-m3-lower-extrema-shared-height");
        }
      }
    });
  }
});
