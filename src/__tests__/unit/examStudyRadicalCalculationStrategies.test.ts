import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_RADICAL_CALCULATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3RadicalCalculationStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "radical-calculation-teacher",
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
const section = "근호를 포함한 식의 계산";
const format = "객관식";
const [commonAddend, squareOrder] = M3_RADICAL_CALCULATION_STRATEGIES_MCQ;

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

describe("J30103 radical calculation strategies", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== commonAddend.id && family.id !== squareOrder.id,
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
  });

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
          (id) => id !== commonAddend.id && id !== squareOrder.id,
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
        commonAddend.id,
        squareOrder.id,
        "mcq:중3:paired-conjugate-cancellation",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === commonAddend.id ||
          item.familyId === squareOrder.id
        ) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [commonAddend, squareOrder]) {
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
  }, 30_000);

  it("finds the first simultaneous square and checks that both constraints are essential", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = commonAddend.generate(seed, seed % 9);
      const base = Number(item.parameters.base);
      const gap = Number(item.parameters.gap);
      const firstIsSquare = (n: number) =>
        Number.isInteger(Math.sqrt(base + n));
      const secondIsSquare = (n: number) =>
        Number.isInteger(Math.sqrt(base + gap + n));
      let firstBoth = 1;
      while (
        firstBoth < gap ** 2 &&
        !(firstIsSquare(firstBoth) && secondIsSquare(firstBoth))
      ) {
        firstBoth++;
      }
      expect(firstBoth).toBeLessThan(gap ** 2);
      const choices = checkChoices(commonAddend, item, firstBoth);
      expect(
        choices.some(
          (n) => n < firstBoth && firstIsSquare(n) && !secondIsSquare(n),
        ),
      ).toBe(true);
      expect(
        choices.some(
          (n) => n < firstBoth && !firstIsSquare(n) && secondIsSquare(n),
        ),
      ).toBe(true);
      expect(
        choices.some(
          (n) => n > firstBoth && firstIsSquare(n) && secondIsSquare(n),
        ),
      ).toBe(true);
    }
  });

  it("checks both square operation orders with exact integer identities", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = squareOrder.generate(seed, seed % 9);
      const [scale, extension, measured] = [
        "areaMultiplier",
        "extensionSquare",
        "reportedSquare",
      ].map((key) => Number(item.parameters[key]));
      // Squaring the sum of two positive roots leaves an integer
      // test for equality, with no rounding of the intermediate lengths.
      const measures = (a: number, b: number) => {
        const remainder = measured - a - b;
        return remainder > 0 && remainder ** 2 === 4 * a * b;
      };
      expect(scale).toBeGreaterThan(1);
      expect(extension).toBeGreaterThan(0);
      const matchingAreas: number[] = [];
      for (let area = 1; area * scale < measured; area++) {
        if (measures(area * scale, extension)) matchingAreas.push(area);
      }
      expect(matchingAreas).toHaveLength(1);
      const choices = checkChoices(squareOrder, item, matchingAreas[0]);
      const matchingIfLonger = choices.filter((area) =>
        measures(area * scale, extension * scale),
      );
      expect(matchingIfLonger).toHaveLength(1);
      expect(matchingIfLonger[0]).toBeLessThan(matchingAreas[0]);
      // The reversed order adds a larger positive length, so its
      // area is larger for any given starting square.
      for (const area of choices) {
        const scaledSide = Math.sqrt(area * scale);
        const direct = (scaledSide + Math.sqrt(extension)) ** 2;
        const reversed = (scaledSide + Math.sqrt(extension * scale)) ** 2;
        expect(reversed).toBeGreaterThan(direct);
      }
    }
  });
});

function checkChoices(
  family: typeof commonAddend,
  item: ReturnType<typeof commonAddend.generate>,
  expected: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const { choices } = parseProblemContent(item.content);
  expect(choices).toHaveLength(5);
  const pattern =
    family === squareOrder ? /^\$(\d+)\\,\\mathrm\{cm\}\^2\$$/ : /^\$(\d+)\$$/;
  const values = choices.map((choice) => Number(pattern.exec(choice)?.[1]));
  expect(values.every(Number.isInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
  for (const span of findMathSpans(item.content + "\n" + item.solution)) {
    expect(() =>
      katex.renderToString(span.value, { throwOnError: true, strict: "error" }),
    ).not.toThrow();
  }
  return values;
}
