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
import { m3LowerTrigValues } from "@/lib/examStudy/families/reasoning/m3LowerTrigValues";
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
      id: "trig-values-written-teacher",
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
const section = "삼각비의 값";
const difficulty = "심화하";
const format = "서술형";
const [rhombus, area] = m3LowerTrigValues.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-quarter";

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

type Position = [number, number];
type Figure = {
  version: number;
  points: Record<string, Position>;
  labels: Record<string, { text: string }>;
  segments: Record<string, string[]>;
  angles: Record<
    string,
    { vertex: string; points: [string, string]; right: boolean }
  >;
};
const vector = ([a, b]: Position, [x, y]: Position): Position => [x - a, y - b];
const norm = ([x, y]: Position) => Math.hypot(x, y);
const dot = ([x, y]: Position, [u, v]: Position) => x * u + y * v;
const midpoint = ([x, y]: Position, [u, v]: Position) => [
  (x + u) / 2,
  (y + v) / 2,
];

function diagram(item: ExamStudyDraft, labels: string) {
  const figure = item.figureSpec as Figure;
  expect(figure.version).toBe(2);
  expect(
    Object.values(figure.labels)
      .map(({ text }) => text)
      .sort()
      .join(""),
  ).toBe(labels);
  for (const { vertex, points, right } of Object.values(figure.angles)) {
    expect(right).toBe(true);
    const [leg1, leg2] = points.map((point) =>
      vector(figure.points[vertex], figure.points[point]),
    );
    expect(dot(leg1, leg2)).toBeCloseTo(0, 8);
  }
  expect(item.content).not.toMatch(/\$[A-Z]+\$/);
  expect(item.solution).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
  return figure;
}

function lengthValue(expression: string) {
  const root = /^(\d*)\\sqrt\{(\d+)\}$/.exec(expression);
  return root
    ? (Number(root[1]) || 1) * Math.sqrt(Number(root[2]))
    : Number(expression);
}

function checkRhombus(item: ExamStudyDraft) {
  const [side, atA] =
    /한 변의 길이는 \$(\d+)\$이고 \$\\angle\s*\\mathrm\{DAB\}=(\d+)\^/
      .exec(item.content)!
      .slice(1)
      .map(Number);
  const [, printedAC, printedBD, longer] =
    /\\overline\{\\mathrm\{AC\}\}=([^$]+)\$, \$\\overline\{\\mathrm\{BD\}\}=([^$]+)\$(?:이|가)고, \$\\overline\{\\mathrm\{(AC|BD)\}\}/.exec(
      item.answer,
    )!;

  // Independently construct the parallelogram from the included angle.
  // The two diagonals are distances between opposite vertices.
  const theta = (atA * Math.PI) / 180;
  const A: Position = [0, 0];
  const B: Position = [side, 0];
  const D: Position = [side * Math.cos(theta), side * Math.sin(theta)];
  const C: Position = [B[0] + D[0], B[1] + D[1]];
  const ac = norm(vector(A, C));
  const bd = norm(vector(B, D));
  expect(lengthValue(printedAC)).toBeCloseTo(ac, 8);
  expect(lengthValue(printedBD)).toBeCloseTo(bd, 8);
  expect(longer).toBe(ac > bd ? "AC" : "BD");

  // Keep the side AB and its angle, but allow a general parallelogram.
  // Increasing AD satisfies the remaining data and changes both diagonals.
  const other: Position = [
    (side + 3) * Math.cos(theta),
    (side + 3) * Math.sin(theta),
  ];
  const changedC: Position = [B[0] + other[0], B[1] + other[1]];
  expect(norm(vector(A, B))).toBe(side);
  expect(dot(vector(A, B), other) / (side * norm(other))).toBeCloseTo(
    Math.cos(theta),
  );
  expect(norm(vector(A, changedC))).not.toBeCloseTo(ac, 8);
  expect(norm(vector(B, other))).not.toBeCloseTo(bd, 8);

  const { points, segments, angles } = diagram(item, "ABCDO");
  const edges = ["AB", "BC", "CD", "DA"].map((name) =>
    norm(vector(points[segments[name][0]], points[segments[name][1]])),
  );
  for (const edge of edges) expect(edge).toBeCloseTo(edges[0], 8);
  expect(midpoint(points.A, points.C)).toEqual(points.O);
  expect(midpoint(points.B, points.D)).toEqual(points.O);
  expect(
    Math.sign(dot(vector(points.A, points.B), vector(points.A, points.D))),
  ).toBe(Math.sign(Math.cos(theta)));
  expect(Object.keys(angles)).toEqual(["rightO"]);
  return atA;
}

function checkArea(item: ExamStudyDraft) {
  const hypotenuse = Number(/빗변의 길이는 \$(\d+)\$/.exec(item.content)![1]);
  const isShort =
    /\\overline\{\\mathrm\{BC\}\}<\\overline\{\\mathrm\{AC\}\}/.test(
      item.content,
    );
  const givenArea =
    Number(/삼각형의 넓이는 \$(\d+)\\sqrt\{3\}\$/.exec(item.content)![1]) *
    Math.sqrt(3);
  const [, angle, ratio] =
    /\\angle\s*\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$, \$\\tan\\angle\s*\\mathrm\{BAC\}=([^$]+)/.exec(
      item.answer,
    )!;
  const givenRatio = ratio.startsWith("\\frac")
    ? Math.sqrt(3) / 3
    : lengthValue(ratio);
  expect(ratio).toBe(isShort ? "\\frac{\\sqrt{3}}{3}" : "\\sqrt{3}");

  // Generate the legs from the three actual angles and evaluate determinant
  // areas. The length comparison, not the area, selects an orientation.
  const triangleCandidates = [30, 45, 60].map((degrees) => {
    const t = (degrees * Math.PI) / 180;
    const adjacent = hypotenuse * Math.cos(t);
    const opposite = hypotenuse * Math.sin(t);
    return { degrees, adjacent, opposite, area: (adjacent * opposite) / 2 };
  });
  const sameArea = triangleCandidates.filter(
    ({ area }) => Math.abs(area - givenArea) < 1e-8,
  );
  expect(sameArea.map(({ degrees }) => degrees)).toEqual([30, 60]);
  const strict = sameArea.filter(
    ({ adjacent, opposite }) => opposite < adjacent === isShort,
  );
  expect(strict.map(({ degrees }) => degrees)).toEqual([Number(angle)]);
  const [{ adjacent, opposite }] = strict;
  expect(givenRatio).toBeCloseTo(opposite / adjacent, 8);
  // Dropping the leg-order clause admits the other orientation with the
  // same hypotenuse and area, so that alternative has a different tangent.
  const alternate = sameArea.find(({ degrees }) => degrees !== Number(angle))!;
  expect(alternate.opposite / alternate.adjacent).not.toBeCloseTo(
    givenRatio,
    8,
  );

  const { points, angles } = diagram(item, "ABC");
  expect(points.A[0]).toBeLessThan(points.C[0]);
  expect(points.B[1]).toBeLessThan(points.C[1]);
  expect(
    norm(vector(points.B, points.C)) < norm(vector(points.A, points.C)),
  ).toBe(isShort);
  expect(Object.keys(angles)).toEqual(["rightC"]);
  return Number(angle);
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

describe("J30502 advanced-low written trigonometric values", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const rhombusShapes = new Set<number>();
    const areaShapes = new Set<number>();
    const rendered = new Set<string>();
    for (const family of [rhombus, area]) {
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
        if (family === rhombus) rhombusShapes.add(checkRhombus(draft));
        else areaShapes.add(checkArea(draft));
        const diagramKey = JSON.stringify(draft.figureSpec);
        if (!rendered.has(diagramKey)) {
          const svg = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(svg.ok).toBe(true);
          if (svg.ok) {
            expect(labelTexts(svg.svg).sort().join("")).toBe(
              family === rhombus ? "ABCDO" : "ABC",
            );
          }
          rendered.add(diagramKey);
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
    expect(rhombusShapes).toEqual(new Set([60, 120]));
    expect(areaShapes).toEqual(new Set([30, 60]));
    expect(rendered.size).toBe(4);
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30502",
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
    const all = [existing, rhombus.id, area.id];
    // 같은 차시에 유형이 더 들어와도(2026-12-26 gap4) 여기서 보는 유형은 모두 목록에 있어야 한다.
    expect(familyIds).toEqual(expect.arrayContaining(all));

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const request = {
        course,
        difficulty,
        format,
        familyIds: all,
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
        if (item.familyId === rhombus.id) checkRhombus(item);
        if (item.familyId === area.id) checkArea(item);
        if (item.familyId !== existing)
          expect(item.figureSvg).toMatch(/^<svg /);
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

    // Already issued recipes from f4018e4dd must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "1e3a1f8fb4f75fa221c39535f5e19d2a38b67a45bcb84b73c8780ce51492b669"],
      [18, "4bc1823af6e775bdfa1ca1d3ce831cd8b14010f3cb5d5383b41810ba6668140f"],
      [79, "40ac1ab3ce2c17aa94d927467cef502d822719a7afe1700bd640237824588556"],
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
      familyIds: [rhombus.id, area.id],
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
          chapter: "5. 삼각비",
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
