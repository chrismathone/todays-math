import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_INSCRIBED_ARC_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3InscribedArcStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "inscribed-arc-teacher",
      role: "director",
      approvalStatus: "approved",
      menus: ["bank"],
      branchRole: "teacher",
      branchId: "local-test",
    },
  }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw Error("Exam study must not access a database");
      },
    },
  ),
}));

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("NEXTAUTH_URL", "");
});
afterEach(() => vi.unstubAllEnvs());

const course = "중3";
const section = "원주각";
const format = "객관식";
const [remainingArc, exteriorBisector] = M3_INSCRIBED_ARC_STRATEGIES_MCQ;

function practiceRequest(body: unknown, print = false) {
  return new Request(
    `http://localhost/api/exam/practice${print ? "/resolve" : ""}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify(body),
    },
  );
}

describe("J30603 inscribed arc strategies", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== remainingArc.id && family.id !== exteriorBisector.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화중",
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    };
    const current = await generateExamStudy(request, { families });
    const previous = await generateExamStudy(request, {
      families: oldFamilies,
    });
    expect(current.questions).toHaveLength(4);
    expect(current).toEqual(previous);
  }, 45_000);

  it("balances ten directly selected items and pins the print recipe", async () => {
    const difficulty = "심화중";
    const catalog = await GET(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (f) =>
          f.unitSections.includes(section) &&
          f.formats.includes(format) &&
          (!f.difficulties.length || f.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const oldResponse = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: familyIds.filter(
          (id) => id !== remainingArc.id && id !== exteriorBisector.id,
        ),
        seed: 18,
        count: 10,
        maxPerFamily: 4,
      }),
    );
    expect(oldResponse.status).toBe(200);
    const { data: oldSheet }: { data: ExamStudyGeneration } =
      await oldResponse.json();
    expect(oldSheet.deliveredCount).toBe(4);
    const oldPrint = await resolve(
      practiceRequest(
        { recipe: oldSheet.recipe, expectedDigest: oldSheet.digest },
        true,
      ),
    );
    expect(oldPrint.status).toBe(200);
    expect(await oldPrint.json()).toEqual({
      data: { digest: oldSheet.digest, deliveredCount: 4 },
    });
    for (const [seed, balanced] of [
      [1, true],
      [18, true],
      [18, false],
      [79, true],
      [302, true],
    ] as const) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          ...(balanced ? { preferDistinctFamilies: true } : {}),
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [
        remainingArc.id,
        exteriorBisector.id,
        "legacy:mid:3-2|원주각|132X",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === remainingArc.id ||
          item.familyId === exteriorBisector.id
        ) {
          expect(item.figureSpec?.version).toBe(2);
          expect(item.figureSvg).toContain("<svg");
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [remainingArc, exteriorBisector]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          const problem = { ...studyProblem(item), topic: section };
          const question = renderToStaticMarkup(
            createElement(ProblemBody, {
              problem,
              options,
            }),
          );
          const solution = renderToStaticMarkup(
            createElement(AnswerSolution, {
              problem,
              number: 1,
              options,
            }),
          );
          expect(question).toContain('data-choice-layout="2x3"');
          expect(question).toContain("data-figure-svg");
          for (const mark of CHOICE_MARKS) expect(question).toContain(mark);
          expect(question).toContain('class="katex"');
          expect(solution).toContain('data-answer-solution="1"');
          expect(solution).toContain(item.answer);
          expect(solution.match(/<br\s*\/?\s*>/g)?.length).toBeGreaterThan(2);
          expect(solution).toContain('class="katex"');
        }
      }
      if (seed === 1 || seed === 18 || seed === 79) {
        const printed = await resolve(
          practiceRequest(
            { recipe: sheet.recipe, expectedDigest: sheet.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: sheet.digest, deliveredCount: 10 },
        });
      }
    }
  }, 60_000);

  it("measures the actual arc and verifies the long-arc condition with a second placement", () => {
    for (let i = 0; i < 160; i++) {
      const item = remainingArc.generate(i * 97, i % 17);
      const [base, inscribed, perimeter] = [
        "base",
        "inscribed",
        "perimeter",
      ].map((key) => Number(item.parameters[key]));
      const start = onCircle(0);
      const firstGap = 2 * (90 - base);
      const last = 360 - 2 * inscribed;
      const endpoint = onCircle(last);
      function measure(first: number) {
        const middle = onCircle(first);
        expect(angleBetween(start, [0, 0], middle)).toBeCloseTo(base, 8);
        expect(angleBetween(middle, start, endpoint)).toBeCloseTo(inscribed, 8);
        return (perimeter * degree(middle, endpoint)) / 360;
      }
      // Both placements preserve the observed angles and order. Only the
      // first leaves C on the longer AB arc.
      const expected = measure(firstGap);
      const alternative = measure(360 - firstGap);
      expect(alternative).not.toBeCloseTo(expected, 8);
      checkChoices(remainingArc, item, Math.round(expected), false);
    }
  });

  it("recovers the exterior and chord directions on an independently reconstructed circle", () => {
    for (let i = 0; i < 160; i++) {
      const item = exteriorBisector.generate(i * 127, i % 19);
      const [atB, atD, chord] = ["atB", "atD", "chord"].map((key) =>
        Number(item.parameters[key]),
      );
      const a = onCircle(0);
      const b = onCircle(2 * atD);
      const c = onCircle(360 - 2 * atB);
      const d = onCircle(360 - 2 * atB + 2 * chord);
      expect(angleBetween(b, a, c)).toBeCloseTo(atB, 8);
      expect(angleBetween(d, a, b)).toBeCloseTo(atD, 8);
      expect(angleBetween(b, c, d)).toBeCloseTo(chord, 8);
      const ac = diff(c, a);
      const ax = diff(a, b);
      const mid =
        Math.atan2(ac[1], ac[0]) + Math.atan2(cross(ac, ax), dot(ac, ax)) / 2;
      const towardC = Math.sign(cross([Math.cos(mid), Math.sin(mid)], ac));
      const notBisected = mid + (towardC * 3 * Math.PI) / 180;
      const ad = diff(d, a);
      const rayAngle = (radians: number) => {
        const ap: Point = [Math.cos(radians), Math.sin(radians)];
        return Math.abs(
          (Math.atan2(cross(ad, ap), dot(ad, ap)) * 180) / Math.PI,
        );
      };
      const expected = rayAngle(mid);
      expect(rayAngle(notBisected)).toBeCloseTo(expected - 3, 8);
      checkChoices(exteriorBisector, item, Math.round(expected), true);
    }
  });

  it("keeps the exact circle order, exterior extension, and bisector in strict SVG", async () => {
    const first = remainingArc.generate(18, 0);
    const second = exteriorBisector.generate(18, 0);
    for (const [item, names, segments, circles] of [
      [first, "ABCDO", 4, 6],
      [second, "ABCDPX", 7, 1],
    ] as const) {
      const figure = item.figureSpec as unknown as Diagram;
      const positions = ["A", "B", "C", "D"].map((name) => {
        const radial = diff(point(figure, name), point(figure, "O"));
        expect(Math.hypot(...radial)).toBeCloseTo(
          figure.circles.disk.radius,
          8,
        );
        return (
          (Math.atan2(-radial[1], radial[0]) + 2 * Math.PI) % (2 * Math.PI)
        );
      });
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(new Set(positions).size).toBe(4);
      const svg = await renderFigureSpec(item.figureSpec, { strict: true });
      expect(svg.ok).toBe(true);
      if (!svg.ok) throw new Error(svg.error);
      expect(svg.droppedDimensions).toBeUndefined();
      expect(svg.svg).toContain("<svg");
      expect(svg.svg).not.toContain("NaN");
      expect([...svg.svg.matchAll(/<line /g)]).toHaveLength(segments);
      expect([...svg.svg.matchAll(/<circle /g)]).toHaveLength(circles);
      const labels = svgLabels(svg.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual([...names]);
      expect(labels.every(({ typeset }) => typeset)).toBe(true);
      expect(labels.map(({ text }) => toTex(text))).toEqual(
        labels.map(({ text }) => `\\mathrm{${text}}`),
      );
      expect(item.solution).toMatch(
        /\\overset\{\\frown\}\{\\mathrm\{[A-Z]+\}\}/,
      );
      expect(item.solution).toMatch(/\\overline\{\\mathrm\{[A-Z]+\}\}/);
    }
    const firstFigure = first.figureSpec as unknown as Diagram;
    const [start, middle, end] = ["A", "B", "C"].map((name) =>
      point(firstFigure, name),
    );
    expect(degree(start, middle)).toBeLessThan(180);
    expect(degree(start, end)).toBeGreaterThan(180);
    const secondFigure = second.figureSpec as unknown as Diagram;
    const [A, B, C, D, X, P] = [..."ABCDXP"].map((name) =>
      point(secondFigure, name),
    );
    expect(cross(diff(A, B), diff(X, A))).toBe(0);
    expect(dot(diff(A, B), diff(X, A))).toBeGreaterThan(0);
    expect(angleBetween(A, C, P)).toBeGreaterThan(0);
    expect(angleBetween(A, X, P)).toBeCloseTo(angleBetween(A, P, C), 7);
    expect(angleBetween(A, X, P) + angleBetween(A, P, C)).toBeCloseTo(
      angleBetween(A, X, C),
      7,
    );
    expect(angleBetween(A, C, D)).toBeLessThan(angleBetween(A, C, P));
  });
});

type Point = [number, number];
type Diagram = {
  points: Record<string, Point | { x: number; y: number }>;
  circles: { disk: { radius: number } };
};
function point(figure: Diagram, name: string): Point {
  const value = figure.points[name];
  return Array.isArray(value) ? value : [value.x, value.y];
}
const diff = ([x, y]: Point, [a, b]: Point): Point => [x - a, y - b];
const dot = ([x, y]: Point, [a, b]: Point) => x * a + y * b;
const cross = ([x, y]: Point, [a, b]: Point) => x * b - y * a;
const onCircle = (degrees: number): Point => [
  Math.cos((degrees * Math.PI) / 180),
  -Math.sin((degrees * Math.PI) / 180),
];

function angleBetween(origin: Point, a: Point, b: Point) {
  const u = diff(a, origin);
  const v = diff(b, origin);
  return Math.abs((180 * Math.atan2(cross(u, v), dot(u, v))) / Math.PI);
}

function degree(start: Point, end: Point) {
  const theta =
    (-Math.atan2(cross(start, end), dot(start, end)) * 180) / Math.PI;
  return (theta + 360) % 360;
}

function checkChoices(
  family: typeof remainingArc,
  item: ReturnType<typeof remainingArc.generate>,
  expected: number,
  degrees: boolean,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  const format = degrees ? /^\$(\d+)\^\\circ\$$/ : /^\$(\d+)\$$/;
  const values = parseProblemContent(item.content).choices.map((choice) =>
    Number(format.exec(choice)?.[1]),
  );
  expect(values).toHaveLength(5);
  expect(values.every(Number.isSafeInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  for (const mark of CHOICE_MARKS)
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
  for (const span of findMathSpans(item.content + "\n" + item.solution))
    expect(() =>
      katex.renderToString(span.value, { strict: "error" }),
    ).not.toThrow();
}
