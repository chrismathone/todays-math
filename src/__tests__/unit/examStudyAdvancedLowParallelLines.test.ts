import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { labelTexts } from "@/lib/figure/svgLabels";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m1LowerParallelLines } from "@/lib/examStudy/families/reasoning/m1LowerParallelLines";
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
      id: "parallel-lines-teacher",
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
const section = "평행선";
const difficulty = "심화하";
const format = "서술형";
const [divisions, intersections] = m1LowerParallelLines.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-c-broken";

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
const radians = Math.PI / 180;
const dx = (a: Point, b: Point) => b[0] - a[0];
const dy = (a: Point, b: Point) => b[1] - a[1];
const cross = (a: Point, b: Point, c: Point, d: Point) =>
  dx(a, b) * dy(c, d) - dx(c, d) * dy(a, b);
function measure(a: Point, b: Point, c: Point) {
  const [ax, ay, cx, cy] = [dx(b, a), dy(b, a), dx(b, c), dy(b, c)];
  return (
    Math.acos((ax * cx + ay * cy) / (Math.hypot(ax, ay) * Math.hypot(cx, cy))) /
    radians
  );
}
function pointsOf(item: ExamStudyDraft) {
  expect(item.figureSpec?.version).toBe(2);
  return item.figureSpec!.points as Record<string, Point>;
}

function checkDivision(item: ExamStudyDraft) {
  if (item.parameters.matchingEnds) {
    const [, m, n] = /=(\d+):(\d+)\$/.exec(item.content)!.map(Number);
    const r = Number(/\$(\d+)\$배/.exec(item.content)![1]);
    const { A, B, P, Q, X, Y } = pointsOf(item);
    expect(cross(A!, P!, B!, Q!)).toBeCloseTo(0, 7);
    expect(dx(A!, X!)).toBeGreaterThan(0);
    expect(dx(B!, Y!)).toBeGreaterThan(0);
    const candidates = Array.from({ length: 179 }, (_, i) => i + 1).flatMap(
      (last) => {
        const upperFirst = (last * m) / n;
        const lowerFirst = last / r;
        return upperFirst + lowerFirst + 2 * last === 180
          ? [[upperFirst, last, lowerFirst, last]]
          : [];
      },
    );
    expect(
      [...item.answer.matchAll(/=(\d+)\^\{?\\circ\}?/g)].map((match) =>
        Number(match[1]),
      ),
    ).toEqual(candidates[0]);
    expect(candidates).toHaveLength(1);
    return;
  }
  const [, printedM, printedN, printedR, printedGap, direction] =
    /\$\\angle\\mathrm\{BAX\}:\\angle\\mathrm\{XAP\}=(\d+):(\d+)\$이고.*크기의 \$(\d+)\$배이다.*크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크다|작다)/.exec(
      item.content,
    )!;
  const [m, n, r, delta] = [printedM, printedN, printedR, printedGap].map(
    Number,
  ) as [number, number, number, number];
  const d = direction === "크다" ? delta : -delta;

  // Independently recover the upper whole angle θ. Its first share is
  // θ/(1+n/m) and the first share of the supplementary angle is
  // (180-θ)/(1+r). Subtract the two shares to eliminate the lower angle.
  const share = m / (m + n);
  const theta = (180 - d * (1 + r)) / (1 + (1 + r) * share);
  const first = theta * share;
  const lowerFirst = (180 - theta) / (1 + r);
  const upperLast = theta - first;
  const lowerLast = 180 - theta - lowerFirst;
  expect(lowerFirst - first).toBeCloseTo(d, 8);
  expect(lowerLast / lowerFirst).toBeCloseTo(r, 8);
  expect(item.answer).toBe(
    `$\\angle\\mathrm{XAP}=${Math.round(upperLast)}^{\\circ}$, $\\angle\\mathrm{YBQ}=${Math.round(lowerLast)}^{\\circ}$`,
  );

  const { A, B, P, Q, X, Y } = pointsOf(item);
  expect(cross(A!, P!, B!, Q!)).toBeCloseTo(0, 7);
  expect(dx(A!, P!)).toBeGreaterThan(0);
  expect(dx(B!, Q!)).toBeGreaterThan(0);
  expect(dy(A!, B!)).toBeGreaterThan(0);
  const a1 = measure(B!, A!, X!),
    a2 = measure(X!, A!, P!);
  const b1 = measure(A!, B!, Y!),
    b2 = measure(Y!, B!, Q!);
  expect(a1 + a2).toBeCloseTo(measure(B!, A!, P!), 3);
  expect(b1 + b2).toBeCloseTo(measure(A!, B!, Q!), 3);
  expect(a1 / a2).toBeCloseTo(m / n, 3);
  expect(b2 / b1).toBeCloseTo(r, 3);
  expect(Math.sign(b1 - a1)).toBe(Math.sign(d));

  // Hold both splitting ratios and the supplementary total, but allow a
  // different difference between the two left portions.
  const altTheta = theta + 2;
  const altUpperFirst = altTheta * share;
  const altLowerFirst = (180 - altTheta) / (1 + r);
  expect(altUpperFirst / (altTheta - altUpperFirst)).toBeCloseTo(m / n, 8);
  expect((180 - altTheta - altLowerFirst) / altLowerFirst).toBeCloseTo(r, 8);
  expect(altLowerFirst - altUpperFirst).not.toBeCloseTo(d, 8);
  expect(altTheta - altUpperFirst).not.toBeCloseTo(upperLast, 8);
  return Math.sign(d);
}

function intersectionHeight(alpha: number, beta: number) {
  // Coordinate witness with top y=0 and lower y=100. The displacement
  // from the top point to the chosen horizontal level is proportional
  // to the height divided by the line's tangent (test code only).
  const runA = 100 / Math.tan(alpha * radians);
  const runB = 100 / Math.tan(beta * radians);
  const width = 400;
  expect(runA).toBeLessThan(width + runB);
  return (width * 100) / (runA - runB);
}

function checkCrossing(item: ExamStudyDraft) {
  const [, printedAlpha, printedBeta] =
    /\$\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$, \$\\angle\\mathrm\{CDB\}=(\d+)\^\{\\circ\}\$/.exec(
      item.content,
    )!;
  const alpha = Number(printedAlpha);
  const beta = Number(printedBeta);
  const y = intersectionHeight(alpha, beta);
  const below = y > 100;
  const angle = measure(
    [Math.cos(alpha * radians), Math.sin(alpha * radians)],
    [0, 0],
    [Math.cos(beta * radians), Math.sin(beta * radians)],
  );
  expect(y < 0 || below).toBe(true);
  expect(item.answer).toBe(
    `두 평행선의 ${below ? "아래쪽" : "위쪽"}, $${Math.round(angle)}^{\\circ}$`,
  );

  const { A, B, C, D } = pointsOf(item);
  expect(cross(A!, B!, C!, D!)).toBeCloseTo(0, 9);
  expect(dx(A!, B!)).toBeGreaterThan(0);
  expect(dx(C!, D!)).toBeGreaterThan(0);
  expect(dy(A!, C!)).toBeGreaterThan(0);
  const fromDiagram = intersectionHeight(
    measure(B!, A!, C!),
    measure(C!, D!, B!),
  );
  expect(fromDiagram > 100).toBe(below);

  // Keep beta and the vertex order. Dropping the given angle at A allows
  // an angle on the other side of beta and reverses the intersection.
  const oppositeAlpha = beta + (below ? 6 : -6);
  const altY = intersectionHeight(oppositeAlpha, beta);
  expect(altY < 0 || altY > 100).toBe(true);
  expect(altY > 100).not.toBe(below);
  return below;
}
function checkRendered(item: ExamStudyDraft, svg: string) {
  expect(svg).toMatch(/^<svg\b/);
  expect(svg).toMatch(/<\/svg>\s*$/);
  expect((svg.match(/<line\b/g) ?? []).length).toBe(
    Object.keys(item.figureSpec!.segments as object).length,
  );
  expect(labelTexts(svg).sort()).toEqual(Object.keys(pointsOf(item)).sort());
  expect(item.content).toContain("\\mathrm{A}");
  expect(item.content).toMatch(
    /\\over(?:rightarrow|leftrightarrow)\{\\mathrm\{(?:AX|AC)\}\}/,
  );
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

describe("J10505 advanced-low written parallel lines", () => {
  it("solves all 92 printed combinations, tests removed conditions, and verifies partial credit", () => {
    const differences = new Set<number>();
    const sides = new Set<boolean>();
    for (const [family, size] of [
      [divisions, 60],
      [intersections, 32],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === divisions) {
          const sign = checkDivision(draft);
          if (sign !== undefined) differences.add(sign);
        } else sides.add(checkCrossing(draft));
        expectRubric(draft);
        expect(family.verify(draft)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...draft, figureSpec: null }).valid).toBe(false);
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...draft, solution: draft.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        for (const [, formula] of (draft.content + draft.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(prompts.size).toBe(size);
    }
    expect(differences).toEqual(new Set([-1, 1]));
    expect(sides).toEqual(new Set([false, true]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10505",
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
    const all = [existing, divisions.id, intersections.id];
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
        if (item.familyId === divisions.id) checkDivision(item);
        if (item.familyId === intersections.id) checkCrossing(item);
        if (item.familyId !== existing) checkRendered(item, item.figureSvg!);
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
      familyIds: [divisions.id, intersections.id],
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
          chapter: "5. 기본 도형",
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
