import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3BasicCenterSpread } from "@/lib/examStudy/families/reasoning/m3BasicCenterSpread";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "center-spread-written-teacher",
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
const section = "대푯값과 산포도";
const difficulty = "기본";
const format = "서술형";
const [zeroSpread, summaryByPurpose] = m3BasicCenterSpread.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-access-signed-spread";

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

const sum = (records: readonly number[]) =>
  records.reduce((accumulator, record) => accumulator + record, 0);

function varianceByRawMoments(records: readonly number[]) {
  const n = records.length;
  return (
    (n * sum(records.map((record) => record ** 2)) - sum(records) ** 2) / n ** 2
  );
}

// Enumerate all integer completions using the raw sum and sum of squares.
// The student's argument about squared deviations applies to real values too.
function integerCompletions(count: number, mean: number, variance: number) {
  const distanceBound = Math.floor(Math.sqrt(count * variance));
  const maximum = mean + distanceBound;
  const expectedSquares = count * (mean ** 2 + variance);
  const matches: number[][] = [];
  const visit = (
    prefix: number[],
    minimum: number,
    remainingSum: number,
    remainingSquares: number,
  ) => {
    if (prefix.length === count - 1) {
      if (
        remainingSum >= minimum &&
        remainingSum <= maximum &&
        remainingSum ** 2 === remainingSquares
      )
        matches.push([...prefix, remainingSum]);
      return;
    }
    const remainingCount = count - prefix.length;
    for (
      let value = minimum;
      value <= maximum && value * remainingCount <= remainingSum;
      value++
    )
      visit(
        [...prefix, value],
        value,
        remainingSum - value,
        remainingSquares - value ** 2,
      );
  };
  visit([], mean - distanceBound, count * mean, expectedSquares);
  return matches;
}

function checkZeroSpread(item: ExamStudyDraft) {
  const [count, mean, ga, na] = [...item.content.matchAll(/\$(\d+)\$/g)].map(
    ([, n]) => Number(n),
  ) as [number, number, number, number];
  const group = ga === 0 ? "가" : "나";
  const variedGroup = group === "가" ? "나" : "가";
  const positiveVariance = Math.max(ga, na);
  expect([ga, na].filter((v) => v === 0)).toHaveLength(1);
  const constant = integerCompletions(count, mean, 0);
  expect(constant).toEqual([Array<number>(count).fill(mean)]);
  const varied = integerCompletions(count, mean, positiveVariance);
  expect(varied.length).toBeGreaterThan(0);
  for (const row of varied) {
    expect(sum(row) / count).toBe(mean);
    expect(varianceByRawMoments(row)).toBe(positiveVariance);
    expect(Math.min(...row)).toBeLessThan(mean);
    expect(Math.max(...row)).toBeGreaterThan(mean);
  }
  expect(item.answer).toContain(`${group} 자료의 모든 측정값은 $${mean}$`);
  expect(item.answer).toContain(
    `${variedGroup} 자료에는 $${mean}$보다 큰 값과 작은 값`,
  );

  // With only the mean, both the constant and varied completions work.
  expect(sum(constant[0]!) / count).toBe(sum(varied[0]!) / count);
  expect(varianceByRawMoments(constant[0]!)).not.toBe(
    varianceByRawMoments(varied[0]!),
  );
  // Without the mean, translating either completion preserves its reported
  // variance and changes the actual values, including the constant level.
  const shifted = varied[0]!.map((record) => record + 2);
  expect(varianceByRawMoments(shifted)).toBe(positiveVariance);
  expect(sum(shifted) / count).toBe(mean + 2);
  expect(integerCompletions(count, mean + 2, 0)).toEqual([
    Array<number>(count).fill(mean + 2),
  ]);
  return group;
}

function balancedRecords(records: number[]) {
  return records.filter(
    (candidate) =>
      records.filter((record) => record < candidate).length ===
      records.filter((record) => record > candidate).length,
  );
}

function checkSummary(item: ExamStudyDraft) {
  const [, numbers] = /차례로 \$([^$]+)\$장/.exec(item.content)!;
  const records = numbers!.split(", ").map(Number);
  expect(records).toHaveLength(5);
  const ranked = balancedRecords(records);
  expect(ranked).toHaveLength(1);
  const center = ranked[0]!;
  const possibleDailyTotals = Array.from(
    { length: Math.max(...records) - Math.min(...records) + 1 },
    (_, i) => Math.min(...records) + i,
  ).filter(
    (daily) =>
      Array<number>(records.length)
        .fill(daily)
        .reduce((a, b) => a + b, 0) === sum(records),
  );
  expect(possibleDailyTotals).toHaveLength(1);
  const daily = possibleDailyTotals[0]!;
  expect(center).not.toBe(daily);
  expect(item.answer).toContain(`중앙값 $${center}$장`);
  expect(item.answer).toContain(`평균 $${daily}$장`);

  // Keeping the rank condition does not keep the total.
  const max = Math.max(...records);
  const largerMax = records.map((value) => (value === max ? value + 5 : value));
  expect(balancedRecords(largerMax)).toEqual([center]);
  expect(sum(largerMax)).toBe(sum(records) + 5);
  // Keeping the total does not keep the middle rank's value.
  const next = Math.min(...records.filter((value) => value > center));
  const change = next - center > 1 ? 1 : -1;
  const shiftedCenter = records.map((value) =>
    value === center ? value + change : value === max ? value - change : value,
  );
  expect(sum(shiftedCenter)).toBe(sum(records));
  expect(balancedRecords(shiftedCenter)).toEqual([center + change]);
  // Variance alone cannot determine either requested value.
  const translated = records.map((value) => value + 2);
  expect(varianceByRawMoments(translated)).toBe(varianceByRawMoments(records));
  expect(balancedRecords(translated)).toEqual([center + 2]);
  expect(sum(translated)).toBe(sum(records) + 10);
  return Math.sign(daily - center);
}

describe("J30701 basic written center and spread", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const constantGroups = new Set<string>();
    const meanOffsets = new Set<number>();
    for (const family of [zeroSpread, summaryByPurpose]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === zeroSpread) constantGroups.add(checkZeroSpread(item));
        else meanOffsets.add(checkSummary(item));

        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
        expect(rubric.totalPoints).toBe(5);
        expect(
          rubric.criteria.map(({ points, role }) => [points, role]),
        ).toEqual([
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
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...item, solution: item.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            content: item.content + " 조건을 바꾸었다.",
          }).valid,
        ).toBe(false);
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(constantGroups).toEqual(new Set(["가", "나"]));
    expect(meanOffsets).toEqual(new Set([-1, 1]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30701",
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
        (row) =>
          row.unitSections.includes(section) &&
          row.formats.includes(format) &&
          row.difficulties.includes(difficulty),
      )
      .map(({ id }) => id);
    expect(new Set(familyIds)).toEqual(
      new Set([existing, zeroSpread.id, summaryByPurpose.id]),
    );

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const base = {
        course,
        difficulty,
        format,
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const response = await POST(practiceRequest({ ...base, familyIds }));
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(familyIds));
      expect(
        familyIds
          .map((id) => result.questions.filter((q) => q.familyId === id).length)
          .sort(),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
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

    for (const [seed, expectedDigest] of [
      [1, "711418e35e93bc069d64f61648db92bb52bd09b85b8362483cfd1f993468fb5e"],
      [18, "bd5a9af3599ee594d74b9deacc2848df0128da64e58fd2a7cddf00a9fe2e6d2e"],
      [79, "ad1a0d27ca28838179c52a26b644c81e4c176ddcca6886d730d2846dc874f82b"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: [existing],
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const printed = await resolve(
        practiceRequest({ recipe, expectedDigest }, true),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: expectedDigest, deliveredCount: 4 },
      });
    }

    const response = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: [zeroSpread.id, summaryByPurpose.id],
        seed: 18,
        count: 2,
        maxPerFamily: 1,
      }),
    );
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    const adoption = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map(({ id }) => id),
    });
    const first = prepareReasoningAdoption(adoption, result);
    const { data: rerun }: { data: ExamStudyGeneration } = await (
      await POST(practiceRequest(adoption.recipe))
    ).json();
    expect(rerun).toEqual(result);
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    expect(first.every((row) => row.figureSvg === null)).toBe(true);
    expect(() =>
      prepareReasoningAdoption(adoption, {
        ...result,
        questions: result.questions.map((item) => ({
          ...item,
          figureSvg: "<svg/>",
        })),
      }),
    ).toThrow("그림");
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "7. 통계", section },
        difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
        figureSvg: item.figureSvg,
      });
    }
  }, 60_000);
});
