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
import { m3BasicQuadraticApplications } from "@/lib/examStudy/families/reasoning/m3BasicQuadraticApplications";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "quadratic-applications-written-teacher",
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
const section = "이차방정식의 활용";
const difficulty = "기본";
const format = "서술형";
const [oppositeStarts, sameRateOppositeChanges] =
  m3BasicQuadraticApplications.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-access-consecutive-naturals";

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

const integers = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

function checkOppositeStarts(item: ExamStudyDraft) {
  const [, lengthText, rateText, endText] =
    /길이는 \$(\d+)\\,\\mathrm\{m\}\$.*와 \$(\d+)t\\,\\mathrm\{m\}\$.*출발 후 \$(\d+)\$초인/.exec(
      item.content,
    )!;
  const [length, rate, end] = [lengthText, rateText, endText].map(Number) as [
    number,
    number,
    number,
  ];
  // Give both robots the left endpoint as their coordinate origin.
  const leftPosition = (t: number) => t * t;
  const rightPosition = (t: number) => length - rate * t;
  const times = integers(-length, length).filter(
    (t) => leftPosition(t) === rightPosition(t),
  );
  expect(times).toHaveLength(2);
  expect(times[0]).toBeLessThan(0);
  const time = times[1]!;
  expect(time).toBeGreaterThan(0);
  expect(leftPosition(time)).toBe(rightPosition(time));
  expect([leftPosition(0), rightPosition(0)]).toEqual([0, length]);
  const writingTimes = times.filter((t) => 0 <= t && t <= end);
  const allowed = writingTimes.length === 1;
  expect(item.answer).toBe(
    allowed
      ? `출발 후 $${time}$초에 두 로봇이 나란한 위치에 온다.`
      : "기록하는 동안 두 로봇이 나란한 위치에 오는 시각은 없다.",
  );
  for (const root of times) expect(item.solution).toContain(`$t=${root}$`);
  // As t increases from zero, the left position strictly increases and the
  // right position strictly decreases. The meeting is unique over the reals.
  expect(leftPosition(time - 0.5)).toBeLessThan(rightPosition(time - 0.5));
  expect(leftPosition(time + 0.5)).toBeGreaterThan(rightPosition(time + 0.5));
  expect(leftPosition(end)).toBeLessThan(length);
  expect(rightPosition(end)).toBeGreaterThan(0);

  // Vary the cutoff across its inclusive boundary while keeping both motions.
  expect(times.filter((t) => 0 <= t && t < time)).toEqual([]);
  expect(times.filter((t) => 0 <= t && t <= time)).toEqual([time]);
  // If the robots both started at the left end, their initial positions
  // would already match. The intended relative position is not set.
  expect(leftPosition(0)).toBe(rate * 0);
  expect(leftPosition(0)).not.toBe(rightPosition(0));
  // If their departure were not simultaneous, advancing the second robot's
  // departure could move the meeting to an earlier chosen observation.
  const earlier = time - 1;
  const advance = (length - leftPosition(earlier)) / rate - earlier;
  expect(advance).toBeGreaterThan(0);
  expect(
    Math.abs(leftPosition(earlier) - rightPosition(earlier + advance)),
  ).toBeLessThan(1e-9);
  return allowed;
}

function checkPriceOrder(item: ExamStudyDraft) {
  const [, initialText, firstAction, finalText] =
    /처음 가격은 \$(\d+)\$원이다.*먼저 (올린|내린) 뒤.*마지막 가격은 \$(\d+)\$원/.exec(
      item.content,
    )!;
  const original = Number(initialText);
  const final = Number(finalText);
  const direction = firstAction === "올린" ? 1 : -1;
  // Try hundredths of a percentage point using integer currency numerators.
  // The loss strictly increases as a positive common rate increases.
  const unit = 10_000;
  const applyChanges = (n: number) => {
    const first = original * (unit + direction * n);
    const changedAmount = direction * n * first;
    return first * unit - changedAmount;
  };
  const rates = integers(1, unit - 1).filter(
    (n) => applyChanges(n) === final * unit ** 2,
  );
  expect(rates).toHaveLength(1);
  const magnitude = rates[0]!;
  const rate = magnitude / 100;
  const intermediate = original + (direction * original * magnitude) / unit;
  expect(intermediate - (direction * intermediate * magnitude) / unit).toBe(
    final,
  );
  expect(item.answer).toBe(
    `공통으로 적용한 비율은 $${rate}\\%$이고 첫 번째 변경을 마친 뒤의 가격은 $${intermediate}$원이다.`,
  );
  expect(item.solution).toContain(`$x=-${rate}$`);
  expect(item.solution).toContain(`$x=${rate}$`);

  // Omitting positivity leaves a second algebraic rate, with both moves reversed.
  expect(applyChanges(-magnitude)).toBe(final * unit ** 2);
  // Without the order, the same final price admits a different first price.
  const reverseIntermediate =
    original - (direction * original * magnitude) / unit;
  expect(reverseIntermediate).not.toBe(intermediate);
  expect(
    reverseIntermediate + (direction * reverseIntermediate * magnitude) / unit,
  ).toBe(final);
  // With unequal rates, pick a smaller first move where the same named
  // second move is still possible, and compute its required percentage.
  const alternateFirst =
    direction === -1
      ? (rate + (100 * (original - final)) / original) / 2
      : rate / 2;
  const alternateIntermediate =
    original * (1 + (direction * alternateFirst) / 100);
  const alternateSecond = 100 * direction * (1 - final / alternateIntermediate);
  expect(alternateFirst).not.toBe(rate);
  expect(alternateSecond).toBeGreaterThan(0);
  expect(alternateSecond).toBeLessThan(100);
  expect(alternateSecond).not.toBe(alternateFirst);
  expect(
    alternateIntermediate * (1 - (direction * alternateSecond) / 100),
  ).toBeCloseTo(final, 8);
  // Applying both changes to the starting price would exactly cancel them.
  const initialBasisChange = (direction * original * magnitude) / unit;
  expect(original + initialBasisChange - initialBasisChange).not.toBe(final);
  return direction;
}

describe("J30303 basic written quadratic applications", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const meetingBranches = new Set<boolean>();
    const priceOrders = new Set<number>();
    for (const family of [oppositeStarts, sameRateOppositeChanges]) {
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
        if (family === oppositeStarts)
          meetingBranches.add(checkOppositeStarts(item));
        else priceOrders.add(checkPriceOrder(item));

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
    expect(meetingBranches).toEqual(new Set([false, true]));
    expect(priceOrders).toEqual(new Set([-1, 1]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30303",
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
      new Set([existing, oppositeStarts.id, sameRateOppositeChanges.id]),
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
      [1, "182d1a522ba7eae4c5e75da29c10b019b2ae3cf059c3ac804840c66013a3db0c"],
      [18, "69bd4c9d27c14617f1f530b85bf024076640fdd80f80dcfd25c9ac7a390e0a6b"],
      [79, "0ddc63475477077cf2ed2148dd8c8fcc2bd1874f989287d8bd39c088b31d02d0"],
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
        familyIds: [oppositeStarts.id, sameRateOppositeChanges.id],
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
        unit: { grade: course, chapter: "3. 이차방정식", section },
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
