import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_INEQUALITY_APPLICATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2InequalityApplicationStrategies";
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
      id: "inequality-application-teacher",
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
const format = "객관식";
const [uniformCorrection, lengthTransfer] =
  M2_INEQUALITY_APPLICATION_STRATEGIES_MCQ;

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

describe("J20203 advanced inequality applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== uniformCorrection.id && family.id !== lengthTransfer.id,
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
          (id) => id !== uniformCorrection.id && id !== lengthTransfer.id,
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
        uniformCorrection.id,
        lengthTransfer.id,
        "mcq:중2:opposing-inequality-integer-sum",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === uniformCorrection.id ||
          item.familyId === lengthTransfer.id
        ) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [uniformCorrection, lengthTransfer]) {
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

  it("validates both ends of the range and the triangle boundary with independent calculations", () => {
    const hardestSide = new Set<string>();
    const exactCorrection = new Set<boolean>();
    const exactHalf = new Set<boolean>();
    for (const family of [uniformCorrection, lengthTransfer]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(-?\d+)(?:\\,\\mathrm\{cm\})?\$$/.exec(choice)?.[1]),
        );
        const answer = values[index];
        expect(values.every(Number.isInteger)).toBe(true);
        expect(new Set(values).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          katex.renderToString(value, {
            strict: "error",
            displayMode: type === "display",
          });
        }

        const number = (key: string) => Number(item.parameters[key]);
        if (family === uniformCorrection) {
          const [m, n, a, b, low, high] = [
            "m",
            "n",
            "a",
            "b",
            "low",
            "high",
          ].map(number);
          // Substitute quarter-unit rationals into both sides of the printed
          // inequality. Scale by 24 to keep exact integer comparisons.
          const xs = Array.from(
            { length: 4 * (high - low) + 1 },
            (_, i) => 4 * low + i,
          );
          const difference = (k: number, x: number) =>
            3 * (m * x + 4 * a) + 24 * k - 2 * (n * x + 4 * b);
          const fits = (k: number) => xs.every((x) => difference(k, x) > 0);
          expect(values.filter((k) => fits(k) && !fits(k - 1))).toEqual([
            answer,
          ]);
          const prior = answer - 1;
          const left = difference(prior, 4 * low);
          const right = difference(prior, 4 * high);
          const minimum = Math.min(...xs.map((x) => difference(prior, x)));
          expect(Math.min(left, right)).toBe(minimum);
          hardestSide.add(left < right ? "lower" : "upper");
          exactCorrection.add(minimum === 0);

          // Dropping "all" leaves a valid interior rational for a smaller answer.
          expect(difference(prior, 0)).toBeGreaterThan(0);
          expect(minimum).toBeLessThanOrEqual(0);
          expect(fits(answer)).toBe(true);
          if (minimum === 0) {
            const easierEnd = left === minimum ? 4 * high : 4 * low;
            expect(xs.filter((x) => difference(prior, x) === 0)).toHaveLength(
              1,
            );
            expect(difference(prior, easierEnd)).toBeGreaterThan(0);
          }
          continue;
        }

        const [a, b, c] = ["a", "b", "c"].map(number);
        const half = (a + b + c) / 2;
        const limits = (x: number, loss = 0) => [a - x, b + x - loss, c];
        // A triangle exists exactly when every side is shorter than half
        // the perimeter. Compare twice each length with the integer total.
        const fits = (x: number, loss = 0) =>
          x > 0 &&
          x < a &&
          limits(x, loss).every((length) => 2 * length < a + b + c - loss);
        expect(values.filter((x) => fits(x) && !fits(x - 1))).toEqual([answer]);
        expect(
          limits(answer).every((length) => length > 0 && length < half),
        ).toBe(true);
        expect(a - answer + 1).toBeGreaterThanOrEqual(half);
        expect(fits(1)).toBe(false);
        exactHalf.add(Number.isInteger(half));

        // If changing the join is allowed to shorten the attached piece by
        // two units, the same transfer no longer works, but one more does.
        expect(fits(answer, 2)).toBe(false);
        expect(fits(answer + 1, 2)).toBe(true);
        if (Number.isInteger(half)) {
          const flat = limits(answer - 1).sort((x, y) => x - y);
          expect(flat[0] + flat[1]).toBe(flat[2]);
        }
      }
    }
    expect(hardestSide).toEqual(new Set(["lower", "upper"]));
    expect(exactCorrection).toEqual(new Set([false, true]));
    expect(exactHalf).toEqual(new Set([false, true]));
  }, 30_000);
});
