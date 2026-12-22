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
import { m2BasicRepeatingDecimals } from "@/lib/examStudy/families/reasoning/m2BasicRepeatingDecimals";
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
      id: "repeating-decimals-written-teacher",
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
const section = "순환소수의 분수 표현";
const difficulty = "기본";
const format = "서술형";
const [subtraction, firstShift] = m2BasicRepeatingDecimals.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-access-zero-before-cycle";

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

function decimalDigits(numerator: number, denominator: number, places: number) {
  let remainder = numerator % denominator;
  let digits = "";
  for (let index = 0; index < places; index++) {
    const column = remainder * 10;
    digits += Math.floor(column / denominator);
    remainder = column % denominator;
  }
  return digits;
}

function checkSubtraction(item: ExamStudyDraft) {
  if (item.parameters.prefix !== undefined) {
    const [, whole, prefix, printedTail] =
      /\$x=(\d+)\.(\d)(\d{3})\\cdots\$/.exec(item.content)!;
    const [, difference, numerator, denominator] =
      /\$90x=(\d+)\$.*\\dfrac\{(\d+)\}\{(\d+)\}/.exec(item.answer)!.map(Number);
    expect(difference).toBe(numerator);
    expect(denominator).toBe(90);
    expect(Math.floor(numerator / denominator)).toBe(Number(whole));
    expect(decimalDigits(numerator, denominator, 7)).toBe(
      prefix + printedTail.repeat(2),
    );
    expect(((10 - 1) * numerator) % denominator).not.toBe(0);
    expect(((100 - 10) * numerator) % denominator).toBe(0);
    return Number(whole);
  }
  const [, wholeText, tail, shiftedText, shiftedTail, writtenText] =
    /\$x=(\d+)\.(\d{3})\\cdots\$, \$10x=(\d+)\.(\d{3})\\cdots\$.*\$9x=(\d+)\$/.exec(
      item.content,
    )!;
  const [, correction, fraction, denominator] =
    /\$9x=(\d+)\$.*\\dfrac\{(\d+)\}\{(\d+)\}/.exec(item.answer)!.map(Number);
  const whole = Number(wholeText);
  const shifted = Number(shiftedText);
  const written = Number(writtenText);
  expect(correction).toBe(fraction);
  expect(denominator).toBe(9);

  // Reconstruct both printed decimals by long division of the answer.
  // Omitting the smaller integer part makes the resulting ratio too large.
  expect(Math.floor(fraction / denominator)).toBe(whole);
  expect(decimalDigits(fraction, denominator, 9)).toBe(tail.repeat(3));
  expect(Math.floor((10 * fraction) / denominator)).toBe(shifted);
  expect(decimalDigits(10 * fraction, denominator, 9)).toBe(
    shiftedTail.repeat(3),
  );
  expect(written / denominator).toBeGreaterThan(fraction / denominator);

  // A different repeating digit in the shifted record would leave a
  // nonzero fractional remainder even if its whole part were unchanged.
  const changedDigit = (Number(shiftedTail[0]) % 8) + 1;
  const changedDifference = (9 * shifted + changedDigit - fraction) / 9;
  expect(changedDifference).not.toBe(correction);
  expect(Number.isInteger(changedDifference)).toBe(false);
  return whole;
}

function checkShift(item: ExamStudyDraft) {
  const [, printed] = /\$x=0\.(\d{4}|\d{6})\\cdots\$/.exec(item.content)!;
  const periodLength = printed.length / 2;
  const numerator = Number(printed.slice(0, periodLength));
  const denominator = 10 ** periodLength - 1;
  const [, multiplierText, whole, displayedTail] =
    /\$(\d+)x\$이다.*\$(\d+)\.(\d{4}|\d{6})\\cdots\$/.exec(item.answer)!;
  const multiplier = Number(multiplierText);

  // Two fractions have the same fractional part iff they differ by an
  // integer. Multiplication and a remainder test verify all three options.
  expect(
    [10, 100, 1000].filter(
      (option) => ((option - 1) * numerator) % denominator === 0,
    ),
  ).toEqual([multiplier]);
  expect(Math.floor((multiplier * numerator) / denominator)).toBe(
    Number(whole),
  );
  expect(
    decimalDigits(multiplier * numerator, denominator, printed.length),
  ).toBe(displayedTail);
  expect(displayedTail).toBe(printed);

  // Merely moving the decimal point past some digit does not suffice.
  // One fewer step changes the fractional part in every generated case.
  expect(((multiplier / 10 - 1) * numerator) % denominator).not.toBe(0);
  return periodLength;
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

describe("J20103 basic written repeating decimals", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const integerParts = new Set<number>();
    const periodLengths = new Set<number>();
    for (const family of [subtraction, firstShift]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const size = family === subtraction ? 64 : 32;
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(draft.figureSpec).toBeNull();
        if (family === subtraction) integerParts.add(checkSubtraction(draft));
        else periodLengths.add(checkShift(draft));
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
      expect(prompts.size).toBe(size);
    }
    expect(integerParts.size).toBe(8);
    expect(periodLengths).toEqual(new Set([2, 3]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20103",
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
    const all = [existing, subtraction.id, firstShift.id];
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
        if (item.familyId === subtraction.id) checkSubtraction(item);
        if (item.familyId === firstShift.id) checkShift(item);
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

    // Already issued recipes from 84ad97eab must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "b627b9f4f5d1ff0fddde7b9e85f0b20627e84fa7566bc564e5525d9c6948bb70"],
      [18, "d55045ed62d1489b51b72cbdd05777092c673f4a1beaf86c47fb19c0ed54f359"],
      [79, "a308a86a8c6d8626583d8173dd7f603cb13b0fc824900d97a0e59d63b6ce3c95"],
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
      familyIds: [subtraction.id, firstShift.id],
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
