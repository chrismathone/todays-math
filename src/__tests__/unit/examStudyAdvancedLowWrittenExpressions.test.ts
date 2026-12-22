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
import { m1LowerExpressions } from "@/lib/examStudy/families/reasoning/m1LowerExpressions";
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
      id: "expressions-written-teacher",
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
const section = "문자의 사용과 식의 값";
const difficulty = "심화하";
const format = "서술형";
const [markers, sharing] = m1LowerExpressions.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-lower-negative-table";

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

function checkMarkers(item: ExamStudyDraft) {
  const [, left, right, x, y] =
    /왼쪽으로 \$(\d+(?:\.\d+)?)\$미터, 나 표지를 오른쪽으로 \$(\d+(?:\.\d+)?)\$미터.*\$x=(-?\d+(?:\.\d+)?)\$, \$y=(-?\d+(?:\.\d+)?)\$/
      .exec(item.content)!
      .map(Number);
  const [, printedA, printedB, positionA, positionB, ordering, distance] =
    /식은 가 표지 \$x-(\d+(?:\.\d+)?)\$, 나 표지 \$y\+(\d+(?:\.\d+)?)\$.*두 위치는 각각 \$(-?\d+(?:\.\d+)?)\$, \$(-?\d+(?:\.\d+)?)\$.*순서는 (바뀐다|그대로이다).*거리는 \$(\d+(?:\.\d+)?)\$미터/.exec(
      item.answer,
    )!;

  // Follow both movements on a half-metre grid. Their positions are read
  // separately, then the number of grid gaps gives the (unsigned) distance.
  const first = 2 * x;
  const second = 2 * y;
  let arrivedA = first;
  let arrivedB = second;
  for (let step = 0; step < 2 * left; step++) arrivedA--;
  for (let step = 0; step < 2 * right; step++) arrivedB++;
  expect(Number(printedA)).toBe(left);
  expect(Number(printedB)).toBe(right);
  expect(Number(positionA)).toBe(arrivedA / 2);
  expect(Number(positionB)).toBe(arrivedB / 2);
  const passes = Math.sign(first - second) !== Math.sign(arrivedA - arrivedB);
  expect(ordering).toBe(passes ? "바뀐다" : "그대로이다");
  expect(Number(distance)).toBe(Math.abs(arrivedA - arrivedB) / 2);

  // With no direction stated for A, an equal move to the right would also
  // fit the length, but the separation and possibly the order would differ.
  const movedRight = first + 2 * left;
  expect(Math.abs(movedRight - first) / 2).toBe(left);
  expect(Math.abs(movedRight - arrivedB) / 2).not.toBe(Number(distance));
  if (passes) expect(movedRight).toBeGreaterThan(arrivedB);
  return passes;
}

function checkShare(item: ExamStudyDraft) {
  const [, denominator, count, extra, x, y] =
    /\\dfrac\{1\}\{(\d+)\}.*작은 통 \$(\d+)\$개.*각 작은 통에 물 \$(\d+(?:\.\d+)?)\$리터씩.*\$x=(\d+(?:\.\d+)?)\$, \$y=(\d+(?:\.\d+)?)\$/
      .exec(item.content)!
      .map(Number);
  const [, printedDenominator, printedCount, printedExtra, amount] =
    /\\dfrac\{\(x\+y\)-\(x\+y\)\\times\\dfrac\{1\}\{(\d+)\}\}\{(\d+)\}\+(\d+(?:\.\d+)?)\$.+대입하면 \$(\d+(?:\.\d+)?)\$리터/
      .exec(item.answer)!
      .map(Number);

  // Undo the addition, recombine the equal portions, and restore the
  // reserved part. This conservation check determines the amount uniquely.
  const reserved = (x + y) / denominator;
  expect(printedDenominator).toBe(denominator);
  expect(printedCount).toBe(count);
  expect(printedExtra).toBe(extra);
  expect(count * (amount - extra) + reserved).toBe(x + y);
  expect(amount).toBeGreaterThan(extra);

  // If the same small amount were added once to the large container, the
  // total added would be lower and split across all the small containers.
  const addedOnce = (x + y - reserved + extra) / count;
  expect(amount - addedOnce).toBeCloseTo((extra * (count - 1)) / count, 8);
  expect(addedOnce).toBeLessThan(amount);
  // Without the requirement that the fraction applies to the combined
  // water, taking it just from x is a different possible allocation.
  const usingFirstOnly = (x + y - x / denominator) / count + extra;
  expect(usingFirstOnly).toBeGreaterThan(amount);
  expect(item.answer).toContain("등분되므로");
  return count;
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

describe("J10301 advanced-low written expressions", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const markerOrders = new Set<boolean>();
    const shares = new Set<number>();
    for (const family of [markers, sharing]) {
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
        if (family === markers) markerOrders.add(checkMarkers(draft));
        else shares.add(checkShare(draft));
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
    expect(markerOrders).toEqual(new Set([true, false]));
    expect(shares).toEqual(new Set([2, 3]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10301",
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
    const all = [existing, markers.id, sharing.id];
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
        if (item.familyId === markers.id) checkMarkers(item);
        if (item.familyId === sharing.id) checkShare(item);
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

    // Already issued recipes from a89a36175 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "14bbff6c2c13cb491cfb62e0f6794ad542faeb42ab4bc364d67aa20d8705ba36"],
      [18, "9b8e6d4e192b01aef2e32e4962fa5699360c2966ab9e578c5a61c880e33e1c32"],
      [79, "f26a2fb4ca2cf11d90dce35a8246cf3e7fc0d02f775cd795b3a515b0f8d2977d"],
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
      familyIds: [markers.id, sharing.id],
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
          chapter: "3. 방정식",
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
