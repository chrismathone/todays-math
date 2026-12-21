// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2SeventhFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Seventh";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const [polygon, triangle, sector] = m1WrittenPhase2SeventhFamilies.map(
  createReasoningFamily,
);
const tex = String.raw;

function drafts(
  family: ReturnType<typeof createReasoningFamily>,
  size: number,
) {
  expect(family.paramDomain).toMatchObject({ kind: "finite", size });
  const entries = Array.from({ length: size }, (_, index) =>
    family.generate(0, index),
  );
  expect(new Set(entries.map(({ content }) => content)).size).toBe(size);
  return entries;
}

describe("Middle 1 advanced-low plane geometry written questions", () => {
  it("finds every optimal polygon marking by checking which whole diagonals were drawn", () => {
    for (const draft of drafts(polygon, 20)) {
      const [n, allowance] = [...draft.content.matchAll(/\$(\d+)\$/g)].map(
        ([, value]) => Number(value),
      );
      const diagonals: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 2; j < n; j++) {
          if (i !== 0 || j !== n - 1) diagonals.push([i, j]);
        }
      }
      const sizes = Array<number>(n + 1).fill(0);
      function inspect(selected: Set<number>, vertex: number) {
        if (vertex === n) {
          const drawn = diagonals.filter(
            ([a, b]) => selected.has(a) || selected.has(b),
          );
          if (drawn.length >= diagonals.length - allowance)
            sizes[selected.size]++;
          return;
        }
        inspect(selected, vertex + 1);
        selected.add(vertex);
        inspect(selected, vertex + 1);
        selected.delete(vertex);
      }
      inspect(new Set(), 0);
      const minimum = sizes.findIndex(Boolean);
      expect(draft.answer).toContain(`최소 $${minimum}$개의`);
      expect(draft.answer).toContain(`표시는 $${sizes[minimum]}$가지`);
      expect(draft.figureSpec).toBeNull();
    }
  });

  it("measures all three given angles and the answer in every strict triangle SVG", async () => {
    for (const draft of drafts(triangle, 48)) {
      await verifyTriangle(draft);
    }
  }, 30_000);

  it("recomputes both cut perimeters and the ratio from the printed sector givens", () => {
    const winners = new Set<string>();
    for (const draft of drafts(sector, 20)) {
      const [, radiusText, angleText] = draft.content.match(
        /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$, 중심각의 크기가 \$(\d+)\^\\circ\$/,
      )!;
      const [, innerText, lineText, arcText, winner] = draft.answer.match(
        /나 방법의 반지름의 길이는 \$(\d+)\\,\\mathrm\{cm\}\$이고, 둘레의 합이 늘어나는 길이는 가 방법에서 \$(\d+)\\,\\mathrm\{cm\}\$, 나 방법에서 \$(\d+)\\pi\\,\\mathrm\{cm\}\$이다\. (가|나)/,
      )!;
      const [radius, angle, inner, lineExtra, arcExtra] = [
        radiusText,
        angleText,
        innerText,
        lineText,
        arcText,
      ].map(Number);
      const portion = angle / 360;
      const originalArea = Math.PI * radius ** 2 * portion;
      const innerArea = Math.PI * inner ** 2 * portion;
      expect((originalArea - innerArea) / innerArea).toBeCloseTo(3);
      const outerArc = 2 * Math.PI * radius * portion;
      const innerArc = 2 * Math.PI * inner * portion;
      const original = 2 * radius + outerArc;
      const wedgePieces =
        2 * radius + outerArc / 4 + (2 * radius + (outerArc * 3) / 4);
      const ringPieces =
        2 * inner + innerArc + (2 * (radius - inner) + innerArc + outerArc);
      expect(wedgePieces - original).toBeCloseTo(lineExtra);
      expect(ringPieces - original).toBeCloseTo(arcExtra * Math.PI);
      expect(winner).toBe(wedgePieces < ringPieces ? "가" : "나");
      winners.add(winner);
      expect(draft.figureSpec).toBeNull();
    }
    expect(winners).toEqual(new Set(["가", "나"]));
  });

  it("runs the native verifier and preserves partial credit and carry-forward across every case", () => {
    for (const [family, size] of [
      [polygon, 20],
      [triangle, 48],
      [sector, 20],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.difficulties).toEqual(["심화하"]);
      expect(family.formats).toEqual(["서술형"]);
      for (const draft of drafts(family, size)) {
        // Generation checks strict KaTeX in the prompt, proof and all rubric text.
        expect(family.verify(draft)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        if (draft.rubric?.revision !== 2) throw Error("Missing native rubric");
        expect(draft.rubric.totalPoints).toBe(7);
        expect(draft.rubric.criteria.map(({ points }) => points)).toEqual([
          2, 2, 2, 1,
        ]);
        const methods = draft.rubric.criteria.slice(0, 3);
        for (const [index, criterion] of methods.entries()) {
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.any(String) },
          ]);
          expect(criterion.scoring.partial[0].condition).not.toBe(
            criterion.scoring.full,
          );
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: methods.slice(0, index).map(({ factKey }) => factKey),
          });
        }
        const rubric = structuredClone(draft.rubric);
        rubric.criteria[1].scoring.partial[0].condition =
          rubric.criteria[1].errors[0];
        expect(family.verify({ ...draft, rubric }).valid).toBe(false);
        expect(
          family.verify({ ...draft, content: draft.content + " 값이 바뀐다." })
            .valid,
        ).toBe(false);
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
      }
    }
  });
});

type Point = [number, number];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function measuredAngle(a: Point, vertex: Point, b: Point) {
  // Recover the angle from three side lengths measured on the SVG.
  const left = distance(a, vertex);
  const right = distance(b, vertex);
  const cos =
    (left ** 2 + right ** 2 - distance(a, b) ** 2) / (2 * left * right);
  return (Math.acos(cos) * 180) / Math.PI;
}

async function verifyTriangle(draft: ExamStudyDraft) {
  const file = await renderFigureSpec(draft.figureSpec, { strict: true });
  if (!file.ok) throw Error(file.error);
  expect(file.droppedDimensions ?? []).toEqual([]);
  const points = new Map(
    [
      ...file.svg.matchAll(
        /data-label="([^"]+)"[^>]*data-px="([^"]+)" data-py="([^"]+)"[^>]*>[^\n]*?data-c="([^"]+)"/g,
      ),
    ].map(([, label, x, y, code]) => {
      expect(String.fromCodePoint(parseInt(code, 16))).toBe(label);
      return [label, [Number(x), Number(y)] as Point];
    }),
  );
  expect([...points.keys()].sort()).toEqual(["A", "B", "C", "D", "E", "P"]);
  const [a, b, c, d, e, p] = ["A", "B", "C", "D", "E", "P"].map((label) =>
    points.get(label)!,
  );
  const dots = [
    ...file.svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" /g),
  ].map(([, x, y]) => [Number(x), Number(y)]);
  expect(dots).toHaveLength(6);
  for (const point of points.values()) expect(dots).toContainEqual(point);
  const segments = [
    ...file.svg.matchAll(
      /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" /g,
    ),
  ].map(([, x1, y1, x2, y2]) => [
    [Number(x1), Number(y1)],
    [Number(x2), Number(y2)],
  ]);
  expect(segments).toEqual([
    [a, b],
    [b, c],
    [c, a],
    [a, d],
    [b, e],
  ]);
  for (const [start, middle, end] of [
    [b, d, c],
    [a, e, c],
    [a, p, d],
    [b, p, e],
  ]) {
    expect(distance(start, middle)).toBeGreaterThan(0);
    expect(distance(middle, end)).toBeGreaterThan(0);
    expect(distance(start, middle) + distance(middle, end)).toBeCloseTo(
      distance(start, end),
      2,
    );
  }
  const givens = [...draft.content.matchAll(/=(\d+)\^\\circ/g)].map(
    ([, value]) => Number(value),
  );
  const measuredGivens = draft.parameters.innerAngles
    ? [
        [a, c, b],
        [c, a, d],
        [c, b, e],
      ]
    : [
        [a, c, b],
        [a, d, c],
        [b, e, c],
      ];
  for (const [index, [start, vertex, end]] of measuredGivens.entries()) {
    expect(measuredAngle(start, vertex, end)).toBeCloseTo(givens[index], 1);
  }
  const measured = Math.round(measuredAngle(d, p, e));
  const angle = tex`$\angle\mathrm{DPE}=${measured}^\circ$`;
  const neighbor = Math.round(measuredAngle(e, p, a));
  expect(draft.answer).toBe(
    draft.parameters.innerAngles
      ? tex`${angle}이고 $\angle\mathrm{EPA}=${neighbor}^\circ$이다.`
      : angle,
  );
}
