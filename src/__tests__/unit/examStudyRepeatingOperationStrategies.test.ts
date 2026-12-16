import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_REPEATING_OPERATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2RepeatingOperationStrategies";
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
      id: "repeating-operation-teacher",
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
const section = "순환소수를 포함한 식의 계산";
const format = "객관식";
const [equalLengths, commonResult] = M2_REPEATING_OPERATION_STRATEGIES_MCQ;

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

describe("J20104 repeating decimal operations", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== equalLengths.id && family.id !== commonResult.id,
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
          (id) => id !== equalLengths.id && id !== commonResult.id,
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
      [302, true],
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
        equalLengths.id,
        commonResult.id,
        "mcq:중2:mixed-repeating-decimals-common-unit",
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
        for (const family of [equalLengths, commonResult]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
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
  }, 60_000);

  it("enumerates equal lengths and shows why the equal-length and minimum conditions matter", () => {
    for (let i = 0; i < 128; i++) {
      const item = equalLengths.generate(i * 97, i % 13);
      const [recurring, prefix, repeated] = [
        "recurring",
        "prefix",
        "repeated",
      ].map((key) => Number(item.parameters[key]));
      expect(prefix).not.toBe(repeated);
      const [first, second] = [10 * recurring, prefix * 9 + repeated];
      const limit = Math.max(...valuesOf(item));
      const pairs = Array.from({ length: limit }, (_, j) => {
        const firstCount = j + 1;
        return [firstCount, (first * firstCount) / second];
      }).filter(([one, two]) => Number.isInteger(two) && one + two <= limit);
      const answer = Math.min(...pairs.map(([one, two]) => one + two));
      const best = pairs.filter(([one, two]) => one + two === answer);
      expect(best).toHaveLength(1);
      const [[one, two]] = best;
      expect(first * one).toBe(second * two);
      expect(first * (2 * one)).toBe(second * (2 * two));
      expect(2 * (one + two)).toBeGreaterThan(answer);
      expect(first).not.toBe(second);
      expect(answer).toBeGreaterThan(2);
      checkChoices(equalLengths, item, answer);
    }
  });

  it("tries actual inputs and shows why the two calculations must share an input", () => {
    for (let i = 0; i < 128; i++) {
      const item = commonResult.generate(i * 127, i % 17);
      const [a, beforeC, c, d, beforeB, b] = [
        "addDigit",
        "subtractPrefix",
        "subtractDigit",
        "smaller",
        "largerPrefix",
        "largerDigit",
      ].map((key) => Number(item.parameters[key]));
      const added = 10 * a;
      const subtracted = 9 * beforeC + c;
      const firstDivisor = 9 * beforeB + b;
      const secondDivisor = 10 * d;
      const ceiling = secondDivisor * Math.max(...valuesOf(item)) + subtracted;
      const matches: number[] = [];
      for (let input = 1; input <= ceiling; input++) {
        if (
          (input + added) * secondDivisor ===
          (input - subtracted) * firstDivisor
        )
          matches.push(input);
      }
      expect(matches).toHaveLength(1);
      const firstOutput = (matches[0] + added) / firstDivisor;
      const secondOutput = (matches[0] - subtracted) / secondDivisor;
      expect(firstOutput).toBe(secondOutput);
      checkChoices(commonResult, item, firstOutput);

      const otherResult = firstOutput + 1;
      const inputA = otherResult * firstDivisor - added;
      const inputB = otherResult * secondDivisor + subtracted;
      expect((inputA + added) / firstDivisor).toBe(otherResult);
      expect((inputB - subtracted) / secondDivisor).toBe(otherResult);
      expect(inputA).not.toBe(inputB);
    }
  });
});

type Family = (typeof M2_REPEATING_OPERATION_STRATEGIES_MCQ)[number];
type Item = ReturnType<Family["generate"]>;

function valuesOf(item: Item) {
  return parseProblemContent(item.content).choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
}

function checkChoices(family: Family, item: Item, expected: number) {
  expect(item.figureSpec).toBeNull();
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  const values = valuesOf(item);
  expect(values).toHaveLength(5);
  expect(values.every(Number.isSafeInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
  for (const mark of CHOICE_MARKS)
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
}
