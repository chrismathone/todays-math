import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_SYSTEM_SOLUTION_APPLICATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SystemSolutionApplicationStrategies";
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
      id: "system-solution-application-teacher",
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
const section = "연립방정식의 풀이의 응용";
const format = "객관식";
const [selectReading, chooseElimination] =
  M2_SYSTEM_SOLUTION_APPLICATION_STRATEGIES_MCQ;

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

describe("J20304 system solution applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== selectReading.id && family.id !== chooseElimination.id,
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
          (id) => id !== selectReading.id && id !== chooseElimination.id,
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
        selectReading.id,
        chooseElimination.id,
        "mcq:중2:reconstruct-two-original-system-sides",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === selectReading.id ||
          item.familyId === chooseElimination.id
        ) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [selectReading, chooseElimination]) {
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

  it("selects exactly one attainable reading and detects the need for each domain restriction", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = selectReading.generate(seed, seed % 9);
      const [total, firstY, secondY] = ["total", "firstY", "secondY"].map(
        (key) => Number(item.parameters[key]),
      );
      const orderedReadings = new Set<number>();
      const unorderedReadings = new Set<number>();
      const fractionalReadings = new Set<number>();
      for (let y = 1; firstY * y < total; y++) {
        const twiceX = total - firstY * y;
        const reading = 2 * twiceX + secondY * y;
        if (twiceX % 2 === 0) {
          unorderedReadings.add(reading);
          if (twiceX > 2 * y) orderedReadings.add(reading);
        } else if (twiceX > 2 * y) {
          fractionalReadings.add(reading);
        }
      }
      const choices = numericChoices(item.content);
      const matches = choices.filter((value) => orderedReadings.has(value));
      expect(matches).toHaveLength(1);
      checkChoices(selectReading, item, choices, matches[0]);
      expect(
        choices.filter((value) => unorderedReadings.has(value)),
      ).toHaveLength(2);
      expect(
        choices.filter((value) => fractionalReadings.has(value)),
      ).toHaveLength(1);
    }
  });

  it("tries both operations and verifies the effect of the cap and the minimum cost", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = chooseElimination.generate(seed, seed % 9);
      const [firstX, firstY, firstRhs, secondX, secondY, secondRhs, limit] = [
        "firstX",
        "b",
        "firstRhs",
        "secondX",
        "e",
        "secondRhs",
        "limit",
      ].map((key) => Number(item.parameters[key]));
      const options = [];
      const maxFirst = firstX + secondX + firstY + secondY;
      const maxSecond = maxFirst * Math.max(firstX, firstY);
      for (let first = 1; first <= maxFirst; first++) {
        for (let second = 1; second <= maxSecond; second++) {
          for (const sign of [-1, 1]) {
            const x = first * firstX + sign * second * secondX;
            const y = first * firstY - sign * second * secondY;
            if ((x === 0) === (y === 0)) continue;
            options.push({
              first,
              cost: first + second,
              coefficient: Math.abs(x + y),
              remaining: x === 0 ? "y" : "x",
              rhs: first * firstRhs + sign * second * secondRhs,
            });
          }
        }
      }
      options.sort((a, b) => a.cost - b.cost);
      const withinLimit = options.filter((option) => option.first <= limit);
      const best = withinLimit[0];
      expect(best.remaining).toBe("x");
      expect(
        withinLimit.filter((option) => option.cost === best.cost),
      ).toHaveLength(1);
      const choices = numericChoices(item.content);
      checkChoices(chooseElimination, item, choices, best.coefficient);
      expect(best.rhs % best.coefficient).toBe(0);
      expect(options[0].remaining).toBe("y");
      expect(options[0].first).toBeGreaterThan(limit);
      expect(options[0].cost).toBeLessThan(best.cost);
      expect(choices).toContain(options[0].coefficient);
      expect(
        withinLimit.find((option) => option.cost > best.cost)?.coefficient,
      ).toBe(best.coefficient * 2);
    }
  });
});

function numericChoices(content: string) {
  return parseProblemContent(content).choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
}

function checkChoices(
  family: typeof selectReading,
  item: ReturnType<typeof selectReading.generate>,
  values: number[],
  expected: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  expect(values).toHaveLength(5);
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
}
