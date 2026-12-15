import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_MEAN_PRICE_INEQUALITY_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2MeanPriceInequalityStrategies";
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
      id: "mean-price-inequality-teacher",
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
const section = "일차부등식의 활용(수, 평균, 정가)";
const format = "객관식";
const [boxMean, listPrice] = M2_MEAN_PRICE_INEQUALITY_STRATEGIES_MCQ;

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

describe("J20204 mean and list price inequality applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== boxMean.id && family.id !== listPrice.id,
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
          (id) => id !== boxMean.id && id !== listPrice.id,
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
        boxMean.id,
        listPrice.id,
        "mcq:중2:minimum-last-two-scores",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === boxMean.id || item.familyId === listPrice.id) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [boxMean, listPrice]) {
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

  it("counts box additions by checking both deviations from the target means", () => {
    const upperEqualities = new Set<boolean>();
    for (let seed = 0; seed < 256; seed++) {
      const item = boxMean.generate(seed, seed % 9);
      const [ownCount, ownMean, newWeight, stock, low, high] = [
        "ownCount",
        "ownMean",
        "newWeight",
        "stock",
        "low",
        "high",
      ].map((key) => Number(item.parameters[key]));
      const counts = Array.from({ length: stock }, (_, i) => i + 1);
      const deviation = (limit: number, extra: number) =>
        ownCount * (ownMean - limit) + extra * (newWeight - limit);
      const accepted = counts.filter(
        (extra) => deviation(low, extra) >= 0 && deviation(high, extra) < 0,
      );
      checkChoices(boxMean, item, accepted.length);
      const first = accepted[0];
      const last = accepted[accepted.length - 1];

      // Each rejected neighbor satisfies the other mean bound and exists in stock.
      expect(first).toBeGreaterThan(1);
      expect(last).toBeLessThan(stock);
      expect(deviation(low, first - 1)).toBeLessThan(0);
      expect(deviation(high, first - 1)).toBeLessThan(0);
      expect(deviation(low, last + 1)).toBeGreaterThanOrEqual(0);
      expect(deviation(high, last + 1)).toBeGreaterThanOrEqual(0);
      upperEqualities.add(deviation(high, last + 1) === 0);
    }
    expect(upperEqualities).toEqual(new Set([true, false]));
  });

  it("counts price points from actual per-notebook payments and both business constraints", () => {
    const previousProfitEqualities = new Set<boolean>();
    let missingDonationsChangesCount = false;
    for (let seed = 0; seed < 256; seed++) {
      const item = listPrice.generate(seed, seed % 9);
      const [
        regular,
        discounted,
        purchased,
        unitCost,
        markdown,
        booth,
        goal,
        buyerLimit,
      ] = [
        "regular",
        "discounted",
        "purchased",
        "unitCost",
        "markdown",
        "booth",
        "goal",
        "buyerLimit",
      ].map((key) => Number(item.parameters[key]));
      const cap = (buyerLimit + markdown) * 1000;
      const wholesale = (purchased * unitCost + booth) * 1000;
      const minimumProfit = goal * 1000;
      const quotes = Array.from(
        { length: buyerLimit + 1 },
        (_, i) => (markdown + 1 + i) * 1000,
      );
      const profit = (quote: number) =>
        regular * (quote - quote / 10) +
        discounted * (((quote - markdown * 1000) * 9) / 10) -
        wholesale;
      const accepted = quotes.filter(
        (quote) => profit(quote) > minimumProfit && quote <= cap,
      );
      checkChoices(listPrice, item, accepted.length);
      const first = accepted[0];
      expect(first).toBeGreaterThan(quotes[0]);
      expect(accepted[accepted.length - 1]).toBe(cap);
      expect(profit(first - 1000)).toBeLessThanOrEqual(minimumProfit);
      expect(profit(cap + 1000)).toBeGreaterThan(minimumProfit);
      previousProfitEqualities.add(profit(first - 1000) === minimumProfit);

      const unpaidCost = (purchased - regular - discounted) * unitCost * 1000;
      if (profit(first - 1000) + unpaidCost > minimumProfit) {
        missingDonationsChangesCount = true;
      }
    }
    expect(previousProfitEqualities).toEqual(new Set([true, false]));
    expect(missingDonationsChangesCount).toBe(true);
  });
});

function checkChoices(
  family: typeof boxMean,
  item: ReturnType<typeof boxMean.generate>,
  expected: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const { choices } = parseProblemContent(item.content);
  expect(choices).toHaveLength(5);
  const values = choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
  expect(values.every(Number.isInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution).not.toMatch(/\?|^(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
  for (const span of findMathSpans(item.content + "\n" + item.solution)) {
    expect(() =>
      katex.renderToString(span.value, { throwOnError: true, strict: "error" }),
    ).not.toThrow();
  }
}
