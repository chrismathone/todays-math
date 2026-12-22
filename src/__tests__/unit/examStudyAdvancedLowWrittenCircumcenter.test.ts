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
import { m2LowerCircumcenter } from "@/lib/examStudy/families/reasoning/m2LowerCircumcenter";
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
      id: "circumcenter-written-teacher",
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
const section = "삼각형의 외심";
const difficulty = "심화하";
const format = "서술형";
const [midpoints, candidates] = m2LowerCircumcenter.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-lower-circumcenter-record";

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
type FigurePoint = Position | { x: number; y: number; dot: boolean };
type Figure = {
  version: number;
  points: Record<string, FigurePoint>;
  labels: Record<string, { text: string }>;
  segments: Record<string, unknown>;
  angles: Record<
    string,
    { vertex: string; points: [string, string]; right: boolean }
  >;
};
const vector = ([a, b]: Position, [x, y]: Position): Position => [x - a, y - b];
const normSquared = ([x, y]: Position) => x * x + y * y;
const dot = ([x, y]: Position, [u, v]: Position) => x * u + y * v;
const cross = ([x, y]: Position, [u, v]: Position) => x * v - y * u;
const pointOf = (point: FigurePoint): Position =>
  Array.isArray(point) ? point : [point.x, point.y];

function givens(content: string) {
  const [, raw] = /길이는 차례로 (\$\d+\$(?:, \$\d+\$)+)이다/.exec(content)!;
  return [...raw.matchAll(/\$(\d+)\$/g)].map(([, value]) => Number(value));
}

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
    const corner = pointOf(figure.points[vertex]);
    const [leg1, leg2] = points.map((name) =>
      vector(corner, pointOf(figure.points[name])),
    );
    expect(dot(leg1, leg2)).toBeCloseTo(0, 8);
  }
  expect(item.content).not.toMatch(/\$[A-Z]+\$/);
  expect(item.content).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
  return figure;
}

function checkMidpoints(item: ExamStudyDraft) {
  const [a, b] = givens(item.content);
  expect(a).toBeGreaterThan(0);
  expect(b).toBeGreaterThan(0);
  const [, printed] =
    /\\overline\{\\mathrm\{AB\}\}\+\\overline\{\\mathrm\{BC\}\}=(\d+)/.exec(
      item.answer,
    )!;
  // Place B at the origin, then reconstruct O from the two perpendiculars.
  // The positive contact with the second ray is the second root of its
  // intersection with the circle centered at O through B.
  const direction: Position = [-3 / 5, -4 / 5];
  const O: Position = [-a, (b + a * direction[0]) / direction[1]];
  const ACandidate: Position = [-2 * a, 0];
  const reach = 2 * dot(O, direction);
  const CCandidate: Position = [reach * direction[0], reach * direction[1]];
  expect(reach).toBeGreaterThan(b);
  expect(normSquared(vector(O, ACandidate))).toBeCloseTo(normSquared(O), 8);
  expect(normSquared(vector(O, CCandidate))).toBeCloseTo(normSquared(O), 8);
  expect(Number(printed)).toBeCloseTo(
    Math.sqrt(normSquared(ACandidate)) + Math.sqrt(normSquared(CCandidate)),
  );
  expect(item.answer).toContain("외심이다");

  // Remove just OB=OC. Slide C further along BC, leaving N on the segment
  // and O's perpendicular foot unchanged. O no longer passes the radius check.
  const shifted: Position = [
    (reach + 2) * direction[0],
    (reach + 2) * direction[1],
  ];
  expect(
    dot(vector([b * direction[0], b * direction[1]], O), direction),
  ).toBeCloseTo(0, 8);
  expect(normSquared(vector(O, shifted))).toBeGreaterThan(normSquared(O));
  expect(Math.sqrt(normSquared(shifted)) + 2 * a).not.toBe(Number(printed));

  const figure = diagram(item, "ABCMNO");
  const pts = Object.fromEntries(
    Object.entries(figure.points).map(([name, value]) => [
      name,
      pointOf(value),
    ]),
  );
  const { A, B, C, M, N } = pts;
  expect(vector(A, M)).toEqual(vector(M, B));
  expect(vector(B, N)).toEqual(vector(N, C));
  expect(normSquared(vector(pts.O, A))).toBeCloseTo(
    normSquared(vector(pts.O, B)),
  );
  expect(normSquared(vector(pts.O, C))).toBeCloseTo(
    normSquared(vector(pts.O, B)),
  );
  expect(Object.keys(figure.angles).sort()).toEqual(["rightM", "rightN"]);
  return Math.sign(b - a);
}

function checkCandidates(item: ExamStudyDraft) {
  const [pa, qb, gap, end] = givens(item.content);
  const beyond = item.content.includes(
    "$\\mathrm{M}$, $\\mathrm{P}$, $\\mathrm{Q}$, $\\mathrm{C}$이다",
  );
  const [, printedP, printedQ, chosen, radius] =
    /\\overline\{\\mathrm\{PC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{QC\}\}=(\d+)\$\. 외심은 점 \$\\mathrm\{([PQ])\}\$이고, 외접원의 반지름은 \$(\d+)\$/.exec(
      item.answer,
    )!;

  const requested = beyond ? "PC" : "QC";
  expect(item.content).toContain(
    `선분 $\\overline{\\mathrm{${requested}}}$의 길이를 구하시오.`,
  );

  // Reconstruct a valid triangle from the given distances. From the common
  // half-base, QB²-PA²=(MQ-MP)(MQ+MP); solve for both candidate heights.
  const heightP = ((qb * qb - pa * pa) / gap - gap) / 2;
  const heightQ = heightP + gap;
  const halfSquared = pa * pa - heightP * heightP;
  expect(heightP).toBeGreaterThan(0);
  expect(halfSquared).toBeGreaterThan(0);
  const anchor = beyond ? heightQ : heightP;
  const placements = [anchor - end, anchor + end];
  const heightC = placements.find((height) =>
    beyond ? height > heightQ : height < 0,
  )!;
  expect(Number(printedP)).toBe(Math.abs(heightC - heightP));
  expect(Number(printedQ)).toBe(Math.abs(heightC - heightQ));
  const left: Position = [-Math.sqrt(halfSquared), 0];
  const right: Position = [Math.sqrt(halfSquared), 0];
  const matches = [
    ["P", heightP],
    ["Q", heightQ],
  ] as const;
  const centers = matches.filter(([, height]) => {
    const candidate: Position = [0, height];
    const third: Position = [0, heightC];
    const square = normSquared(vector(candidate, third));
    return (
      Math.abs(normSquared(vector(candidate, left)) - square) < 1e-8 &&
      Math.abs(normSquared(vector(candidate, right)) - square) < 1e-8
    );
  });
  expect(centers.map(([name]) => name)).toEqual([chosen]);
  expect(Number(radius)).toBe(Math.abs(heightC - centers[0][1]));

  // Without the stated order C could be reflected about the given anchor.
  // That alternative preserves the given distance but changes the other one.
  const alternate = placements.find((height) => height !== heightC)!;
  expect(alternate).not.toBe(0);
  expect(Math.abs(alternate - anchor)).toBe(end);
  const otherHeight = beyond ? heightP : heightQ;
  expect(Math.abs(alternate - otherHeight)).not.toBe(
    Math.abs(heightC - otherHeight),
  );

  const figure = diagram(item, "ABCMPQ");
  const { A, B, C, M, P, Q } = figure.points;
  expect(vector(pointOf(A), pointOf(M))).toEqual(
    vector(pointOf(M), pointOf(B)),
  );
  expect(
    cross(vector(pointOf(M), pointOf(C)), vector(pointOf(P), pointOf(Q))),
  ).toBeCloseTo(0, 8);
  expect([C, M, P, Q].map(pointOf).map(([x]) => x)).toEqual([0, 0, 0, 0]);
  expect(pointOf(P)[1]).toBeLessThan(pointOf(M)[1]);
  expect(pointOf(Q)[1]).toBeLessThan(pointOf(P)[1]);
  if (beyond) expect(pointOf(C)[1]).toBeLessThan(pointOf(Q)[1]);
  else expect(pointOf(C)[1]).toBeGreaterThan(pointOf(M)[1]);
  expect(P).toMatchObject({ dot: true });
  expect(Q).toMatchObject({ dot: true });
  return [beyond, chosen].join(":");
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

describe("J20503 advanced-low written circumcenter", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const midpointShapes = new Set<number>();
    const candidateShapes = new Set<string>();
    const rendered = new Set<string>();
    for (const family of [midpoints, candidates]) {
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
        if (family === midpoints) midpointShapes.add(checkMidpoints(draft));
        else candidateShapes.add(checkCandidates(draft));
        const diagramKey = JSON.stringify(draft.figureSpec);
        if (!rendered.has(diagramKey)) {
          const svg = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(svg.ok).toBe(true);
          if (svg.ok) {
            expect(labelTexts(svg.svg).sort().join("")).toBe(
              family === midpoints ? "ABCMNO" : "ABCMPQ",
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
    expect(midpointShapes).toEqual(new Set([-1, 1]));
    expect(candidateShapes).toEqual(
      new Set(["false:P", "false:Q", "true:P", "true:Q"]),
    );
    expect(rendered.size).toBe(4);
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20503",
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
    const all = [existing, midpoints.id, candidates.id];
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
        if (item.familyId === midpoints.id) checkMidpoints(item);
        if (item.familyId === candidates.id) checkCandidates(item);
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

    // Already issued recipes from ee91e76c3 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "6f55d1ee84c21ac6f356d4fa9ad42d31a5de887cf1e9570c46f4169c79e4ddb6"],
      [18, "2134145415d6ca284c81bf5397949850499905021fc724930c3898b3e75277f3"],
      [79, "c75722e9e32aa76381d852270e0d4337c56f8dc7602244dfe34cc771e22813e1"],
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
      familyIds: [midpoints.id, candidates.id],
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
          chapter: "5. 도형의 성질",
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
