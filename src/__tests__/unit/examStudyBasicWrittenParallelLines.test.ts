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
import { m1BasicParallelLines } from "@/lib/examStudy/families/reasoning/m1BasicParallelLines";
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
      id: "parallel-lines-written-teacher",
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
const difficulty = "기본";
const format = "서술형";
const [alternate, corresponding] = m1BasicParallelLines.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-three-crossings";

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

type Vec = [number, number];
const negate = ([x, y]: Vec): Vec => [-x, -y];
const subtract = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const cross = (a: Vec, b: Vec) => a[0] * b[1] - a[1] * b[0];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];

function direction(degrees: number): Vec {
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

function measureAngle(a: Vec, b: Vec) {
  return (Math.atan2(Math.abs(cross(a, b)), dot(a, b)) * 180) / Math.PI;
}

function checkAlternate(item: ExamStudyDraft) {
  const [, ray, size] = /\\angle\\mathrm\{([AB])PQ\}=(\d+)\^\{\\circ\}/.exec(
    item.content,
  )!;
  const [, chosen, upper, lower] =
    /엇각에 해당하는 것은 \$\\angle\\mathrm\{(CQP|PQD)\}\$.*\\angle\\mathrm\{CQP\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{PQD\}=(\d+)\^\{\\circ\}/.exec(
      item.answer,
    )!;
  const a = direction(ray === "A" ? Number(size) : 180 - Number(size));
  const c = a;
  const d = negate(c);
  const west: Vec = [-1, 0];

  // Compute from rays in a realization of the printed givens. P→Q points
  // east, Q→P west. The parallel line carries the same upward direction.
  expect(measureAngle(west, c)).toBeCloseTo(Number(upper));
  expect(measureAngle(west, d)).toBeCloseTo(Number(lower));
  const options = [
    { name: "CQP", directions: c },
    { name: "PQD", directions: d },
  ];
  const givenSide = (ray === "A" ? a : negate(a))[1];
  expect(
    options
      .filter((option) => givenSide * option.directions[1] < 0)
      .map((option) => option.name),
  ).toEqual([chosen]);

  // Removing parallelism lets the second direction turn while all other
  // printed incidences stay the same. Both requested angles then change.
  const tilted = direction(
    (ray === "A" ? Number(size) : 180 - Number(size)) + 7,
  );
  expect(Math.abs(cross(a, tilted))).toBeGreaterThan(0.1);
  expect(measureAngle(west, tilted)).not.toBeCloseTo(Number(upper));
  expect(measureAngle(west, negate(tilted))).not.toBeCloseTo(Number(lower));
  const atSameSide = chosen === "CQP" ? Number(lower) : Number(upper);
  expect(atSameSide).not.toBe(Number(size));
  return ray;
}

async function checkSchematic(item: ExamStudyDraft, given: string) {
  const figure = item.figureSpec as {
    points: Record<string, Vec>;
    labels: Record<string, { text: string }>;
    angles: Record<string, { vertex: string; points: string[] }>;
    segments: Record<string, string[]>;
  };
  const { A, B, C, D, E, F, P, Q } = figure.points;
  expect(Object.values(figure.points).flat().every(Number.isInteger)).toBe(
    true,
  );
  expect(cross(subtract(A, B), subtract(C, D))).toBe(0);
  expect(cross(subtract(A, P), subtract(B, P))).toBe(0);
  expect(cross(subtract(C, Q), subtract(D, Q))).toBe(0);
  expect(dot(subtract(A, P), subtract(B, P))).toBeLessThan(0);
  expect(dot(subtract(C, Q), subtract(D, Q))).toBeLessThan(0);
  expect([E[1], P[1], Q[1], F[1]]).toEqual([0, 0, 0, 0]);
  expect(E[0]).toBeLessThan(P[0]);
  expect(P[0]).toBeLessThan(Q[0]);
  expect(Q[0]).toBeLessThan(F[0]);
  for (const point of [A, C]) expect(point[1]).toBeLessThan(0);
  for (const point of [B, D]) expect(point[1]).toBeGreaterThan(0);
  expect(figure.segments).toEqual({
    AB: ["A", "B"],
    CD: ["C", "D"],
    EF: ["E", "F"],
  });
  expect(figure.angles.given).toMatchObject({
    vertex: "P",
    points: [given, "Q"],
  });
  const render = await renderFigureSpec(item.figureSpec, { strict: true });
  if (!render.ok) throw new Error(render.error);
  expect(render.droppedDimensions ?? []).toEqual([]);
  for (const label of "ABCDEFPQ") {
    expect(figure.labels[label]?.text).toBe(label);
    expect(render.svg).toContain(`data-label="${label}"`);
  }
  expect(await renderFigureSpec(item.figureSpec, { strict: true })).toEqual(
    render,
  );
}

function checkCorresponding(item: ExamStudyDraft) {
  const [, a, b] =
    /\\angle\\mathrm\{APE\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{DQF\}=(\d+)\^\{\\circ\}/
      .exec(item.content)!
      .map(Number);
  const givenA = direction(180 - a);
  const companionB = negate(givenA);
  const givenD = direction(-b);
  const east: Vec = [1, 0];
  const west: Vec = [-1, 0];
  expect(measureAngle(givenA, west)).toBeCloseTo(a);
  expect(measureAngle(givenD, east)).toBeCloseTo(b);
  expect(measureAngle(companionB, east)).toBeCloseTo(a);
  const isParallel = Math.abs(cross(companionB, givenD)) < 1e-10;
  expect(item.answer).toContain(String.raw`\angle\mathrm{BPQ}`);
  expect(
    item.answer.endsWith(isParallel ? "서로 평행하다." : "서로 평행하지 않다."),
  ).toBe(true);

  // Keep the first angle, omit the second measurement, and both parallel
  // and nonparallel inclinations remain possible. Equal numeric values alone
  // can also be misleading when one is measured from the other horizontal ray.
  expect(Math.abs(cross(companionB, direction(-a)))).toBeLessThan(1e-10);
  expect(Math.abs(cross(companionB, direction(-a - 10)))).toBeGreaterThan(0.1);
  const differentPosition = direction(a - 180);
  expect(measureAngle(differentPosition, west)).toBeCloseTo(a);
  expect(Math.abs(cross(companionB, differentPosition))).toBeGreaterThan(0.1);
  return isParallel;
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

describe("J10505 basic written parallel lines", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const sides = new Set<string>();
    const decisions = new Set<boolean>();
    for (const family of [alternate, corresponding]) {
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
        if (family === alternate) {
          const ray = checkAlternate(draft);
          sides.add(ray);
          await checkSchematic(draft, ray);
        } else {
          expect(draft.figureSpec).toBeNull();
          decisions.add(checkCorresponding(draft));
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
    expect(sides).toEqual(new Set(["A", "B"]));
    expect(decisions).toEqual(new Set([true, false]));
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
    const all = [existing, alternate.id, corresponding.id];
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
        if (item.familyId === alternate.id) checkAlternate(item);
        if (item.familyId === corresponding.id) checkCorresponding(item);
        if (item.familyId === alternate.id)
          expect(item.figureSvg).toMatch(/^<svg /);
        else expect(item.figureSvg).toBeNull();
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

    // Already issued recipes from 65dce7ae5 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "cff8ed9aaa56f8e3e701cf5616d973b65a05148c6030d6a22848210d03b1eaa7"],
      [18, "8979668a6876fb64fb85f787562ae325623add4ab509c816499e900b13b26898"],
      [79, "b52f670424af92dec3b2ea91cf58425df7820ea09fa518bd99e0b42e61fe8ae9"],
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
      familyIds: [alternate.id, corresponding.id],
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
