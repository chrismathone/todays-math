import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_REAL_NUMBERS_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3RealNumbersMediumStrategies";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "real-numbers-medium-teacher",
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
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => vi.unstubAllEnvs());

const course = "중3";
const section = "무리수와 실수";
const format = "객관식";
const [reducedDenominator, signedNestedRoot] =
  M3_REAL_NUMBERS_MEDIUM_STRATEGIES_MCQ;

function practiceRequest(body: unknown, print = false) {
  return new Request(
    `http://localhost/api/exam/practice${print ? "/resolve" : ""}`,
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

describe("J30102 irrational and real numbers, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== reducedDenominator.id &&
        family.id !== signedNestedRoot.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화중",
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    };
    const current = await generateExamStudy(request, { families });
    const previous = await generateExamStudy(request, {
      families: oldFamilies,
    });
    expect(current.questions).toHaveLength(4);
    expect(current).toEqual(previous);
  }, 45_000);

  it("balances ten directly selected items and pins the print recipe", async () => {
    const difficulty = "심화중";
    const catalog = await GET(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (f) =>
          f.unitSections.includes(section) &&
          f.formats.includes(format) &&
          (!f.difficulties.length || f.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const oldResponse = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: familyIds.filter(
          (id) => id !== reducedDenominator.id && id !== signedNestedRoot.id,
        ),
        seed: 18,
        count: 10,
        maxPerFamily: 4,
      }),
    );
    expect(oldResponse.status).toBe(200);
    const { data: oldSheet }: { data: ExamStudyGeneration } =
      await oldResponse.json();
    expect(oldSheet.deliveredCount).toBe(4);
    const oldPrint = await resolve(
      practiceRequest(
        { recipe: oldSheet.recipe, expectedDigest: oldSheet.digest },
        true,
      ),
    );
    expect(oldPrint.status).toBe(200);
    expect(await oldPrint.json()).toEqual({
      data: { digest: oldSheet.digest, deliveredCount: 4 },
    });
    for (const [seed, balanced] of [
      [1, true],
      [18, true],
      [18, false],
      [79, true],
    ] as const) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          ...(balanced ? { preferDistinctFamilies: true } : {}),
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [
        reducedDenominator.id,
        signedNestedRoot.id,
        "legacy:mid:3-1|무리수와 실수|56W",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [reducedDenominator, signedNestedRoot]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeFalsy();
          expect(item.figureSpec).toBeNull();
          const problem = { ...studyProblem(item), topic: section };
          const question = renderToStaticMarkup(
            createElement(ProblemBody, {
              problem,
              options,
            }),
          );
          const solution = renderToStaticMarkup(
            createElement(AnswerSolution, {
              problem,
              number: 1,
              options,
            }),
          );
          expect(question).toContain('data-choice-layout="2x3"');
          expect(question).not.toContain("data-figure-svg");
          for (const mark of CHOICE_MARKS) expect(question).toContain(mark);
          expect(question).toContain('class="katex"');
          expect(solution).toContain('data-answer-solution="1"');
          expect(solution).toContain(item.answer);
          expect(solution.match(/<br\s*\/?\s*>/g)?.length).toBeGreaterThan(2);
          expect(solution).toContain('class="katex"');
        }
      }
      if (seed === 1 || seed === 18 || seed === 79) {
        const printed = await resolve(
          practiceRequest(
            { recipe: sheet.recipe, expectedDigest: sheet.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: sheet.digest, deliveredCount: 10 },
        });
      }
    }
  }, 105_000);

  it("constructs fractions by the reduced numerator and checks both signed irrational endpoints", () => {
    for (let index = 0; index < 144; index++) {
      const item = reducedDenominator.generate(101 * index, index % 17);
      const { question, choices } = parseProblemContent(item.content);
      const [, largest, printedDen, smallest, wanted] =
        /-\\sqrt\{(\d+)\}<\\dfrac\{n\}\{(\d+)\}<-\\sqrt\{(\d+)\}.*분모가 \$(\d+)\$/.exec(
          question,
        )!;
      const a = Number(smallest),
        b = Number(largest);
      const original = Number(printedDen),
        denominator = Number(wanted);
      const numerators = Array.from(
        { length: original * b },
        (_, index) => index + 1,
      );
      const isInside = (magnitude: number, divisor: number) =>
        a * divisor ** 2 < magnitude ** 2 && magnitude ** 2 < b * divisor ** 2;

      const possibleT = numerators.filter((value) =>
        isInside(value, denominator),
      );
      function coprime(value: number) {
        return !Array.from(
          { length: denominator - 1 },
          (_, index) => index + 2,
        ).some(
          (divisor) => value % divisor === 0 && denominator % divisor === 0,
        );
      }
      const allowed = possibleT.filter(coprime);
      const originalMagnitudes = allowed.map(
        (t) => (original / denominator) * t,
      );
      expect(
        originalMagnitudes.every(
          (n) => Number.isInteger(n) && isInside(n, original),
        ),
      ).toBe(true);
      expect(coprime(possibleT.at(-1)! + 1)).toBe(true);
      expect(isInside(possibleT.at(-1)! + 1, denominator)).toBe(false);
      expect(isInside(1, denominator)).toBe(false);
      const correct = allowed.length;
      const values = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([
          correct,
          correct + 1,
          possibleT.length,
          possibleT.filter((n) => n % 2 !== 0).length,
          numerators.filter((n) => isInside(n, original)).length,
        ]),
      );
      expect(values.indexOf(correct)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      for (const mark of CHOICE_MARKS)
        expect(
          verifyDraft(reducedDenominator, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
    }
  });

  it("checks the real domain before independently classifying each square and fourth power", () => {
    for (let index = 0; index < 144; index++) {
      const item = signedNestedRoot.generate(109 * index, index % 19);
      const { question, choices } = parseProblemContent(item.content);
      const [, first, last] = /\$(\d+)\\le n\\le (\d+)\$인 자연수/.exec(
        question,
      )!;
      expect(question).toContain("짝수이면");
      expect(question).toContain("홀수이면");
      const all = Array.from(
        { length: Number(last) - Number(first) + 1 },
        (_, offset) => Number(first) + offset,
      );
      const roots = Array.from(
        { length: Math.ceil(Math.sqrt(Number(last))) },
        (_, index) => index + 1,
      );
      const squares = new Set(roots.map((root) => root ** 2));
      const fourth = new Set(roots.map((root) => (root ** 2) ** 2));
      const realOuterRoots = all.filter((n) => n % 2 === 0);
      const eligible = realOuterRoots.filter(
        (n) => squares.has(n) && !fourth.has(n),
      );
      const noIrrationalCondition = realOuterRoots.filter((n) =>
        squares.has(n),
      );
      const ignoreSign = all.filter((n) => squares.has(n) && !fourth.has(n));
      const noRationalCondition = realOuterRoots.filter((n) => !fourth.has(n));
      const oppositeClassification = realOuterRoots.filter((n) =>
        fourth.has(n),
      );
      const correct = eligible.length;
      expect(noIrrationalCondition.length).toBeGreaterThan(correct);
      expect(noRationalCondition.length).toBeGreaterThan(correct);
      expect(ignoreSign.length).toBeGreaterThan(correct);
      // An even fourth power meets both reality and rationality, but must be excluded.
      expect(oppositeClassification.length).toBeGreaterThan(0);
      expect(oppositeClassification.every((n) => squares.has(n))).toBe(true);
      const values = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([
          correct,
          noIrrationalCondition.length,
          ignoreSign.length,
          noRationalCondition.length,
          oppositeClassification.length,
        ]),
      );
      expect(values.indexOf(correct)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      for (const mark of CHOICE_MARKS)
        expect(
          verifyDraft(signedNestedRoot, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
    }
  });
});
