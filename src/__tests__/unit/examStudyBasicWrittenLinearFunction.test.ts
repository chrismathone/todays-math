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
import { m2BasicLinearFunction } from "@/lib/examStudy/families/reasoning/m2BasicLinearFunction";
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
      id: "linear-function-written-teacher",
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
const section = "일차함수의 식 구하기";
const difficulty = "기본";
const format = "서술형";
const [table, shared] = m2BasicLinearFunction.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-access-point-or-intercept";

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

function checkTable(item: ExamStudyDraft) {
  const [, left, right, first, middle, last] =
    /\\begin\{array\}\{c\|rrr\}x&(-?\d+)&\\square&(-?\d+)\\\\ \\hline y&(-?\d+)&(-?\d+)&(-?\d+)\\end\{array\}/
      .exec(item.content)!
      .map(Number);
  const [, x, a, b] = /빈칸은 \$(-?\d+)\$.*\$y=(-?\d+)x([+-]\d+)\$/
    .exec(item.answer)!
    .map(Number);
  const line = (t: number) => a * t + b;
  expect(left).toBeLessThan(x);
  expect(x).toBeLessThan(right);
  expect([line(left), line(x), line(right)]).toEqual([first, middle, last]);
  // The observed left and right intervals are not interchangeable. In particular
  // averaging the outer inputs will not produce the printed middle output.
  expect(2 * x).not.toBe(left + right);
  expect(2 * middle).not.toBe(first + last);
  expect(a).not.toBe(0);

  // With either outer y cell missing, choose a steeper line through the other.
  // It still has a valid input for the middle y cell, but at a different x.
  const steeper = a + Math.sign(a);
  const throughRight = right + (middle - last) / steeper;
  const throughLeft = left + (middle - first) / steeper;
  expect(throughRight).toBeGreaterThan(x);
  expect(throughRight).toBeLessThan(right);
  expect(throughLeft).toBeGreaterThan(left);
  expect(throughLeft).toBeLessThan(x);

  // Without the middle y cell another x fits in the same column as well.
  expect(x - 1).toBeGreaterThan(left);
  expect(line(x - 1)).not.toBe(middle);
  return x - left > right - x;
}

function checkShared(item: ExamStudyDraft) {
  const [, a, b, multiplier] =
    /첫째 일차함수의 그래프는 직선 \$y=(-?\d+)x([+-]\d+)\$.*변화량의 \$(-?\d+)\$배/
      .exec(item.content)!
      .map(Number);
  const [, newSlope, offset, intersectionY] =
    /\$y=(-?\d+)x([+-]\d+)\$.*\$\(0,(-?\d+)\)\$/.exec(item.answer)!.map(Number);
  const original = (x: number) => a * x + b;
  const generated = (x: number) => newSlope * x + offset;
  const [before, after] = [-2, 3];
  const firstChange = original(after) - original(before);
  const secondChange = generated(after) - generated(before);
  expect(secondChange).toBe(multiplier * firstChange);
  expect(generated(0)).toBe(original(0));
  expect(generated(0)).toBe(intersectionY);

  // Drop the shared y-axis point: a vertical shift preserves all changes.
  const shifted = (x: number) => generated(x) + 1;
  expect(shifted(after) - shifted(before)).toBe(secondChange);
  expect(shifted(0)).not.toBe(intersectionY);
  // Drop the multiplier: another slope through the same y-axis point is valid.
  expect(original(0)).toBe(intersectionY);
  expect(firstChange).not.toBe(secondChange);
  // Scaling actual y-values instead of differences breaks the shared point.
  expect(multiplier * original(0)).not.toBe(intersectionY);
  return Math.sign(multiplier);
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

describe("J20405 basic written linear function", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const gapOrders = new Set<boolean>();
    const directions = new Set<number>();
    for (const family of [table, shared]) {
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
        if (family === table) gapOrders.add(checkTable(draft));
        else directions.add(checkShared(draft));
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
    expect(gapOrders).toEqual(new Set([true, false]));
    expect(directions).toEqual(new Set([-1, 1]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20405",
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
    const all = [existing, table.id, shared.id];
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
        if (item.familyId === table.id) checkTable(item);
        if (item.familyId === shared.id) checkShared(item);
        expect(item.figureSvg).toBeNull();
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

    // Already issued recipes from e6cde527e must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "bd7274c5a20da6c02a9f6a881688f9712beac02fc9989dc5b7b8fe0ea13b3993"],
      [18, "7e82178b03a924ff4188b6020dbf4c24f9d05b4ff208c5a970c04f3d1b4d00d5"],
      [79, "7650a3a1eda39da73a1de28ea8a7098a657ae749b7e8cbb23847380120a393a4"],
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
      familyIds: [table.id, shared.id],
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
