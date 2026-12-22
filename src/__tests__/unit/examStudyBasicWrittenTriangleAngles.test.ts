import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts } from "@/lib/figure/svgLabels";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m1BasicTriangleAngles } from "@/lib/examStudy/families/reasoning/m1BasicTriangleAngles";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "triangle-angles-written-teacher",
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
const section = "삼각형의 내각과 외각";
const difficulty = "기본";
const format = "서술형";
const [recordsFamily, adjacent] = m1BasicTriangleAngles.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-access-outer-angle";

function practiceRequest(body: unknown, print = false) {
  return new Request(
    "http://localhost/api/exam/practice" + (print ? "/resolve" : ""),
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
type TriangleFigure = {
  points: Record<string, Point>;
  segments: Record<string, [string, string]>;
};

function point(from: Point, to: Point): Point {
  return [to[0] - from[0], to[1] - from[1]];
}
function cross([a, b]: Point, [c, d]: Point) {
  return a * d - b * c;
}
function dot([a, b]: Point, [c, d]: Point) {
  return a * c + b * d;
}
function at(vertex: Point, start: Point, end: Point) {
  const u = point(vertex, start);
  const v = point(vertex, end);
  return (Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180) / Math.PI;
}
function extent([x, y]: Point, [u, v]: Point): Point {
  return [x + 2 * (u - x), y + 2 * (v - y)];
}

function figureOf(item: ExamStudyDraft) {
  const figure = item.figureSpec as TriangleFigure;
  expect(figure.segments.AB).toEqual(["A", "B"]);
  expect(figure.segments.BC).toEqual(["B", "C"]);
  expect(figure.segments.AC).toEqual(["A", "C"]);
  const { A, B, C } = figure.points;
  expect(Math.abs(cross(point(B, A), point(B, C)))).toBeGreaterThan(0);
  expect(B[1]).toBe(C[1]);
  expect(A[1]).toBeLessThan(B[1]);
  expect(item.content).not.toMatch(/\$[A-E]{1,3}\$/);
  return figure;
}

function checkRecord(item: ExamStudyDraft) {
  const [, printedA, printedB, printedC] =
    /BAC\}=(\d+)\^.*ABC\}=(\d+)\^.*ACB\}=(\d+)\^/
      .exec(item.content)!
      .map(Number);
  const [, reportedValue, verdict] = /ACB\}=(\d+)\^.*기록은 (맞다|틀리다)/.exec(
    item.answer,
  )!;
  const {
    points: { A, B, C },
  } = figureOf(item);

  // Measure each angle directly from the fixed-point geometry, without
  // deriving the third angle from the two values in the prompt.
  expect(at(A, B, C)).toBeCloseTo(printedA, 2);
  expect(at(B, A, C)).toBeCloseTo(printedB, 2);
  expect(at(C, A, B)).toBeCloseTo(Number(reportedValue), 2);
  const correct = printedA + printedB + printedC === 180;
  expect(verdict).toBe(correct ? "맞다" : "틀리다");

  // If either accepted reading is removed, a valid triangle with the
  // other reading fixed can give the opposite verdict for the record.
  const alternateC = correct ? printedC + 2 : printedC;
  for (const remaining of [printedA, printedB]) {
    const other = 180 - remaining - alternateC;
    expect(Math.min(alternateC, remaining, other)).toBeGreaterThan(0);
    expect(Math.max(alternateC, remaining, other)).toBeLessThan(180);
    expect(alternateC === printedC).toBe(!correct);
  }
  return correct;
}

function checkExterior(item: ExamStudyDraft) {
  const [, printed] = /ABC\}=(\d+)\^/.exec(item.content)!.map(Number);
  const [, name, answer] =
    /\\angle\s*\\mathrm\{(DBC|ABE)\}.*크기는 \$(\d+)\^/.exec(item.answer)!;
  const {
    points: { A, B, C, D, E },
    segments,
  } = figureOf(item);
  expect(segments.BD).toEqual(["B", "D"]);
  expect(segments.BE).toEqual(["B", "E"]);
  expect(item.content).toMatch(/\\overline\{\\mathrm\{AB\}\}/);
  expect(item.content).toMatch(/\\overline\{\\mathrm\{CB\}\}/);
  expect(item.solution).toMatch(/\\overrightarrow\{\\mathrm\{(BD|BE)\}\}/);
  const ba = point(B, A);
  const bc = point(B, C);
  const bd = point(B, D);
  const be = point(B, E);
  expect(cross(ba, bd)).toBeCloseTo(0, 8);
  expect(cross(bc, be)).toBeCloseTo(0, 8);
  expect(dot(ba, bd)).toBeLessThan(0);
  expect(dot(bc, be)).toBeLessThan(0);
  expect(at(B, A, C)).toBeCloseTo(printed, 2);
  const selected = name === "DBC" ? at(B, D, C) : at(B, A, E);
  expect(selected).toBeCloseTo(Number(answer), 2);
  expect(at(B, D, E)).toBeCloseTo(printed, 2);
  expect(selected).not.toBeCloseTo(at(B, D, E), 2);

  // Without the constraint on the extension used by the selected angle,
  // its endpoint can instead lie past the other end of the same side.
  // The remaining extension and the triangle stay unchanged.
  const changedD = extent(B, A);
  const changedE = extent(B, C);
  if (name === "DBC") {
    expect(at(B, changedD, C)).toBeCloseTo(printed, 2);
    // Abandoning the other extension makes the rejected candidate eligible.
    expect(at(B, D, changedE)).toBeCloseTo(selected, 2);
  } else {
    expect(at(B, A, changedE)).toBeCloseTo(printed, 2);
    expect(at(B, changedD, E)).toBeCloseTo(selected, 2);
  }
  return name;
}

function expectRubric(item: ExamStudyDraft) {
  const rubric = item.rubric;
  if (rubric?.revision !== 2) throw new Error("Expected a revision 2 rubric");
  expect(rubric.totalPoints).toBe(5);
  expect(rubric.criteria.map(({ points, role }) => [points, role])).toEqual([
    [2, "method"],
    [2, "method"],
    [1, "answer"],
  ]);
  for (const method of rubric.criteria.slice(0, 2)) {
    expect(method.scoring.partial).toHaveLength(1);
    expect(method.scoring.partial[0]?.points).toBe(1);
    expect(method.scoring.partial[0]?.condition).toBeTruthy();
    expect(item.solution).toContain(method.expected);
  }
  expect(rubric.criteria.at(-1)?.expected).toBe(item.answer);
}

describe("J10602 basic written triangle angles", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const records = new Set<boolean>();
    const extensions = new Set<string>();
    const figures = new Map<string, string>();
    for (const family of [recordsFamily, adjacent]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === recordsFamily) records.add(checkRecord(draft));
        else extensions.add(checkExterior(draft));
        const key = JSON.stringify(draft.figureSpec);
        if (!figures.has(key)) {
          const svg = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(svg.ok).toBe(true);
          if (!svg.ok) throw new Error("Expected a renderable triangle");
          expect(labelTexts(svg.svg).sort().join("")).toBe(
            family === recordsFamily ? "ABC" : "ABCDE",
          );
          const repeated = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(repeated).toEqual(svg);
          figures.set(key, svg.svg);
        }
        expectRubric(draft);
        expect(family.verify(draft)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...draft, solution: draft.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...draft,
            rubric: { ...draft.rubric!, totalPoints: 4 },
          }).valid,
        ).toBe(false);
        for (const [, formula] of (draft.content + draft.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(prompts.size).toBe(32);
    }
    expect(records).toEqual(new Set([true, false]));
    expect(extensions).toEqual(new Set(["DBC", "ABE"]));
    expect(figures.size).toBe(64);
  }, 45_000);

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10602",
      ),
    ).toMatchObject({ grade: course, section });
    const catalog = await GET(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent(course),
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (entry) =>
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          entry.difficulties.includes(difficulty),
      )
      .map(({ id }) => id);
    const all = [existing, recordsFamily.id, adjacent.id];
    expect(new Set(familyIds)).toEqual(new Set(all));

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const request = {
        course,
        difficulty,
        format,
        familyIds,
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const response = await POST(practiceRequest(request));
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map((item) => item.familyId)),
      ).toEqual(new Set(all));
      expect(
        all
          .map(
            (id) =>
              result.questions.filter((item) => item.familyId === id).length,
          )
          .sort(),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map((item) => item.contentDigest)).size,
      ).toBe(10);
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        if (item.familyId === recordsFamily.id) checkRecord(item);
        if (item.familyId === adjacent.id) checkExterior(item);
        if (item.familyId !== existing)
          expect(item.figureSvg).toMatch(/^<svg /);
      }
      const replay = await POST(practiceRequest(result.recipe));
      expect(replay.status).toBe(200);
      expect((await replay.json()).data).toEqual(result);
      const printed = await resolve(
        practiceRequest(
          { recipe: result.recipe, expectedDigest: result.digest },
          true,
        ),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: result.digest, deliveredCount: 10 },
      });
    }

    // Already issued recipes from a2fb524ff must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "95f4b17505d81e739980b712b1059587432bd1b0a3229dec27fa9f709db2a101"],
      [18, "026877e337ee8d472cd1f0f290947e6f3690eb5bd671fae6ed7aec47e65951d0"],
      [79, "98fdd359a627f1ade0ff96a057a7168262251ede22ca15b37ffe3bf3e63593fe"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: [existing],
        count: 10,
        maxPerFamily: 4,
        seed,
        ...(seed === 18 ? { preferDistinctFamilies: true } : {}),
      };
      const printed = await resolve(
        practiceRequest({ recipe, expectedDigest }, true),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: expectedDigest, deliveredCount: 4 },
      });
    }

    const adoptionRecipe = {
      course,
      difficulty,
      format,
      familyIds: [recordsFamily.id, adjacent.id],
      seed: 18,
      count: 2,
      maxPerFamily: 1,
    };
    const adoptionResponse = await POST(practiceRequest(adoptionRecipe));
    expect(adoptionResponse.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await adoptionResponse.json();
    const adoption = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map(({ id }) => id),
    });
    const first = prepareReasoningAdoption(adoption, result);
    const retry = await POST(practiceRequest(adoption.recipe));
    expect(retry.status).toBe(200);
    const { data: rerun }: { data: ExamStudyGeneration } = await retry.json();
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: {
          grade: course,
          chapter: "6. 평면도형",
          section,
        },
        difficulty,
        questionType: format,
        actualFormat: "descriptive",
        figureSvg: item.figureSvg,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
      });
    }
  }, 60_000);
});
