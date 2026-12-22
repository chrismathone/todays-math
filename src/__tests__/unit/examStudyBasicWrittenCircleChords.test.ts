import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m3BasicCircleChords } from "@/lib/examStudy/families/reasoning/m3BasicCircleChords";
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
      id: "circle-chords-written-teacher",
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
const difficulty = "기본";
const format = "서술형";
const [radius, nearer] = m3BasicCircleChords.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-equal";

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

type Coord = [number, number];
type Diagram = {
  points: Record<string, Coord>;
  circles: Record<string, { center: string; radius: number }>;
  labels: Record<string, { text: string }>;
  angles: Record<string, { vertex: string; points: string[]; right: boolean }>;
};
const between = (start: Coord, end: Coord): Coord => [
  end[0] - start[0],
  end[1] - start[1],
];
const dot = (u: Coord, v: Coord) => u[0] * v[0] + u[1] * v[1];
const squaredLength = (v: Coord) => dot(v, v);

function diagram(item: ExamStudyDraft) {
  expect(item.figureSpec).not.toBeNull();
  return item.figureSpec as Diagram;
}

function checkFoot(fig: Diagram, a: string, b: string, foot: string) {
  const { points } = fig;
  const { radius, center } = fig.circles.circle;
  expect(center).toBe("O");
  expect(squaredLength(between(points.O, points[a]))).toBe(radius ** 2);
  expect(squaredLength(between(points.O, points[b]))).toBe(radius ** 2);
  expect(between(points[a], points[foot])).toEqual(
    between(points[foot], points[b]),
  );
  expect(
    Math.abs(
      dot(between(points[foot], points.O), between(points[foot], points[a])),
    ),
  ).toBe(0);
  expect(fig.angles["right" + foot]).toMatchObject({
    vertex: foot,
    right: true,
  });
}

function checkRadius(item: ExamStudyDraft) {
  const [, half, distance] =
    /\\overline\{\\mathrm\{AM\}\}=(\d+).*\\overline\{\\mathrm\{OM\}\}=(\d+)/
      .exec(item.content)!
      .map(Number);
  const [, chord, r] = /\\overline\{\\mathrm\{AB\}\}=(\d+).*반지름은 \$(\d+)\$/
    .exec(item.answer)!
    .map(Number);
  const fig = diagram(item);
  checkFoot(fig, "A", "B", "M");

  // Match the ratios in the printed input and answer to the coordinate
  // geometry without using the author's Pythagorean search.
  const drawnHalf = Math.sqrt(
    squaredLength(between(fig.points.A, fig.points.M)),
  );
  const drawnDistance = Math.sqrt(
    squaredLength(between(fig.points.O, fig.points.M)),
  );
  const pixelsPerUnit = drawnHalf / half;
  expect(drawnDistance).toBe(pixelsPerUnit * distance);
  expect(Math.sqrt(squaredLength(between(fig.points.A, fig.points.B)))).toBe(
    pixelsPerUnit * chord,
  );
  expect(fig.circles.circle.radius).toBe(pixelsPerUnit * r);

  // Drop perpendicularity: move O horizontally but keep OM unchanged.
  // The second circle intersection moves, while A, M and both given lengths remain.
  const shift = Math.min(distance / 2, half / 4);
  const closerY = Math.sqrt(distance ** 2 - shift ** 2);
  const substituteRadiusSquared = (half + shift) ** 2 + closerY ** 2;
  const newEndX = half + 2 * shift;
  expect(shift ** 2 + closerY ** 2).toBeCloseTo(distance ** 2);
  expect((newEndX - shift) ** 2 + closerY ** 2).toBeCloseTo(
    substituteRadiusSquared,
  );
  expect(substituteRadiusSquared).toBeGreaterThan(r ** 2);
  expect(newEndX + half).not.toBe(chord);
  // Removing either known leg also admits a different circle.
  expect(Math.hypot(half + 1, distance)).not.toBe(r);
  expect(Math.hypot(half, distance + 1)).not.toBe(r);
  return half < distance;
}

function checkNearer(item: ExamStudyDraft) {
  const [, first, second] = /길이는 각각 \$(\d+)\$, \$(\d+)\$/
    .exec(item.content)!
    .map(Number);
  const [, closer, comparator] =
    /가까운 현은 \$\\overline\{\\mathrm\{(AB|CD)\}\}\$.*\\overline\{\\mathrm\{OM\}\}([<>])\\overline\{\\mathrm\{ON\}\}/.exec(
      item.answer,
    )!;
  const fig = diagram(item);
  checkFoot(fig, "A", "B", "M");
  checkFoot(fig, "C", "D", "N");
  const scale =
    Math.sqrt(squaredLength(between(fig.points.A, fig.points.B))) / first;
  expect(Math.sqrt(squaredLength(between(fig.points.C, fig.points.D)))).toBe(
    scale * second,
  );
  const drawnFirst = squaredLength(between(fig.points.O, fig.points.M));
  const drawnSecond = squaredLength(between(fig.points.O, fig.points.N));
  expect(comparator).toBe(drawnFirst < drawnSecond ? "<" : ">");
  expect(closer).toBe(drawnFirst < drawnSecond ? "AB" : "CD");
  expect(closer).toBe(first > second ? "AB" : "CD");

  // In two different circles the original chord lengths can coexist with
  // the opposite distance ordering: put the longer chord at distance 2
  // and the shorter at distance 1, then choose the radii from those legs.
  const counterDistances = first > second ? [2, 1] : [1, 2];
  const squaredRadii = [first, second].map(
    (length, index) => (length / 2) ** 2 + counterDistances[index] ** 2,
  );
  expect(squaredRadii[0]).not.toBe(squaredRadii[1]);
  expect(counterDistances[0] < counterDistances[1]).not.toBe(
    drawnFirst < drawnSecond,
  );
  // Keeping one chord length and dropping the other allows a shorter or
  // longer chord in the same circle, hence either distance ordering.
  for (const length of [first, second]) {
    const half = length / 2;
    const r = half + 2;
    expect(Math.sqrt(r * r - (half - 1) ** 2)).toBeGreaterThan(
      Math.sqrt(r * r - half ** 2),
    );
    expect(Math.sqrt(r * r - (half + 1) ** 2)).toBeLessThan(
      Math.sqrt(r * r - half ** 2),
    );
  }
  return closer;
}

async function expectStrictFigure(item: ExamStudyDraft) {
  const figure = diagram(item);
  expect(Object.values(figure.points).flat().every(Number.isInteger)).toBe(
    true,
  );
  expect(Number.isInteger(figure.circles.circle.radius)).toBe(true);
  expect(item.content).toContain("\\mathrm{O}");
  expect(item.content).toContain("\\overline{\\mathrm{AB}}");
  const render = await renderFigureSpec(item.figureSpec, { strict: true });
  if (!render.ok) throw new Error(render.error);
  expect(render.droppedDimensions ?? []).toEqual([]);
  expect(render.svg).toMatch(/^<svg /);
  for (const label of Object.keys(figure.points)) {
    expect(figure.labels[label].text).toBe(label);
    expect(render.svg).toContain('data-label="' + label + '"');
  }
  expect(await renderFigureSpec(item.figureSpec, { strict: true })).toEqual(
    render,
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

describe("J30601 basic written circle chords", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const radiusCases = new Set<boolean>();
    const nearNames = new Set<string>();
    for (const family of [radius, nearer]) {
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
        if (family === radius) radiusCases.add(checkRadius(draft));
        else nearNames.add(checkNearer(draft));
        await expectStrictFigure(draft);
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
    expect(radiusCases).toEqual(new Set([true, false]));
    expect(nearNames).toEqual(new Set(["AB", "CD"]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30601",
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
    const all = [existing, radius.id, nearer.id];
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
        if (item.familyId === radius.id) checkRadius(item);
        if (item.familyId === nearer.id) checkNearer(item);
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

    // Already issued recipes from b5da33552 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "873a50417a6e62ba6f290bb981cfe67f86a7775ebd5683e9647d1c6bfb16c674"],
      [18, "a4972bbc8c0a80a98ca200fe0ae04f953ea4b83ed9c4608fe7af27270f96bd79"],
      [79, "6a109277cdd8e61d0f435c62f29d8f4b3b7700a937e26ba9910b7e3e8e546e50"],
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
      familyIds: [radius.id, nearer.id],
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
    expect(rerun.questions).toEqual(result.questions);
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: {
          grade: course,
          chapter: "6. 원의 성질",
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
