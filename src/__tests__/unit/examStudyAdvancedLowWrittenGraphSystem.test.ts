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
import { m2LowerGraphSystem } from "@/lib/examStudy/families/reasoning/m2LowerGraphSystem";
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
      id: "graph-system-written-teacher",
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
const section = "일차함수의 그래프와 연립방정식의 해";
const difficulty = "심화하";
const format = "서술형";
const [added, reflected] = m2LowerGraphSystem.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-lower-exceptional-line";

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

function checkAdded(item: ExamStudyDraft) {
  const [a, c, b, d] = /\$(\d+)x\+y=(\d+)\$(?:와|과) \$(\d+)x-y=(\d+)\$/
    .exec(item.content)!
    .slice(1)
    .map(Number);
  const [px, py, qx, qy] = [
    ...item.answer.matchAll(/\\mathrm\{[PQ]\}\((-?\d+),(-?\d+)\)/g),
  ].flatMap(([, x, y]) => [Number(x), Number(y)]);
  const first = (x: number) => c - a * x;
  const second = (x: number) => b * x - d;
  // Search for the node on both original graphs, using the two slopes to
  // verify that no other intersection outside the integer grid can exist.
  const common = Array.from({ length: c + d + 1 }, (_, x) => x).filter(
    (x) => first(x) === second(x),
  );
  expect(-a).not.toBe(b);
  expect(common).toEqual([px]);
  expect(py).toBe(first(px));
  expect([qx, qy]).toEqual([px, 0]);
  expect(item.answer).toContain("공통해를 나타내지 않는다");
  // The added equation holds for both points. Dropping the original
  // membership check admits Q and all other points on that vertical line.
  expect((a + b) * qx).toBe(c + d);
  expect(qy).not.toBe(first(qx));
  expect(qy).not.toBe(second(qx));

  type Coordinate = [number, number];
  const figure = item.figureSpec as {
    version: number;
    points: {
      P: { x: number; y: number; dot: boolean };
      Q: { x: number; y: number; dot: boolean };
      A0: Coordinate;
      A1: Coordinate;
      B0: Coordinate;
      B1: Coordinate;
      X0: Coordinate;
      X1: Coordinate;
      Y0: Coordinate;
      Y1: Coordinate;
      V0: Coordinate;
      V1: Coordinate;
    };
    segments: {
      first: ["A0", "A1"];
      second: ["B0", "B1"];
      xAxis: { points: ["X0", "X1"]; arrows: string };
      yAxis: { points: ["Y0", "Y1"]; arrows: string };
      added: { points: ["V0", "V1"]; dash: string };
    };
    labels: Record<string, { text: string }>;
  };
  expect(figure.version).toBe(2);
  const { points, segments } = figure;
  const { x: drawX, y: drawY, dot } = points.P;
  expect(dot).toBe(true);
  expect(Math.sign(-drawY)).toBe(Math.sign(py));
  expect(drawX).toBeGreaterThan(0);
  expect(points.Q).toEqual({ x: drawX, y: 0, dot: true });
  const slopeSigns = [segments.first, segments.second].map(([from, to]) => {
    const [left, top] = points[from];
    const [right, bottom] = points[to];
    const slope = (bottom - top) / (right - left);
    expect(top + slope * (drawX - left)).toBeCloseTo(drawY);
    expect(left).toBeLessThan(drawX);
    expect(right).toBeGreaterThan(drawX);
    return Math.sign(slope);
  });
  expect(slopeSigns).toEqual([1, -1]);
  const [from, to] = segments.added.points.map((name) => points[name]);
  expect(segments.added.dash).toBeTruthy();
  expect([from[0], to[0]]).toEqual([drawX, drawX]);
  expect(from[1]).toBeGreaterThan(Math.max(0, drawY));
  expect(to[1]).toBeLessThan(Math.min(0, drawY));
  expect(segments.xAxis.points.map((name) => points[name][1])).toEqual([0, 0]);
  expect(segments.yAxis.points.map((name) => points[name][0])).toEqual([0, 0]);
  expect(Object.values(figure.labels).map(({ text }) => text)).toEqual([
    "P",
    "Q",
    "x",
    "y",
  ]);
  return Math.sign(py);
}

function checkReflected(item: ExamStudyDraft) {
  const [a, b, d, e, x] =
    /\$y=(\d+)x([+-]\d+)\$(?:와|과) \$(\d+)x\+y=(-?\d+)\$.*?\$x\$좌표는 \$(-?\d+)\$/
      .exec(item.content)!
      .slice(1)
      .map(Number);
  const [moveA, moveB, moveD, moveE, movedX, movedY] =
    /\$y=(-?\d+)x([+-]\d+)\$(?:,|와|과) \$(\d+)x-y=(-?\d+)\$.*?\\mathrm\{P\}'\((-?\d+),(-?\d+)\)/
      .exec(item.answer)!
      .slice(1)
      .map(Number);
  const oldHeight1 = (x: number) => a * x + b;
  const oldHeight2 = (x: number) => e - d * x;
  // Two points per graph certify the complete reflected lines, rather than
  // just the solution (other lines could pass through the same point).
  for (const at of [0, 2]) {
    expect(moveA * at + moveB).toBe(-oldHeight1(at));
    expect(moveD * at - moveE).toBe(-oldHeight2(at));
  }
  const crossing = (moveE + moveB) / (moveD - moveA);
  expect(crossing).toBe(x);
  expect(movedX).toBe(crossing);
  expect(movedY).toBe(moveA * crossing + moveB);
  expect(moveD * crossing - movedY).toBe(moveE);
  expect(oldHeight1(x)).toBe(oldHeight2(x));
  // Removing the instruction to reflect one of the graphs leaves its old
  // equation in force, which the proposed reflected point cannot satisfy.
  expect(oldHeight1(x)).not.toBe(movedY);
  expect(oldHeight2(x)).not.toBe(movedY);
  expect(item.figureSpec).toBeNull();
  return Math.sign(movedY);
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

describe("J20409 advanced-low written graph and system", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const heights = new Set<number>();
    const movedHeights = new Set<number>();
    for (const family of [added, reflected]) {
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
        if (family === added) {
          const side = checkAdded(draft);
          if (!heights.has(side)) {
            const svg = await renderFigureSpec(draft.figureSpec, {
              strict: true,
            });
            expect(svg.ok).toBe(true);
            if (svg.ok) {
              expect(svg.svg).toMatch(/stroke-dasharray/);
              expect(svg.svg).toMatch(/<svg /);
              expect(labelTexts(svg.svg).sort()).toEqual(["P", "Q", "x", "y"]);
            }
          }
          heights.add(side);
        } else movedHeights.add(checkReflected(draft));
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
    expect(heights).toEqual(new Set([-1, 1]));
    expect(movedHeights).toEqual(new Set([-1, 1]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20409",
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
    const all = [existing, added.id, reflected.id];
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
        if (item.familyId === added.id) {
          checkAdded(item);
          expect(item.figureSvg).toMatch(/^<svg /);
        }
        if (item.familyId === reflected.id) checkReflected(item);
      }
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

    const adoptionRecipe = {
      course,
      difficulty,
      format,
      familyIds: [added.id, reflected.id],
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
          chapter: "4. 함수",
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
