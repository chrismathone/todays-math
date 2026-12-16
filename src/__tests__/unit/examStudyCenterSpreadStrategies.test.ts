import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_CENTER_SPREAD_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3CenterSpreadStrategies";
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
      id: "center-spread-teacher",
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
const format = "객관식";
const [removal, minimumVariance] = M3_CENTER_SPREAD_STRATEGIES_MCQ;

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

describe("J30701 center and dispersion", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== removal.id && family.id !== minimumVariance.id,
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
          (id) => id !== removal.id && id !== minimumVariance.id,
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
        removal.id,
        minimumVariance.id,
        "mcq:중3:merged-groups-variance",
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
        for (const family of [removal, minimumVariance]) {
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

  it("checks integer data in each population size and the effect of the removal direction", () => {
    for (let i = 0; i < 128; i++) {
      const item = removal.generate(i * 89, i % 13);
      const [count, mean, variance] = ["count", "mean", "variance"].map((key) =>
        Number(item.parameters[key]),
      );
      const afterCount = count - 1;
      const shift = Math.sqrt(variance / (count * afterCount));
      const profile =
        count === 5 ? [-6, -2, 2, 6] : [-18, -9, 0, 0, 0, 0, 0, 9, 18];
      const values = profile.map((offset) => mean + shift * (offset + 1));
      const removed = mean - afterCount * shift;
      const original = [...values, removed];
      expect(original).toHaveLength(count);
      expect(meanOf(original)).toBe(mean);
      expect(varianceOf(original)).toBe(variance);
      const possibleMeans = original.flatMap((value, index) => {
        const rest = original.filter((_, j) => j !== index);
        return value < mean && varianceOf(rest) === variance
          ? [meanOf(rest)]
          : [];
      });
      expect(possibleMeans).toEqual([meanOf(values)]);
      checkChoices(removal, item, meanOf(values));

      const reflected = original.map((value) => 2 * mean - value);
      const reflectedRemainder = reflected.slice(0, -1);
      expect(reflected.at(-1)).toBeGreaterThan(mean);
      expect(meanOf(reflected)).toBe(mean);
      expect(varianceOf(reflected)).toBe(variance);
      expect(varianceOf(reflectedRemainder)).toBe(variance);
      expect(meanOf(reflectedRemainder)).toBe(mean - shift);
      // If keeping the variance is optional, another below-mean record can be removed.
      const other = original.findIndex(
        (value) => value < mean && value !== removed,
      );
      expect(other).toBeGreaterThanOrEqual(0);
      expect(meanOf(original.filter((_, j) => j !== other))).not.toBe(
        meanOf(values),
      );
    }
  });

  it("enumerates the attainable squared deviations and tests each order condition", () => {
    for (let i = 0; i < 128; i++) {
      const item = minimumVariance.generate(i * 127, i % 17);
      const [median, high, mean] = ["median", "high", "mean"].map((key) =>
        Number(item.parameters[key]),
      );
      const fixed = [median - 1, median, high];
      const answerValues = valuesOf(item);
      const radius = Math.floor(Math.sqrt(Math.max(...answerValues)));
      const candidates = Array.from({ length: 2 * radius + 1 }, (_, j) => {
        const x = mean - radius + j;
        const y = 5 * mean - fixed.reduce((sum, value) => sum + value, 0) - x;
        const all = [...fixed, x, y].sort((a, b) => a - b);
        return {
          x,
          y,
          central: all[2],
          different: new Set(all).size === all.length,
          sumSquares: all.reduce((sum, value) => sum + (value - mean) ** 2, 0),
        };
      }).filter(({ x, y }) => x <= y);
      const valid = candidates.filter(
        ({ central, different }) => central === median && different,
      );
      const answer = Math.min(...valid.map(({ sumSquares }) => sumSquares));
      const optimizers = valid.filter(
        ({ sumSquares }) => sumSquares === answer,
      );
      expect(optimizers.map(({ x, y }) => [x, y])).toEqual([
        [median - 3, high + 1],
      ]);
      expect(
        Math.min(
          ...candidates
            .filter(({ central }) => central === median)
            .map(({ sumSquares }) => sumSquares),
        ),
      ).toBeLessThan(answer);
      expect(
        Math.min(
          ...candidates
            .filter(({ different }) => different)
            .map(({ sumSquares }) => sumSquares),
        ),
      ).toBeLessThan(answer);
      checkChoices(minimumVariance, item, answer);
    }
  });
});

type Family = (typeof M3_CENTER_SPREAD_STRATEGIES_MCQ)[number];
type Item = ReturnType<Family["generate"]>;

function meanOf(values: number[]) {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function varianceOf(values: number[]) {
  const mean = meanOf(values);
  return meanOf(values.map((value) => (value - mean) ** 2));
}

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
