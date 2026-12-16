import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import { CURRICULUM_UNITS } from "../../prisma/seed-data/units";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2SeventhFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Seventh";
import { m3WrittenPhase2SeventhTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Seventh/targets";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts } from "@/lib/figure/svgLabels";
import { buildUnitCodePrefixes } from "@/lib/problemCode";

type Point = readonly [number, number];

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const dot = ([a, b]: Point, [c, d]: Point) => a * c + b * d;
const subtract = ([a, b]: Point, [c, d]: Point): Point => [a - c, b - d];
const length = ([a, b]: Point) => Math.hypot(a, b);
const angleBetween = (a: Point, b: Point) =>
  (180 / Math.PI) *
  Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (length(a) * length(b)))));

function integers(content: string, pattern: RegExp) {
  return [...content.matchAll(pattern)].map((match) => Number(match[1]));
}

function checkChordDirections(item: ExamStudyDraft) {
  const [radius, centerDistance] = integers(item.content, /\$(\d+)\$/g);
  const centerO: Point = [0, 0];
  const centerS: Point = [centerDistance, 0];
  const x = centerDistance / 2;
  const intersection: Point = [x, Math.sqrt(radius ** 2 - x ** 2)];

  // Substituting P + tu in each circle equation gives roots 0 and
  // 2u·(center-P). Equate their absolute lengths using both possible signs.
  const v = subtract(centerO, intersection);
  const w = subtract(centerS, intersection);
  const axes: Point[] = [subtract(v, w), [v[0] + w[0], v[1] + w[1]]];
  const byDirection = Object.fromEntries(
    axes.map(([a, b]) => {
      const direction: Point = [-b, a];
      return [
        b === 0 ? "perpendicular" : "parallel",
        Math.round((2 * Math.abs(dot(v, direction))) / length(direction)),
      ];
    }),
  );
  expect(integers(item.answer, /\$(\d+)\$/g)).toEqual([
    byDirection.parallel,
    byDirection.perpendicular,
  ]);
  expect(item.answer).toContain("평행한 직선");
  expect(item.answer).toContain(String.raw`\overleftrightarrow{\mathrm{PQ}}`);

  const points = item.figureSpec?.points as Record<string, Point>;
  expect(Object.keys(points).sort()).toEqual(["O", "P", "Q", "S"]);
  for (const viewer of [points.P, points.Q]) {
    expect(length(subtract(viewer, points.O))).toBeCloseTo(95);
    expect(length(subtract(viewer, points.S))).toBeCloseTo(95);
  }
  expect(length(subtract(points.O, points.S)) / 95).toBeCloseTo(
    centerDistance / radius,
  );
}

function checkDiameterRay(item: ExamStudyDraft) {
  const [circumference] = integers(item.content, /\$(\d+)\$/g);
  const [central] = integers(item.content, /(\d+)\^\{\\circ\}\$/g);
  const longArc = circumference * (1 - central / 360);
  const position = (turn: number): Point => [
    Math.cos(radians(turn)),
    Math.sin(radians(turn)),
  ];
  const A = position(0);
  const B = position(360 - central);
  const read = (walk: number) => {
    const P = position((360 * walk) / circumference);
    const pa = subtract(A, P);
    const pb = subtract(B, P);
    const towardCenter: Point = [-P[0], -P[1]];
    const left = angleBetween(pa, towardCenter);
    const right = angleBetween(towardCenter, pb);
    return {
      inside:
        Math.abs(left + right - angleBetween(pa, pb)) < 1e-6 &&
        Math.min(left, right) > 1e-6,
      bisector: Math.abs(left - right) < 1e-6,
    };
  };
  const accepted = [];
  const bisectors = [];
  // The authored walks have endpoints at integer or half-integer units.
  for (let walk = 0.25; walk < longArc - 1e-6; walk += 0.25) {
    const result = read(walk);
    if (result.inside) accepted.push(walk);
    if (result.inside && result.bisector) bisectors.push(walk);
  }
  const match = item.answer.match(/\$([\d.]+)<x<([\d.]+)\$.*\$x=([\d.]+)\$/u);
  expect(match).not.toBeNull();
  const [lower, upper, middle] = match!.slice(1).map(Number);
  expect(accepted[0]).toBe(lower + 0.25);
  expect(accepted.at(-1)).toBe(upper - 0.25);
  expect(accepted).toHaveLength((upper - lower) * 4 - 1);
  expect(read(lower).inside).toBe(false);
  expect(read(upper).inside).toBe(false);
  expect(bisectors).toEqual([middle]);
}

function checkCrossingTangents(item: ExamStudyDraft) {
  const [alpha, beta, observed] = integers(
    item.content,
    /(\d+)\^\{\\circ\}\$/g,
  );
  // Put AB on the x-axis with A=(0,0) and B=(2,0). An observer on
  // its perpendicular bisector gives an isosceles triangle. Recover
  // the circle center by equating its distances to A and to that observer.
  const tangent = (reading: number, side: number): Point => {
    const h = side / Math.tan(radians(reading / 2));
    const centerY = (h ** 2 - 1) / (2 * h);
    return [centerY, -1];
  };
  const onFirst = tangent(alpha, 1);
  const expected = [1, -1].map((side) => {
    const angle = angleBetween(onFirst, tangent(beta, side));
    return Math.round(Math.min(angle, 180 - angle));
  });
  expect(integers(item.answer, /(\d+)\^\{\\circ\}\$/g)).toEqual(expected);
  expect(expected.filter((value) => value === observed)).toHaveLength(1);
  expect(
    item.answer.endsWith(
      expected[0] === observed ? "같은 쪽에 있다." : "반대쪽에 있다.",
    ),
  ).toBe(true);
}

const independentChecks = [
  checkChordDirections,
  checkDiameterRay,
  checkCrossingTangents,
];

const conceptBank = new Map(
  (["중1", "중2", "중3"] as const).flatMap((grade) =>
    getConceptBlankCoreGradeBank(grade).concepts.map(
      (concept) => [concept.id, concept] as const,
    ),
  ),
);
const lessonCodes = new Map(
  buildUnitCodePrefixes(CURRICULUM_UNITS).map((unit) => [
    [unit.grade, unit.chapter, unit.section].join("::"),
    unit.prefix,
  ]),
);

describe("중3 원의 성질 심화하 서술형", () => {
  m3WrittenPhase2SeventhFamilies.forEach((author, index) => {
    it(`verifies every finite variant of ${author.id}`, async () => {
      const family = createReasoningFamily(author);
      const targets = m3WrittenPhase2SeventhTargets[family.id];
      const code = ["J30601", "J30603", "J30604"][index];
      expect(family.paramDomain.kind).toBe("finite");
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets) {
        expect(lessonCodes.get(conceptBank.get(id)!.section)).toBe(code);
      }
      for (const id of author.prerequisites ?? []) {
        const prerequisiteCode = lessonCodes.get(conceptBank.get(id)!.section)!;
        expect(prerequisiteCode <= code).toBe(true);
        expect(targets).not.toContain(id);
        if (prerequisiteCode === code)
          expect(
            targets.every(
              (target) =>
                Number(id.split("-c")[1]) < Number(target.split("-c")[1]),
            ),
          ).toBe(true);
      }
      for (let variant = 0; variant < author.cases.length; variant++) {
        const item = family.generate(0, variant);
        expect(family.generate(author.cases.length, variant)).toEqual(item);
        expect(family.verify(item)).toMatchObject({ valid: true });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        independentChecks[index](item);

        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        expect(
          item.solution
            ?.split("\n")
            .every((line) => !/^\s*\d+[.)]/u.test(line)),
        ).toBe(true);
        for (const [rank, criterion] of rubric.criteria.entries()) {
          expect(item.solution).toContain(criterion.expected);
          if (criterion.role === "method") {
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward.fromFactKeys).toEqual(
              rubric.criteria.slice(0, rank).map((earlier) => earlier.factKey),
            );
          } else {
            expect(criterion.expected).toBe(item.answer);
          }
        }
        const altered = structuredClone(rubric);
        altered.criteria[1].carryForward.fromFactKeys = [];
        expect(family.verify({ ...item, rubric: altered }).valid).toBe(false);
        for (const body of [
          item.content,
          item.answer,
          item.solution ?? "",
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
        ]) {
          for (const match of body.matchAll(/\$([^$\n]+)\$/g)) {
            expect(() =>
              renderToString(match[1], { strict: "error", throwOnError: true }),
            ).not.toThrow();
          }
        }
        if (item.figureSpec) {
          expect(code).toBe("J30601");
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          const rendered = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!rendered.ok)
            throw Error(`variant ${variant}: ${rendered.error}`);
          expect(rendered.droppedDimensions ?? []).toEqual([]);
          expect(labelTexts(rendered.svg).sort()).toEqual(["O", "P", "Q", "S"]);
        } else {
          expect(code).not.toBe("J30601");
        }
      }
    });
  });
});
