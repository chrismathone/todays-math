// @vitest-environment node
import { expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2SixthFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Sixth";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const [seam, angles, congruence] = m1WrittenPhase2SixthFamilies.map(
  createReasoningFamily,
);
const numbersAfterEquals = (text: string) =>
  [...text.matchAll(/=(\d+)\$/g)].map(([, n]) => Number(n));
const degrees = (text: string) =>
  [...text.matchAll(/(\d+)\^\\circ/g)].map(([, n]) => Number(n));

function nativeRubric({ rubric }: ExamStudyDraft) {
  if (rubric?.revision !== 2)
    throw new Error("Expected the native partial-credit rubric");
  return rubric;
}

it("checks the plane intersection cases from possible placements on the printed seam", () => {
  const middleLetters = new Set<string>();
  for (let i = 0; i < 32; i++) {
    const draft = seam.generate(0, i);
    const [ap, aq, pq] = numbersAfterEquals(draft.content);
    // Place A at the intersection of the three planes and choose a direction
    // for AP. A point at distance AQ has exactly two positions on that line.
    const q = [aq, -aq].filter((position) => Math.abs(ap - position) === pq);
    expect(q).toHaveLength(1);
    const middle = q[0] < 0 ? "A" : q[0] < ap ? "Q" : "P";
    middleLetters.add(middle);
    expect(draft.answer).toContain(
      String.raw`직선 $\overleftrightarrow{\mathrm{PQ}}$`,
    );
    if (draft.parameters.ray) {
      expect(q[0]).toBeGreaterThan(0);
      expect(q[0]).toBeLessThan(ap);
      expect(draft.answer).toContain(
        String.raw`반직선 $\overrightarrow{\mathrm{PQ}}$만`,
      );
      expect(draft.answer).toContain(`거리는 $${ap}$이다.`);
    } else expect(draft.answer.endsWith("만나지 않는다.")).toBe(q[0] > 0);
    expect(nativeRubric(draft).criteria[1].scoring.full).toContain(
      draft.parameters.ray
        ? String.raw`$\mathrm{Q}$가 $\mathrm{P}$와 $\mathrm{A}$ 사이`
        : String.raw`$\mathrm{${middle}}$가 나머지 두 점 사이`,
    );
    expect(draft.figureSpec).toBeNull();
  }
  expect([...middleLetters].sort()).toEqual(["A", "P", "Q"]);
});

it("enumerates both signs of both unsigned angles and checks the classification in the rubric", () => {
  const solutionCounts = new Set<number>();
  for (let i = 0; i < 56; i++) {
    const draft = angles.generate(0, i);
    const [a, b] = degrees(draft.content);
    if (draft.parameters.awayFromRay) {
      const angle = Math.round(
        (Math.acos(Math.cos(((a + b) * Math.PI) / 180)) * 180) / Math.PI,
      );
      expect(a + b).toBeGreaterThan(180);
      expect(degrees(draft.answer)).toEqual([angle]);
      expect(draft.figureSpec).toBeNull();
      continue;
    }
    const kind = draft.content.match(/\$는 (예각|직각|둔각|평각)이다/)?.[1];
    const types = new Map<number, string>();
    for (const bSide of [-1, 1])
      for (const cSide of [-1, 1]) {
        const directed = Math.abs(a * bSide - b * cSide);
        const turn = Math.round(
          (Math.acos(Math.cos((directed * Math.PI) / 180)) * 180) / Math.PI,
        );
        types.set(
          turn,
          turn < 90
            ? "예각"
            : turn === 90
              ? "직각"
              : turn < 180
                ? "둔각"
                : "평각",
        );
      }
    const possible = [...types]
      .filter(([, type]) => type === kind)
      .map(([turn]) => turn)
      .sort((left, right) => left - right);
    solutionCounts.add(possible.length);
    expect(degrees(draft.answer)).toEqual(possible);
    for (const [turn, type] of types)
      expect(nativeRubric(draft).criteria[1].scoring.full).toContain(
        String.raw`$${turn}^\circ$는 ${type}`,
      );
    expect(draft.figureSpec).toBeNull();
  }
  expect([...solutionCounts].sort()).toEqual([1, 2]);
});

type Point = [number, number];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

async function verifyRenderedExample(draft: ExamStudyDraft) {
  const rendered = await renderFigureSpec(draft.figureSpec, { strict: true });
  if (!rendered.ok) throw new Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const svg = rendered.svg;
  const labels = [
    ...svg.matchAll(
      /data-label="([^"]+)"[^>]*data-px="([^"]+)" data-py="([^"]+)"[^>]*>[^\n]*?data-c="([^"]+)"/g,
    ),
  ];
  expect(labels.map(([, name]) => name).sort()).toEqual([
    "A",
    "B",
    "C",
    "D",
    "H",
  ]);
  const points = new Map(
    labels.map(([, name, x, y, glyph]) => {
      expect(String.fromCodePoint(parseInt(glyph, 16))).toBe(name);
      return [name, [Number(x), Number(y)] as Point];
    }),
  );
  const getPoint = (name: string) => points.get(name)!;
  const [a, b, c, d, h] = ["A", "B", "C", "D", "H"].map(getPoint);
  const dots = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" /g)].map(
    ([, x, y]) => [Number(x), Number(y)],
  );
  expect(dots).toHaveLength(5);
  for (const point of points.values()) expect(dots).toContainEqual(point);
  if (draft.parameters.perpendicularBisector) {
    const [ah, bh, half] = numbersAfterEquals(draft.content);
    const units = distance(c, h) / half;
    expect(distance(d, h) / units).toBeCloseTo(half);
    expect(distance(a, h) / units).toBeCloseTo(ah);
    expect(distance(b, h) / units).toBeCloseTo(bh);
    expect(a[0]).toBe(b[0]);
    expect(c[1]).toBe(d[1]);
    expect(h[0]).toBe(a[0]);
    expect(h[1]).toBe(c[1]);
    expect(distance(a, c)).toBeCloseTo(distance(a, d));
    expect(distance(b, c)).toBeCloseTo(distance(b, d));
    expect(draft.answer).toContain("SSS");
    expect(distance(a, b) / units).toBeCloseTo(ah + bh);
    return;
  }
  const lines = [
    ...svg.matchAll(
      /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" /g,
    ),
  ].map(([, x1, y1, x2, y2]) => [
    [+x1, +y1],
    [+x2, +y2],
  ]);
  expect(lines).toEqual([
    [a, d],
    [a, b],
    [b, c],
    [b, d],
    [b, h],
  ]);
  expect(a[1]).toBe(c[1]);
  expect(c[1]).toBe(h[1]);
  expect(h[1]).toBe(d[1]);
  expect(a[0]).toBeLessThan(c[0]);
  expect(c[0]).toBeLessThan(h[0]);
  expect(h[0]).toBeLessThan(d[0]);
  expect(b[0]).toBe(h[0]);
  expect(b[1]).toBeLessThan(h[1]);
  const rightMark = [
    ...svg.matchAll(
      /<path d="M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)" fill="none"/g,
    ),
  ];
  expect(rightMark).toHaveLength(1);
  const [x1, y1, x2, y2, x3, y3] = rightMark[0].slice(1).map(Number);
  expect([x1, y3]).toEqual(h);
  expect(y1).toBe(y2);
  expect(x2).toBe(x3);
  expect(x2 - x1).toBeGreaterThan(0);
  expect(x2 - x1).toBeCloseTo(y3 - y2);

  const [ac, bh, half] = numbersAfterEquals(draft.content);
  const scale = distance(a, c) / ac;
  expect(distance(b, h) / scale).toBeCloseTo(bh);
  expect(distance(c, h) / scale).toBeCloseTo(half);
  expect(distance(h, d) / scale).toBeCloseTo(half);
  expect(distance(b, c)).toBeCloseTo(distance(b, d));
  const perimeterABC = distance(a, b) + distance(b, c) + distance(c, a);
  const perimeterABD = distance(a, b) + distance(b, d) + distance(d, a);
  const difference = Math.round((perimeterABD - perimeterABC) / scale);
  expect(draft.answer).toContain(
    String.raw`$${difference}\,\mathrm{cm}$ 길므로`,
  );
  expect(nativeRubric(draft).criteria[2].scoring.full).toContain(
    `${half}+${half}=${difference}`,
  );
}

it("strictly renders every congruence diagram and checks its labels, segments, right angle and lengths", async () => {
  for (let i = 0; i < 36; i++)
    await verifyRenderedExample(congruence.generate(0, i));
}, 30_000);

it("verifies each answer and partial-credit rubric, including carry-forward and changed payloads", () => {
  const finite = [32, 56, 36];
  for (const [familyIndex, family] of [seam, angles, congruence].entries()) {
    expect(family.paramDomain).toMatchObject({
      kind: "finite",
      size: finite[familyIndex],
    });
    const seen = new Set<string>();
    for (let i = 0; i < finite[familyIndex]; i++) {
      const draft = family.generate(0, i);
      seen.add(draft.content);
      expect(family.verify(draft)).toMatchObject({
        valid: true,
        checks: ["independent-solution", "native-rubric"],
      });
      expect(draft.rubric).toMatchObject({
        revision: 2,
        totalPoints:
          familyIndex === 2 && !draft.parameters.perpendicularBisector ? 7 : 5,
      });
      const criteria = nativeRubric(draft).criteria;
      for (const [index, criterion] of criteria.slice(0, -1).entries()) {
        expect(criterion.scoring.partial).toEqual([
          { points: 1, condition: expect.any(String) },
        ]);
        expect(criterion.carryForward.fromFactKeys).toEqual(
          criteria.slice(0, index).map((item) => item.factKey),
        );
      }
      expect(criteria.at(-1)).toMatchObject({
        expected: draft.answer,
        role: "answer",
        points: 1,
      });
      if (i === 0) {
        expect(family.verify({ ...draft, answer: "0" }).valid).toBe(false);
        expect(family.verify({ ...draft, solution: "0" }).valid).toBe(false);
        expect(
          family.verify({
            ...draft,
            figureSpec: draft.figureSpec ? null : { version: 2 },
          }).valid,
        ).toBe(false);
        const rubric = structuredClone(nativeRubric(draft));
        rubric.criteria[0].scoring.full = "아무 근거도 필요하지 않다.";
        expect(family.verify({ ...draft, rubric }).valid).toBe(false);
      }
    }
    expect(seen.size).toBe(finite[familyIndex]);
  }
});
