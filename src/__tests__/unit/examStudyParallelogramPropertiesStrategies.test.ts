import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2ParallelogramPropertiesStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "parallelogram-properties-teacher",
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

const course = "중2";
const section = "평행사변형의 성질";
const format = "객관식";
const [areaRatio, outsideAngles] = M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ;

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

type Point = [number, number];
type Figure = {
  points: Record<string, Point | { x: number; y: number }>;
};

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1];
const det = (p: Point, q: Point) => p[0] * q[1] - p[1] * q[0];
const distance = (p: Point, q: Point) => Math.hypot(...sub(p, q));
function polygonArea(...points: Point[]) {
  return (
    Math.abs(
      points.reduce(
        (area, point, i) => area + det(point, points[(i + 1) % points.length]),
        0,
      ),
    ) / 2
  );
}

function measure(p: Point, v: Point, q: Point) {
  const a = sub(p, v);
  const b = sub(q, v);
  return (Math.atan2(Math.abs(det(a, b)), dot(a, b)) * 180) / Math.PI;
}

function polar(length: number, degrees: number): Point {
  const t = (degrees * Math.PI) / 180;
  return [length * Math.cos(t), length * Math.sin(t)];
}

describe("J20505 middle-advanced parallelogram properties", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== areaRatio.id && family.id !== outsideAngles.id,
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
  });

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
          !isLaterStudyBook(f.id) &&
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
          (id) => id !== areaRatio.id && id !== outsideAngles.id,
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
        areaRatio.id,
        outsideAngles.id,
        "mcq:중2:parallelogram-triangle-perimeters",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === areaRatio.id ||
          item.familyId === outsideAngles.id
        ) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [areaRatio, outsideAngles]) {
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
          expect(question).toContain("<svg");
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
  }, 30_000);

  it("independently computes the four cell areas and removes a cut's parallelism", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(areaRatio, seed);
      const { lowerLeft, lowerRight, upperRight } = item.parameters as Record<
        string,
        number
      >;
      const width = lowerLeft + lowerRight;
      const h = upperRight / lowerRight;
      const A: Point = [0, 0];
      const B: Point = [width, 0];
      const H: Point = [0, 1];
      const F: Point = [width, 1];
      const E: Point = [lowerLeft, 0];
      const P: Point = [lowerLeft, 1];
      const C: Point = [width, h + 1];
      const D: Point = [0, h + 1];
      const G: Point = [lowerLeft, h + 1];
      const shear = ([x, y]: Point): Point => [x + 3 * y, y];
      const areas = [
        [A, E, P, H],
        [E, B, F, P],
        [P, F, C, G],
        [H, P, G, D],
      ].map((polygon) => polygonArea(...polygon.map(shear)));
      [lowerLeft, lowerRight, upperRight, correct].forEach((n, i) =>
        expect(areas[i]).toBeCloseTo(n, 8),
      );
      expect(values.filter((n) => Math.abs(n - areas[3]) < 1e-8)).toEqual([
        correct,
      ]);

      // Tilt EG and adjust the top height to keep all three given areas.
      const taller = h + 0.25;
      const delta = (lowerRight - upperRight / taller) / (1 + taller);
      const movedE: Point = [lowerLeft - delta, 0];
      const movedP: Point = [lowerLeft + delta, 1];
      const movedG: Point = [
        lowerLeft + delta + 2 * delta * taller,
        1 + taller,
      ];
      const movedC: Point = [width, 1 + taller];
      const movedD: Point = [0, 1 + taller];
      expect(movedE[0]).toBeGreaterThan(0);
      expect(movedG[0]).toBeLessThan(width);
      expect(det(sub(movedP, movedE), sub(movedG, movedP))).toBeCloseTo(0, 8);
      expect(det(sub(movedG, movedE), sub(movedD, A))).not.toBeCloseTo(0, 6);
      expect(polygonArea(A, movedE, movedP, H)).toBeCloseTo(lowerLeft, 8);
      expect(polygonArea(movedE, B, F, movedP)).toBeCloseTo(lowerRight, 8);
      expect(polygonArea(movedP, F, movedC, movedG)).toBeCloseTo(upperRight, 8);
      expect(polygonArea(H, movedP, movedG, movedD)).not.toBeCloseTo(
        correct,
        6,
      );
    }
  });

  it("independently checks SSS by constructing the triangles and removes the decisive conditions", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(outsideAngles, seed);
      const { first, second } = item.parameters as Record<string, number>;
      const B: Point = [0, 0];
      const A: Point = [6, 0];
      const E = polar(6, -first);
      const model = (atA: number) => {
        const atB = 180 - atA;
        const C = polar(4, atB);
        const F = polar(4, atB + second);
        const D: Point = [A[0] + C[0], C[1]];
        return {
          C,
          D,
          F,
          ac: distance(A, C),
          ef: distance(E, F),
          freeAngle: 360 - (first + atB + second),
        };
      };
      const valid = (n: number) => {
        const { ac, ef, freeAngle } = model(n);
        return freeAngle > 0 && freeAngle < 180 && Math.abs(ac - ef) < 1e-8;
      };
      const expected = model(correct);
      expect(values.filter(valid)).toEqual([correct]);
      expect(distance(A, B)).toBeCloseTo(distance(E, B), 8);
      expect(distance(B, expected.C)).toBeCloseTo(distance(B, expected.F), 8);
      expect(measure(E, B, A)).toBeCloseTo(first, 8);
      expect(measure(expected.C, B, expected.F)).toBeCloseTo(second, 8);
      expect(measure(E, B, expected.F)).toBeCloseTo(expected.freeAngle, 8);
      expect(measure(expected.D, A, B)).toBeCloseTo(correct, 8);

      // With no equality of the third sides, the interior angle can change.
      const different = model(correct + 1);
      expect(measure(different.C, B, different.F)).toBeCloseTo(second, 8);
      expect(distance(B, different.C)).toBeCloseTo(distance(B, different.F), 8);
      expect(different.ac).not.toBeCloseTo(different.ef, 5);
      expect(measure(different.D, A, B)).not.toBeCloseTo(correct, 5);

      // With no parallelogram condition, move D without changing ABC or EBF.
      const changedD: Point = [expected.D[0], expected.D[1] + 1];
      expect(det(sub(changedD, A), sub(expected.C, B))).not.toBeCloseTo(0, 5);
      expect(measure(changedD, A, B)).not.toBeCloseTo(correct, 5);
    }
  });

  it("checks actual figure relations and upright labels in strict rendered SVG", async () => {
    for (const family of [areaRatio, outsideAngles]) {
      const item = family.generate(18, 0);
      const spec = item.figureSpec as unknown as Figure;
      const point = (name: string): Point => {
        const value = spec.points[name];
        return Array.isArray(value) ? value : [value.x, value.y];
      };
      const A = point("A"),
        B = point("B"),
        C = point("C"),
        D = point("D");
      expect(sub(B, A)[0]).toBeCloseTo(sub(C, D)[0], 8);
      expect(sub(B, A)[1]).toBeCloseTo(sub(C, D)[1], 8);
      expect(sub(D, A)[0]).toBeCloseTo(sub(C, B)[0], 8);
      expect(sub(D, A)[1]).toBeCloseTo(sub(C, B)[1], 8);
      if (family === areaRatio) {
        const E = point("E"),
          F = point("F"),
          G = point("G"),
          H = point("H"),
          P = point("P");
        for (const [u, p, v] of [
          [A, E, B],
          [B, F, C],
          [C, G, D],
          [D, H, A],
        ]) {
          expect(distance(u, p) + distance(p, v)).toBeCloseTo(
            distance(u, v),
            8,
          );
        }
        expect(det(sub(G, E), sub(D, A))).toBeCloseTo(0, 8);
        expect(det(sub(F, H), sub(B, A))).toBeCloseTo(0, 8);
        expect(distance(E, P) + distance(P, G)).toBeCloseTo(distance(E, G), 8);
        expect(distance(H, P) + distance(P, F)).toBeCloseTo(distance(H, F), 8);
        expect(polygonArea(A, E, P, H) / polygonArea(E, B, F, P)).toBeCloseTo(
          polygonArea(H, P, G, D) / polygonArea(P, F, C, G),
          8,
        );
      } else {
        const E = point("E"),
          F = point("F");
        expect(
          det(sub(B, A), sub(E, A)) * det(sub(B, A), sub(C, A)),
        ).toBeLessThan(0);
        expect(
          det(sub(C, B), sub(F, B)) * det(sub(C, B), sub(A, B)),
        ).toBeLessThan(0);
        expect(distance(A, B)).toBeCloseTo(distance(B, E), 8);
        expect(distance(B, C)).toBeCloseTo(distance(B, F), 8);
        expect(distance(A, C)).toBeCloseTo(distance(E, F), 8);
        expect(
          measure(E, B, F) +
            measure(A, B, E) +
            measure(A, B, C) +
            measure(C, B, F),
        ).toBeCloseTo(360, 8);
      }

      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      const labels = svgLabels(rendered.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual([
        ...(family === areaRatio ? "ABCDEFGHP" : "ABCDEF"),
      ]);
      expect(
        labels.every(
          ({ text, typeset }) =>
            typeset && toTex(text) === "\\mathrm{" + text + "}",
        ),
      ).toBe(true);
      expect(rendered.svg.match(/<line /g)).toHaveLength(
        family === areaRatio ? 6 : 8,
      );
      expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
      expect(
        family.verify({
          ...item,
          figureSpec: { ...item.figureSpec, labels: { A: "Z" } },
        }).valid,
      ).toBe(false);
    }
  });
});

function checkOptions(
  family: (typeof M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ)[number],
  seed: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const item = family.generate(seed, seed % 9);
  const { choices } = parseProblemContent(item.content);
  const values = choices.map((choice) =>
    Number(/^\$(\d+)(?:\\,\\mathrm\{cm\}\^2|\^\\circ)\$$/.exec(choice)?.[1]),
  );
  const correct =
    values[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
  expect(values.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
  expect(new Set(values).size).toBe(5);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution.split("\n\n")).toHaveLength(3);
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution).toContain(
    family === areaRatio
      ? "\\overline{\\mathrm{HP}}"
      : "\\overline{\\mathrm{AB}}",
  );
  expect(item.content + item.solution).not.toMatch(/\\overline\{[A-Z]/);
  for (const { value, type } of findMathSpans(
    item.content + "\n" + item.solution,
  )) {
    katex.renderToString(value, {
      strict: "error",
      displayMode: type === "display",
    });
  }
  return { item, values, correct };
}
