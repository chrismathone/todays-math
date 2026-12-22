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
import { m2BasicPolynomialOperations } from "@/lib/examStudy/families/reasoning/m2BasicPolynomialOperations";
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
      id: "polynomial-operations-written-teacher",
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
const section = "다항식의 곱셈과 나눗셈";
const difficulty = "기본";
const format = "서술형";
const [cancel, division] = m2BasicPolynomialOperations.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-rebuild-dividend";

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

function checkCancellation(item: ExamStudyDraft) {
  const [, a, b, c, d] = /\$(\d+)x\((\d+)x([+-]\d+)y\)([+-]\d+)xy\$/
    .exec(item.content)!
    .map(Number);
  const [, first, second, remaining] =
    /\$(-?\d+)xy\$와 \$(-?\d+)xy\$.*\$(\d+)x\^2\$/
      .exec(item.answer)!
      .map(Number);

  // Match each claimed term to its source, then compare the simplified and
  // unexpanded expressions at probes that separate the variable parts.
  expect(first).toBe(a * c);
  expect(second).toBe(d);
  expect(first).not.toBe(0);
  expect(first + second).toBe(0);
  const probes = [
    [-1, 0],
    [2, -3],
    [2, 1],
  ] as const;
  for (const [x, y] of probes) {
    const expected = remaining * x ** 2;
    expect(a * x * (b * x + c * y) + d * x * y).toBe(expected);
  }
  expect(remaining).toBe(a * b);

  // The two mixed terms are both necessary. Omitting either exposes a
  // dependence on y when x stays the same. An x² term is not interchangeable
  // with an xy term even though they have the same degree.
  const atFixedX = 2;
  for (const result of [first, second]) {
    expect(result * atFixedX * -3).not.toBe(result * atFixedX);
  }
  expect(remaining * atFixedX ** 2).not.toBe(remaining * atFixedX * -3);
  return Math.sign(first);
}

function checkDivision(item: ExamStudyDraft) {
  const [, pointsText, coefficientsText] =
    /후보는 (.+?)이다\. 식 (.+?)의 값을/.exec(item.content)!;
  const points = [...pointsText.matchAll(/\$\((-?\d+),(-?\d+)\)\$/g)].map(
    ([, x, y]) => ({ x: Number(x), y: Number(y) }),
  );
  expect(points).toHaveLength(3);
  const [, a, b, d] = /\((\d+)x\^2y([+-]\d+)xy\)\\div\((\d+)xy\)/
    .exec(coefficientsText)!
    .map(Number);
  const [, x, y, value] = /\$\((-?\d+),(-?\d+)\)\$.*값은 \$(-?\d+)\$/
    .exec(item.answer)!
    .map(Number);
  const eligible = points.filter((point) => point.x !== 0 && point.y !== 0);
  expect(eligible).toEqual([{ x, y }]);

  // Evaluate the original fraction by multiplication with its divisor,
  // and evaluate the two terms of the quotient independently.
  const divisor = d * x * y;
  const dividend = a * x * x * y + b * x * y;
  expect(divisor).not.toBe(0);
  expect(dividend - value * divisor).toBe(0);
  expect(value).toBe((a / d) * x + b / d);
  expect(value).not.toBe((a / d) * x);
  expect(value).not.toBe(b / d);

  // Removing either nonzero check would incorrectly admit one of the
  // zero-divisor candidates, even though the simplified expression has a value.
  const nonzeroX = points.filter((point) => point.x !== 0);
  const nonzeroY = points.filter((point) => point.y !== 0);
  expect(nonzeroX).toHaveLength(2);
  expect(nonzeroY).toHaveLength(2);
  for (const point of points.filter(
    (point) => point.x === 0 || point.y === 0,
  )) {
    expect(Math.abs(d * point.x * point.y)).toBe(0);
    expect(Number.isFinite((a / d) * point.x + b / d)).toBe(true);
  }
  return {
    position: points.findIndex((point) => point.x === x && point.y === y),
    value,
  };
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

describe("J20108 basic written polynomial operations", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const signs = new Set<number>();
    const positions = new Set<number>();
    const results = new Set<number>();
    for (const family of [cancel, division]) {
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
        if (family === cancel) signs.add(checkCancellation(draft));
        else {
          const { position, value } = checkDivision(draft);
          positions.add(position);
          results.add(value);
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
    expect(signs).toEqual(new Set([-1, 1]));
    expect(positions).toEqual(new Set([0, 1, 2]));
    expect(results.has(0)).toBe(true);
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20108",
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
    const all = [existing, cancel.id, division.id];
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
        if (item.familyId === cancel.id) checkCancellation(item);
        if (item.familyId === division.id) checkDivision(item);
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

    // Already issued recipes from 1ae32513f must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "98539f0613a01f81dcb8a241ed41fdf39796ac3dd9ab7d5e4f1081e954a26fea"],
      [18, "d411c3b09d8ad5817b9436b6d8687f7f7341d65d0d398399e90609372c290f97"],
      [79, "9ce2520c6b050a4316b48b9975712626d87bc34e739451c60e7d2156e02d51f9"],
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
      familyIds: [cancel.id, division.id],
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
          chapter: "1. 수와 식",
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
