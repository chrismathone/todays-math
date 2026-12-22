import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m2BasicInequalitySolving } from "@/lib/examStudy/families/reasoning/m2BasicInequalitySolving";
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
      id: "inequality-solving-written-teacher",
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
const section = "일차부등식의 풀이";
const difficulty = "기본";
const format = "서술형";
const [translation, endpoint] = m2BasicInequalitySolving.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-access-negative-direction";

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

function testTruth(left: number, op: string, right: number) {
  if (op === "\\le") return left <= right;
  if (op === "\\lt") return left < right;
  if (op === "\\ge") return left >= right;
  if (op === "\\gt") return left > right;
  throw Error("Unexpected comparison");
}

function checkTranslation(item: ExamStudyDraft) {
  const [, a, b, relation, c] = /\$(\d+)x([+-]\d+)(\\le|\\gt) (-?\d+)\$/.exec(
    item.content,
  )!;
  const [, addend, left, next, right] =
    /\$(-?\d+)\$이다.*\$(\d+)x(\\le|\\gt) (-?\d+)\$/.exec(item.answer)!;
  const offset = Number(addend);
  expect(Number(left)).toBe(Number(a));
  expect(Number(b) + offset).toBe(0);
  expect(offset).not.toBe(0);

  // Evaluate twice each side. This includes fractional x without floating-point rounding.
  const boundary = 2 * (Number(c) - Number(b));
  const probes = [boundary - 2, boundary, boundary + 2];
  const compareOriginal = (twiceAx: number) =>
    testTruth(twiceAx + 2 * Number(b), relation, 2 * Number(c));
  const original = probes.map(compareOriginal);
  expect(
    probes.map((twiceAx) => testTruth(twiceAx, next, 2 * Number(right))),
  ).toEqual(original);
  expect(Number(right) - Number(c)).toBe(offset);

  // Halfway between the old and new boundary, changing only the left side changes truth.
  const midpoint = boundary - offset;
  expect(testTruth(midpoint, next, 2 * Number(c))).not.toBe(
    compareOriginal(midpoint),
  );
  const reversed = next === "\\le" ? "\\ge" : "\\lt";
  expect(testTruth(probes[0], reversed, 2 * Number(right))).not.toBe(
    original[0],
  );
  return Math.sign(offset);
}

function checkEndpoint(item: ExamStudyDraft) {
  const printed = [
    ...item.content.matchAll(/\$(\d+)x\+(\d+)(\\(?:le|lt|ge|gt)) (-?\d+)\$/g),
  ];
  expect(printed).toHaveLength(2);
  const [, a, b, weak, c] = printed[0]!;
  const [, d, e, strict, f] = printed[1]!;
  expect([a, b, c]).toEqual([d, e, f]);
  const value = Number(/\$x=(-?\d+)\$/.exec(item.answer)![1]);
  const lhs = (x: number) => Number(a) * x + Number(b);
  expect(lhs(value)).toBe(Number(c));
  const inputs = [value - 0.5, value, value + 0.5];
  const firstOnly = inputs.filter(
    (x) =>
      testTruth(lhs(x), weak, Number(c)) &&
      !testTruth(lhs(x), strict, Number(c)),
  );
  expect(firstOnly).toEqual([value]);

  // Suppressing either predicate admits an extra input.
  expect(inputs.filter((x) => testTruth(lhs(x), weak, Number(c)))).toHaveLength(
    2,
  );
  expect(
    inputs.filter((x) => !testTruth(lhs(x), strict, Number(c))),
  ).toHaveLength(2);
  // Including equality in both inequalities eliminates the boundary as a witness.
  expect(
    inputs.filter(
      (x) =>
        testTruth(lhs(x), weak, Number(c)) &&
        !testTruth(lhs(x), weak, Number(c)),
    ),
  ).toEqual([]);
  return weak;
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

describe("J20202 basic written inequality solving", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const additions = new Set<number>();
    const weakRelations = new Set<string>();
    for (const family of [translation, endpoint]) {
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
        expect(draft.figureSpec).toBeNull();
        if (family === translation) additions.add(checkTranslation(draft));
        else weakRelations.add(checkEndpoint(draft));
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
    expect(additions).toEqual(new Set([-1, 1]));
    expect(weakRelations).toEqual(new Set(["\\le", "\\ge"]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20202",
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
    const all = [existing, translation.id, endpoint.id];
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
        if (item.familyId === translation.id) checkTranslation(item);
        if (item.familyId === endpoint.id) checkEndpoint(item);
        if (item.familyId !== existing) expect(item.figureSvg).toBeNull();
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

    // Already issued recipes from c7feac210 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "d4617e73af89a34c8f13dcd0b54e1e60b71886b913093cef4c8f63f717f0902a"],
      [18, "943c6f63a7bb9babaaf48738d5b45963742054e0fde27485362b631fba1dd771"],
      [79, "85b179712a773f12b77e3568338135c0071f2ff897f54d34a91eec4d2c6c57f5"],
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
      familyIds: [translation.id, endpoint.id],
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
          chapter: "2. 부등식",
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
