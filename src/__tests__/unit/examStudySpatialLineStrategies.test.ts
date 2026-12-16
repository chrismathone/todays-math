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
import { M1_SPATIAL_LINE_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1SpatialLineStrategies";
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
      id: "spatial-lines-teacher",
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

const course = "중1";
const section = "두 직선의 위치 관계";
const format = "객관식";
const [folded, layers] = M1_SPATIAL_LINE_STRATEGIES_MCQ;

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
type Point3 = [number, number, number];
type Figure = {
  points: Record<string, Point | { x: number; y: number }>;
  segments: Record<string, [string, string] | { points: [string, string] }>;
};

const sub = (a: Point3, b: Point3): Point3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const cross = (a: Point3, b: Point3): Point3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function coplanar(a: Point3, b: Point3, c: Point3, d: Point3) {
  const normal = cross(sub(b, a), sub(d, c));
  const delta = sub(c, a);
  return normal.reduce((sum, value, i) => sum + value * delta[i], 0) === 0;
}

function side(p: Point, a: Point, b: Point) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function crosses(a: Point, b: Point, c: Point, d: Point) {
  return side(c, a, b) * side(d, a, b) < 0 && side(a, c, d) * side(b, c, d) < 0;
}

describe("J10503 middle-advanced spatial lines", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== folded.id && family.id !== layers.id,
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
          (id) => id !== folded.id && id !== layers.id,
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
        folded.id,
        layers.id,
        "mcq:중1:skew-edges-of-regular-prism",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === folded.id || item.familyId === layers.id) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [folded, layers]) {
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

  it("uses spatial coplanarity for every trace pair and unfolds both plates as a counterexample", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(folded, seed);
      const { first, second, firstStep, secondStep, firstCount, secondCount } =
        item.parameters as Record<string, number>;
      const a = Array.from(
        { length: firstCount },
        (_, i) => first + i * firstStep,
      );
      const b = Array.from(
        { length: secondCount },
        (_, i) => second + i * secondStep,
      );
      const pairs = a.flatMap((x) => b.map((y) => [x, y]));
      const truePairs = pairs.filter(([x, y]) =>
        coplanar([x, 0, 0], [x + 2, 3, 0], [y, 0, 0], [y - 3, 0, 2]),
      );
      expect(truePairs).toHaveLength(correct);
      expect(values.filter((n) => n === truePairs.length)).toEqual([correct]);
      for (const [x, y] of truePairs) expect(x).toEqual(y);

      // Unfold into one plane with the same trace positions and counts.
      const unfolded = pairs.filter(([x, y]) =>
        coplanar([x, 0, 0], [x + 2, 3, 0], [y, 0, 0], [y - 3, -2, 0]),
      );
      expect(unfolded).toHaveLength(firstCount * secondCount);
      expect(unfolded.length).toBeGreaterThan(correct);
    }
  });

  it("constructs the connecting segments and breaks the reference intersection", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(layers, seed);
      const order = String(item.parameters.order);
      const a: Point = [0, 0],
        g: Point = [18, 0];
      const h: Point = [2, 3],
        n: Point = [26, 3];
      expect(crosses(a, n, g, h)).toBe(true);
      const joins = [...order].map((letter, i): [Point, Point] => [
        [3 * (i + 1), 0],
        [2 + 4 * (letter.charCodeAt(0) - "H".charCodeAt(0)), 3],
      ]);
      const valid = joins.flatMap(([from, to], i) =>
        joins
          .slice(i + 1)
          .filter(([nextFrom, nextTo]) => crosses(from, to, nextFrom, nextTo)),
      );
      expect(valid).toHaveLength(correct);
      expect(values.filter((value) => value === valid.length)).toEqual([
        correct,
      ]);

      // Turn the upper rail without changing its label order or the
      // joining endpoints. The two reference segments can no longer meet.
      const turned = ([x, z]: Point): Point3 => (z ? [2, x + 5, z] : [x, 0, z]);
      expect(coplanar(turned(a), turned(n), turned(g), turned(h))).toBe(false);
      for (const [[from, to], i] of joins.map(
        (pair, index) => [pair, index] as const,
      )) {
        for (const [nextFrom, nextTo] of joins.slice(i + 1)) {
          expect(
            coplanar(
              turned(from),
              turned(to),
              turned(nextFrom),
              turned(nextTo),
            ),
          ).toBe(false);
        }
      }
    }
  });

  it("verifies the hinge and guide geometry with rendered upright point labels", async () => {
    for (const family of [folded, layers]) {
      const item = family.generate(18, 0);
      const spec = item.figureSpec as unknown as Figure;
      const point = (name: string): Point => {
        const value = spec.points[name];
        return Array.isArray(value) ? value : [value.x, value.y];
      };
      if (family === folded) {
        const A = point("A"),
          B = point("B");
        expect(spec.segments.AB).toEqual(["A", "B"]);
        for (const name of ["C", "D", "First"])
          expect(side(point(name), A, B)).toBeGreaterThan(0);
        for (const name of ["E", "F", "Second"])
          expect(side(point(name), A, B)).toBeLessThan(0);
      } else {
        const rows = ["ABCDEFG", "HIJKLMN"];
        const a = point("A"),
          g = point("G"),
          h = point("H"),
          n = point("N");
        expect(crosses(a, n, g, h)).toBe(true);
        for (const row of rows) {
          const coordinates = [...row].map(point);
          const [x, y] = coordinates[0];
          const step = coordinates[1][0] - x;
          expect(step).toBeGreaterThan(0);
          coordinates.forEach(([px, py], i) => {
            expect(px).toBeCloseTo(x + step * i, 8);
            expect(py).toBe(y);
          });
        }
        expect(Object.keys(spec.segments)).not.toContain("BI");
      }

      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      const labels = svgLabels(rendered.svg);
      const pointLabels = labels.filter(({ text }) => /^[A-N]$/.test(text));
      expect(pointLabels.map(({ text }) => text).sort()).toEqual([
        ...(family === folded ? "AB" : "ABCDEFGHIJKLMN"),
      ]);
      expect(
        pointLabels.every(
          ({ text, typeset }) =>
            typeset && toTex(text) === "\\mathrm{" + text + "}",
        ),
      ).toBe(true);
      expect(rendered.svg.match(/<line /g)).toHaveLength(
        family === folded ? 7 : 12,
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
  family: (typeof M1_SPATIAL_LINE_STRATEGIES_MCQ)[number],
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
  expect(values.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
  expect(new Set(values).size).toBe(5);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution.split("\n\n")).toHaveLength(3);
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.content).toContain(
    family === folded ? "\\overline{\\mathrm{AB}}" : "\\overline{\\mathrm{AN}}",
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
