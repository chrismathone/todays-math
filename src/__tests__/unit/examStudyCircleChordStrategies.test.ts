import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
import { M3_CIRCLE_CHORD_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3CircleChordStrategies";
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
      id: "circle-chord-teacher",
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
const section = "원과 현";
const format = "객관식";
const [altitude, areas] = M3_CIRCLE_CHORD_STRATEGIES_MCQ;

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
  points: Record<string, Point>;
  segments: Record<string, readonly string[]>;
  circles: Record<string, { radius: number }>;
};

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const det = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const distance = (p: Point, q: Point) => Math.hypot(...sub(p, q));
const midpoint = (p: Point, q: Point): Point => [
  (p[0] + q[0]) / 2,
  (p[1] + q[1]) / 2,
];

function circleIntersections(radius: number, foot: Point): [Point, Point] {
  const [x, y] = foot;
  const d = Math.hypot(x, y);
  const direction: Point = [-y / d, x / d];
  const projection = dot(foot, direction);
  const discriminant = projection ** 2 + radius ** 2 - dot(foot, foot);
  const t0 = -projection - Math.sqrt(discriminant);
  const t1 = -projection + Math.sqrt(discriminant);
  return [t0, t1].map((t): Point => [
    x + t * direction[0],
    y + t * direction[1],
  ]) as [Point, Point];
}

function triangleArea(p: Point, q: Point): number {
  return Math.abs(det(p, q)) / 2;
}

describe("J30601 middle-advanced circle chords", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== altitude.id && family.id !== areas.id,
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
          (id) => id !== altitude.id && id !== areas.id,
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
        altitude.id,
        areas.id,
        "mcq:중3:parallel-chords-radius",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === altitude.id || item.familyId === areas.id) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [altitude, areas]) {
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

  it("independently reconstructs the two chords and checks both decisive altitude conditions", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(altitude, seed);
      const { radius, mn, oh } = item.parameters as Record<string, number>;
      const left: Point = [-mn / 2, oh];
      const right: Point = [mn / 2, oh];
      const width = (mid: Point) =>
        distance(...circleIntersections(radius, mid));
      expect(width(left)).toBeCloseTo(correct, 8);
      expect(width(right)).toBeCloseTo(correct, 8);
      expect(values.filter((v) => Math.abs(v - width(left)) < 1e-8)).toEqual([
        correct,
      ]);

      // When the chords can be unequal, translating both feet along MN
      // keeps both given lengths (MN and OH).
      const movedLeft: Point = [left[0] - 1, oh];
      const movedRight: Point = [right[0] - 1, oh];
      expect(distance(movedLeft, movedRight)).toBe(mn);
      expect(movedLeft[1]).toBe(oh);
      expect(width(movedLeft)).not.toBeCloseTo(width(movedRight), 5);
      expect(width(movedLeft)).not.toBeCloseTo(correct, 5);

      // When the altitude is unknown, both feet may move together and
      // the resulting chords remain equal but have a different length.
      expect(width([left[0], oh - 1])).toBeCloseTo(
        width([right[0], oh - 1]),
        8,
      );
      expect(width([left[0], oh - 1])).not.toBeCloseTo(correct, 5);
      expect(
        distance(...circleIntersections(radius + 0.25, left)),
      ).not.toBeCloseTo(correct, 5);
    }
  });

  it("independently reconstructs both circle cuts and shows why the equal-length branch is excluded", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(areas, seed);
      const { ab, om } = item.parameters as Record<string, number>;
      const radius = Math.hypot(ab / 2, om);
      const targetArea = triangleArea(...circleIntersections(radius, [0, om]));
      const model = (height: number) => {
        const n: Point = [(3 * height) / 5, (-4 * height) / 5];
        const [c, d] = circleIntersections(radius, n);
        expect(distance(c, [0, 0])).toBeCloseTo(radius, 8);
        expect(distance(d, [0, 0])).toBeCloseTo(radius, 8);
        const chord = distance(c, d);
        return { chord, height, area: triangleArea(c, d), sum: chord + height };
      };

      const found = [];
      for (let height = 1; height < Math.floor(radius); height++) {
        const check = model(height);
        if (Math.abs(check.area - targetArea) < 1e-7) found.push(check);
      }
      expect(found).toHaveLength(2);
      const [equal, unequal] = found.sort((a, b) => a.height - b.height);
      expect(equal.chord).toBeCloseTo(ab, 8);
      expect(equal.sum).not.toBeCloseTo(correct, 5);
      expect(values).toContain(Math.round(equal.sum));
      expect(unequal.chord).not.toBeCloseTo(ab, 5);
      expect(unequal.sum).toBeCloseTo(correct, 8);
      expect(values.filter((n) => Math.abs(n - unequal.sum) < 1e-8)).toEqual([
        correct,
      ]);

      // Removing area equality admits another circle cut on the same
      // side whose chord still differs from AB.
      const changed = model(unequal.height + 0.5);
      expect(changed.chord).not.toBeCloseTo(ab, 5);
      expect(changed.area).not.toBeCloseTo(targetArea, 5);
      expect(changed.sum).not.toBeCloseTo(correct, 5);
    }
  });

  it("renders true chord geometry, right-angle marks and upright point labels", async () => {
    for (const family of [altitude, areas]) {
      const item = family.generate(18, 0);
      const spec = item.figureSpec as unknown as Figure;
      const { O, A, B, C, D, M, N, H } = spec.points;
      const r = spec.circles.disk.radius;
      for (const endpoint of [A, B, C, D]) {
        expect(distance(endpoint, O)).toBeCloseTo(r, 8);
      }
      expect(midpoint(A, B)[0]).toBeCloseTo(M[0], 8);
      expect(midpoint(A, B)[1]).toBeCloseTo(M[1], 8);
      expect(midpoint(C, D)[0]).toBeCloseTo(N[0], 8);
      expect(midpoint(C, D)[1]).toBeCloseTo(N[1], 8);
      expect(dot(sub(M, O), sub(B, A))).toBeCloseTo(0, 8);
      expect(dot(sub(N, O), sub(D, C))).toBeCloseTo(0, 8);
      expect(Math.abs(det(sub(B, A), sub(D, C)))).toBeGreaterThan(0);
      if (family === altitude) {
        expect(distance(A, B)).toBeCloseTo(distance(C, D), 8);
        expect(distance(M, H) + distance(H, N)).toBeCloseTo(distance(M, N), 8);
        expect(dot(sub(H, O), sub(N, M))).toBeCloseTo(0, 8);
        expect(spec.segments).toMatchObject({ OH: ["O", "H"], MN: ["M", "N"] });
      } else {
        expect(distance(A, B)).toBeGreaterThan(distance(C, D));
        expect(triangleArea(sub(A, O), sub(B, O))).toBeCloseTo(
          triangleArea(sub(C, O), sub(D, O)),
          8,
        );
      }

      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      const labels = svgLabels(rendered.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual([
        ...(family === altitude ? "ABCDHMNO" : "ABCDMNO"),
      ]);
      expect(
        labels.every(
          ({ text, typeset }) =>
            typeset && toTex(text) === "\\mathrm{" + text + "}",
        ),
      ).toBe(true);
      expect(rendered.svg.match(/<line /g)).toHaveLength(
        family === altitude ? 6 : 8,
      );
      expect(rendered.svg).toMatch(/<circle [^>]*r="\d{2,}(?:\.\d+)?"/);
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
  family: (typeof M3_CIRCLE_CHORD_STRATEGIES_MCQ)[number],
  seed: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const item = family.generate(seed, seed % 9);
  const { choices } = parseProblemContent(item.content);
  const values = choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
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
  expect(item.content).toContain("\\overline{\\mathrm{AB}}");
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
