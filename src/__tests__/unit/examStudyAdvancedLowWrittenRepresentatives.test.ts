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
import { m1LowerRepresentatives } from "@/lib/examStudy/families/reasoning/m1LowerRepresentatives";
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
      id: "representatives-written-teacher",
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
const section = "대푯값";
const difficulty = "심화하";
const format = "서술형";
const [pairs, floor] = m1LowerRepresentatives.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-lower-mean-middle";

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

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

function checkPairs(item: ExamStudyDraft) {
  const [, raw] = /일곱 수 \$([\d,]+)\$/.exec(item.content)!;
  const records = raw.split(",").map(Number);
  const choices = [
    ...item.content.matchAll(
      /처리는 \$(\d+)\$(?:과|와) \$(\d+)\$(?:을|를) 골라/g,
    ),
  ].map(([, a, b]) => [Number(a), Number(b)] as const);
  expect(choices).toHaveLength(2);
  const [, first, second] =
    /첫째 처리에서 \$(\d+)\$, 둘째 처리에서 \$(\d+)\$/.exec(item.answer)!;
  const originalMedian = [...records].sort((a, b) => a - b)[3];
  const actual = choices.map(([one, two]) => {
    const keep = records.filter((value) => value !== one && value !== two);
    expect(keep).toHaveLength(5);
    const replacement = (one + two) / 2;
    const updated = [...keep, replacement, replacement];
    expect(sum(updated) / updated.length).toBe(sum(records) / records.length);
    // Compare cumulative counts rather than trusting the solution's ordering.
    const median = records.find((value) => {
      const smaller = updated.filter((other) => other < value).length;
      const atMost = updated.filter((other) => other <= value).length;
      return smaller < 4 && atMost >= 4;
    });
    expect(median).toBeDefined();
    // Without the prescribed mean, replacing both by the original median
    // keeps that median in both cases and changes the overall mean.
    const alternative = [...keep, originalMedian, originalMedian];
    expect(alternative.sort((a, b) => a - b)[3]).toBe(originalMedian);
    expect(sum(alternative)).not.toBe(sum(records));
    return median;
  });
  expect(actual).toEqual([Number(first), Number(second)]);
  expect(actual.filter((v) => v === originalMedian)).toHaveLength(1);
  expect(sum(choices[0])).toBe(sum(choices[1]));
  expect(item.answer).toContain("평균은 두 처리 모두 그대로");
  const changed = actual.find((v) => v !== originalMedian)!;
  return [
    Number(first) === originalMedian,
    Math.sign(changed - originalMedian),
  ].join(":");
}

function checkFloor(item: ExamStudyDraft) {
  const [, raw, low, high] =
    /관측 기록은 \$([\d,]+)\$이다\. 정수 \$t\$는 \$(\d+)\$ 이상 \$(\d+)\$ 이하/.exec(
      item.content,
    )!;
  const records = raw.split(",").map(Number);
  const [, thresholdText, meanText] =
    /\$t=(\d+)\$이고, 그때 평균은 \$(\d+)\$/.exec(item.answer)!;
  const threshold = Number(thresholdText);
  const mean = Number(meanText);
  const lowValue = Number(low);
  const highValue = Number(high);
  const modes = (values: number[]) =>
    [...new Set(values)]
      .map(
        (value) => [value, values.filter((v) => v === value).length] as const,
      )
      .sort(([, a], [, b]) => b - a);
  const candidates = Array.from(
    { length: highValue - lowValue + 1 },
    (_, i) => lowValue + i,
  );
  const outcomes = candidates.map((candidate) => {
    const after = records.map((value) =>
      value < candidate ? candidate : value,
    );
    const top = modes(after);
    return {
      candidate,
      mean: sum(after) / after.length,
      ties: top.filter(([, n]) => n === top[0][1]).map(([value]) => value),
      frequency: top[0][1],
    };
  });
  const strict = outcomes.find(
    ({ candidate, ties }) => ties.length === 1 && ties[0] === candidate,
  );
  expect(strict).toMatchObject({
    candidate: threshold,
    mean,
    ties: [threshold],
  });
  // Dropping uniqueness allows the threshold to tie another mode earlier.
  const tied = outcomes.find(({ candidate, ties }) =>
    ties.includes(candidate),
  )!;
  expect(tied.candidate).toBeLessThan(threshold);
  expect(tied.ties).toHaveLength(2);
  expect(tied.mean).toBeLessThan(mean);
  return tied.frequency;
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

describe("J10801 advanced-low written representative values", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", () => {
    const pairBranches = new Set<string>();
    const floorBranches = new Set<number>();
    for (const [family, count] of [
      [pairs, 64],
      [floor, 32],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < count; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.figureSpec).toBeNull();
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === pairs) pairBranches.add(checkPairs(draft));
        else floorBranches.add(checkFloor(draft));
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
      expect(prompts.size).toBe(count);
    }
    expect(pairBranches).toEqual(
      new Set(["false:-1", "true:-1", "false:1", "true:1"]),
    );
    expect(floorBranches).toEqual(new Set([2, 3]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10801",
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
    const all = [existing, pairs.id, floor.id];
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
        if (item.familyId === pairs.id) checkPairs(item);
        if (item.familyId === floor.id) checkFloor(item);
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

    // Already issued recipes from dde77b623 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "e35b3f3e817dc2525658a130a5443ec0d79e9c757d42e20ab83b507282e20013"],
      [18, "4b2804cdcb84644eed1239a01d43f4689e4e1e18f426cc9436293f9110918c12"],
      [79, "32d809f530ecd3eb10c36a1cb7145f538e592978c057088dd306bc14bec6f828"],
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
      familyIds: [pairs.id, floor.id],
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
          chapter: "8. 통계",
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
