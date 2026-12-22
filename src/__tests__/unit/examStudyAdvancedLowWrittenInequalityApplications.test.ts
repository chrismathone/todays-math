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
import { m2LowerInequalityApplications } from "@/lib/examStudy/families/reasoning/m2LowerInequalityApplications";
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
      id: "inequalities-written-teacher",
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
const section = "일차부등식의 응용";
const difficulty = "심화하";
const format = "서술형";
const [printing, waterAlarm] = m2LowerInequalityApplications.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-lower-integer-agreement";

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

function checkPrint(item: ExamStudyDraft) {
  const [, time, boundary, pause, limit] =
    /한 장을 인쇄하는 데 \$(\d+)\$초.* \$(\d+)\$장 이하를.*기계를 \$(\d+)\$초 동안.* \$(\d+)\$초 안에/
      .exec(item.content)!
      .map(Number);
  const answer = Number(/최대 \$(\d+)\$장/.exec(item.answer)![1]);

  // The two arithmetic progressions of completion times give independent
  // upper bounds. Their valid ranges do not overlap.
  const lastUninterrupted = Math.min(boundary, Math.floor(limit / time));
  const lastInterrupted = Math.floor((limit - pause) / time);
  const canContinue = lastInterrupted > boundary;
  expect(answer).toBe(canContinue ? lastInterrupted : lastUninterrupted);
  const elapsed = (count: number) =>
    count * time + (count > boundary ? pause : 0);
  expect(elapsed(answer)).toBeLessThanOrEqual(limit);
  expect(elapsed(answer + 1)).toBeGreaterThan(limit);

  // Removing the pause always admits more sheets. Requiring it for all
  // counts would eliminate the correct maximum in the no-pause branch.
  expect(Math.floor(limit / time)).toBeGreaterThan(answer);
  if (!canContinue) {
    expect(answer * time).toBeLessThanOrEqual(limit);
    expect(answer * time + pause).toBeGreaterThan(limit);
  }
  return canContinue;
}

function checkAlarm(item: ExamStudyDraft) {
  const [, startA, startB, rateA, rateB, duration, threshold] =
    /가 물통에는 \$(\d+)\$리터, 나 물통에는 \$(\d+)\$리터.*매분 \$(\d+)\$리터, 나 물통에는 매분 \$(\d+)\$리터.*그로부터 \$(\d+)\$분 후까지.*뺀 값이 \$(\d+)\$리터/
      .exec(item.content)!
      .map(Number);
  const includes = /리터 이상이면 경보/.test(item.content);
  const [, early, late, ending] =
    /시작 시각부터 \$(\d+)\$분 후까지와, \$(\d+)\$분 후부터 \$(\d+)\$분/
      .exec(item.answer)!
      .map(Number);
  const crossing = (startA - startB) / (rateB - rateA);
  const halfWidth = threshold / (rateB - rateA);
  // The time windows are symmetric about the equal-volume time. The
  // threshold changes this distance, whereas the faster fill sets its scale.
  const thresholdStep = includes
    ? Math.ceil(halfWidth)
    : Math.floor(halfWidth) + 1;
  expect(ending).toBe(duration);
  expect(crossing).toBe(Math.floor(crossing));
  expect(early).toBe(crossing - thresholdStep);
  expect(late).toBe(crossing + thresholdStep);
  expect(item.answer).toContain(
    "앞 범위에서는 가 물통에, 뒤 범위에서는 나 물통에",
  );
  const signedDifference = (time: number) =>
    startA + rateA * time - (startB + rateB * time);
  const meets = (difference: number) =>
    includes ? difference >= threshold : difference > threshold;
  expect(meets(signedDifference(early))).toBe(true);
  expect(meets(signedDifference(early + 1))).toBe(false);
  expect(meets(-signedDifference(late))).toBe(true);
  expect(meets(-signedDifference(late - 1))).toBe(false);

  // A fixed subtraction order would miss the later interval.
  expect(meets(signedDifference(late))).toBe(false);
  // With no difference threshold, any non-equal pair of quantities would
  // qualify, including the observation one minute from equality.
  const changed = Math.abs(signedDifference(crossing + 1));
  expect(changed).toBeGreaterThan(0);
  expect(meets(changed)).toBe(false);
  if (threshold % (rateB - rateA) === 0) {
    const exact = crossing - halfWidth;
    expect(signedDifference(exact)).toBe(threshold);
    expect(meets(signedDifference(exact))).toBe(includes);
  }
  return { includes, exact: Number.isInteger(halfWidth) };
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

describe("J20203 advanced-low written inequality applications", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const printBranches = new Set<boolean>();
    const alarmBranches = new Set<string>();
    for (const family of [printing, waterAlarm]) {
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
        if (family === printing) printBranches.add(checkPrint(draft));
        else {
          const { includes, exact } = checkAlarm(draft);
          alarmBranches.add([includes, exact].join("+"));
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
    expect(printBranches).toEqual(new Set([true, false]));
    expect(alarmBranches).toEqual(
      new Set(["true+true", "true+false", "false+true", "false+false"]),
    );
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20203",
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
    const all = [existing, printing.id, waterAlarm.id];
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
        if (item.familyId === printing.id) checkPrint(item);
        if (item.familyId === waterAlarm.id) checkAlarm(item);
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

    // Already issued recipes from cdaba7385 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "6f5fbc4c1a7a694999acf0d9adea050a046726d54af2d969ea163118b654c582"],
      [18, "0ed26f7dab115e3a16610549f4b56d1d5652bddccc5c4a1a73dca699c70426d2"],
      [79, "ab10562fe0ab61139397b2ebc837bdce52adf1288459d160c1186a640a3b2292"],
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
      familyIds: [printing.id, waterAlarm.id],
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
