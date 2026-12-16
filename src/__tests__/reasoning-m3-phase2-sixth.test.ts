import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2SixthFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Sixth";
import { m3WrittenPhase2SixthTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Sixth/targets";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts } from "@/lib/figure/svgLabels";

function math(text: string) {
  return [...text.matchAll(/\$([^$]+)\$/g)].map(([, token]) => token);
}

function integers(text: string) {
  return (text.match(/-?\d+/g) ?? []).map(Number);
}

function rational(text: string) {
  const [a, b = 1] = integers(text);
  return a / b;
}

function points(item: ExamStudyDraft) {
  return item.figureSpec?.points as Record<string, [number, number]>;
}

const independent: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m3-lower-product-centered-samples"(item) {
    const samples = [...item.content.matchAll(/P\((-?\d+)\)=(-?\d+)/g)].map(
      ([, x, y]) => [Number(x), Number(y)],
    );
    const [target] = integers(math(item.content).at(-1)!);
    // Recover A and P(target) via the product of the two linear terms in
    // each three-point interpolation basis.
    const sums = samples.map(([x, y]) => {
      const others = samples.filter(([k]) => k !== x).map(([k]) => k);
      const weight = y / ((x - others[0]) * (x - others[1]));
      return [weight, weight * (target - others[0]) * (target - others[1])];
    });
    const [a, value] = math(item.answer).map(Number);
    expect(a).toBeCloseTo(
      sums.reduce((s, v) => s + v[0], 0),
      10,
    );
    expect(value).toBeCloseTo(
      sums.reduce((s, v) => s + v[1], 0),
      10,
    );
  },
  "reasoning-m3-lower-product-corner-interaction"(item) {
    const [, , , width, , limit] = math(item.content);
    const [extra] = integers(width);
    const [cap] = integers(limit);
    const [t, area] = math(item.answer).map((term) => integers(term)[0]);
    // Expand numeric rectangles independently at several unrelated lengths.
    for (const x of [0.25, 1, 11, 37]) {
      const surplus = (h: number) => {
        const original = x * (2 * x);
        const increment = (x + extra) * (2 * x + h) - original;
        const separate =
          (x + extra) * (2 * x) - original + x * (2 * x + h) - original;
        return increment - separate;
      };
      expect(surplus(t)).toBe(area);
      expect(surplus(t)).toBeLessThanOrEqual(cap);
      expect(surplus(t + 1)).toBeGreaterThan(cap);
    }
  },
  "reasoning-m3-lower-trig-ridge-shortcut"(item) {
    const [up, down] = [
      ...item.content.matchAll(/=(\d+)\\,\\mathrm\{m\}/g),
    ].map(([, number]) => Number(number));
    // Construct the lengths with angles independent of the Pythagorean
    // reconstruction. Cross-check the two projections and the SVG geometry.
    const first = Math.asin(3 / 5);
    const second = Math.acos(12 / 13);
    const east = up * Math.cos(first) + down * Math.cos(second);
    const north = up * Math.sin(first) - down * Math.sin(second);
    expect(item.answer.includes("보다 높고")).toBe(north > 0);
    expect(integers(math(item.answer).at(-1)!)[0]).toBeCloseTo(
      east ** 2 + north ** 2,
      8,
    );
    const p = points(item);
    expect(p.A[1]).toBe(p.H[1]);
    expect(p.B[0]).toBe(p.H[0]);
    expect(p.B[1]).toBe(p.D[1]);
    expect(p.C[0]).toBe(p.D[0]);
    const scale = Math.hypot(...p.B) / up;
    expect(Math.hypot(p.C[0] - p.B[0], p.C[1] - p.B[1]) / scale).toBeCloseTo(
      down,
      10,
    );
    expect(p.C[0] / scale).toBeCloseTo(east, 10);
    expect(-p.C[1] / scale).toBeCloseTo(north, 10);
  },
  "reasoning-m3-lower-trig-slope-shadow"(item) {
    const [height] = [...item.content.matchAll(/=(\d+)\\,\\mathrm\{m\}/g)].map(
      ([, number]) => Number(number),
    );
    // The signed vertical components of two rays meet at the same
    // horizontal displacement. Read the displacement from the figure
    // and check the independent crossing, angle, and length equations.
    const uphill = item.content.includes("높아진다");
    const [factor, radicand] = integers(math(item.answer)[0]);
    const p = points(item);
    const scale = -p.B[1] / height;
    expect(p.D[0]).toBe(p.C[0]);
    expect(p.H[0]).toBe(p.C[0]);
    expect(p.D[1]).toBe(p.A[1]);
    expect(p.H[1]).toBe(p.B[1]);
    const run = p.C[0] / scale;
    const groundHeight = -p.C[1] / scale;
    expect(groundHeight).toBeCloseTo(((uphill ? 1 : -1) * run) / 3, 10);
    expect(height - groundHeight).toBeCloseTo((2 * run) / 3, 10);
    expect(factor * Math.sqrt(radicand)).toBeCloseTo(
      Math.hypot(run, groundHeight),
      10,
    );
  },
  "reasoning-m3-lower-spread-same-range-middle"(item) {
    const [a, b, c, d] = math(item.content).map(Number);
    // Pairwise squared differences determine the variance of three readings.
    const sumOfSquares = (p: number, q: number) =>
      p ** 2 + q ** 2 + (p + q) ** 2;
    const diff = sumOfSquares(a, b) - sumOfSquares(c, d);
    expect(rational(math(item.answer)[0])).toBe(Math.abs(diff) / 9);
    expect(
      item.answer.startsWith(
        diff > 0 ? "가 자료" : diff < 0 ? "나 자료" : "두 자료",
      ),
    ).toBe(true);
  },
  "reasoning-m3-lower-spread-deviation-band-bounds"(item) {
    const [mean, close, low, high, other] = math(item.content).map(Number);
    const values = Array.from(
      { length: 2 * high + 1 },
      (_, i) => mean - high + i,
    );
    const deltas = new Set<number>();
    const squared = (x: number) => (x - mean) ** 2;
    for (const a of values) {
      for (const b of values.filter((v) => v >= a)) {
        for (const c of values.filter((v) => v >= b)) {
          const d = 4 * mean - a - b - c;
          if (d < c || d > mean + high) continue;
          const row = [a, b, c, d];
          const nearCount = row.filter(
            (v) => Math.abs(v - mean) <= close,
          ).length;
          const farCount = row.filter((v) => Math.abs(v - mean) >= low).length;
          if (nearCount !== 2 || farCount !== 2) continue;
          deltas.add(row.reduce((s, x) => s + squared(x), 0) / 4 - other);
        }
      }
    }
    expect(Math.min(...deltas)).toBeLessThan(0);
    const forced = Math.max(...deltas) < 0;
    expect(item.answer.includes("반드시 더 작다")).toBe(forced);
    if (!forced) expect(Math.max(...deltas)).toBeGreaterThan(0);
  },
};

describe("중3 다항식·삼각비·통계 심화하 서술형", () => {
  const middle3 = getConceptBlankCoreGradeBank("중3");
  const core = new Map(
    (["초5", "중1", "중2", "중3"] as const).flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (c) => [c.id, c] as const,
      ),
    ),
  );
  const stems = new Set<string>();

  for (const author of m3WrittenPhase2SixthFamilies) {
    it(`checks every bounded variant of ${author.id}`, async () => {
      const family = createReasoningFamily(author);
      const targets = m3WrittenPhase2SixthTargets[family.id];
      expect(
        new Set(author.cases.map((entry) => entry.branch)).size,
      ).toBeGreaterThan(1);
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets)
        expect(
          middle3.concepts
            .find((c) => c.id === id)
            ?.section.split("::")
            .at(-1),
        ).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(core.has(id)).toBe(true);
        expect(targets).not.toContain(id);
        expect(core.get(id)?.section.split("::").at(-1)).not.toBe(
          author.section,
        );
      }
      expect(family.paramDomain.kind).toBe("finite");
      const count = author.cases.length;
      for (let index = 0; index < count; index++) {
        const item = family.generate(0, index);
        expect(family.generate(count, index)).toEqual(item);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        independent[family.id](item);
        const stem = normalizeTaskText(item.content);
        expect(stems.has(stem)).toBe(false);
        stems.add(stem);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(2 * (rubric.criteria.length - 1) + 1);
        for (const [rank, criterion] of rubric.criteria.entries()) {
          expect(item.solution).toContain(criterion.expected);
          if (criterion.role === "method") {
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward.fromFactKeys).toHaveLength(rank);
            expect(criterion.scoring.full).toBe(criterion.expected);
          } else {
            expect(criterion.points).toBe(1);
            expect(criterion.expected).toBe(item.answer);
          }
        }
        const altered = structuredClone(rubric);
        altered.criteria[0].scoring.partial[0].condition = "답만 적었다.";
        expect(family.verify({ ...item, rubric: altered }).valid).toBe(false);
        for (const body of [
          item.content,
          item.answer,
          item.solution ?? "",
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
        ]) {
          for (const token of math(body))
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
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          expect(labelTexts(rendered.svg).sort()).toEqual([
            "A",
            "B",
            "C",
            "D",
            "H",
          ]);
        }
      }
    });
  }
});
