import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_RATIONAL_ORDER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1RationalOrderStrategies";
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
      id: "rational-order-teacher",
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

const course = "중1";
const section = "수의 대소관계";
const format = "객관식";
const [span, pairCount] = M1_RATIONAL_ORDER_STRATEGIES_MCQ;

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

describe("J10202 advanced rational order", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== span.id && family.id !== pairCount.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화상",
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
    const difficulty = "심화상";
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
          (id) => id !== span.id && id !== pairCount.id,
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
        span.id,
        pairCount.id,
        "mcq:중1:two-rational-windows",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === span.id || item.familyId === pairCount.id) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [span, pairCount]) {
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

  it("checks the extrema, exact ties and counterexamples when a condition is removed", () => {
    const signsOfLargestInOptimum = new Set<boolean>();
    const equalSignedCardCases = new Set<boolean>();
    for (const family of [span, pairCount]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(-?\d+)\$$/.exec(choice)?.[1]),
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

        const magnitudes = item.parameters.ticks as readonly number[];
        const number = (key: string) => Number(item.parameters[key]);
        expect(magnitudes[0]).toBeGreaterThan(0);
        expect(new Set(magnitudes).size).toBe(magnitudes.length);
        if (family === span) {
          const marker = number("marker");
          const [smallest, second, , , , largest] = magnitudes;
          const width = (negatives: readonly number[]) => {
            const positions = magnitudes.map((value) =>
              negatives.includes(value) ? -value : value,
            );
            return Math.max(...positions) - Math.min(...positions);
          };
          const largestIsNegative = width([marker, largest]);
          const largestIsPositive = width([marker, smallest]);
          expect(answer).toBe(Math.min(largestIsNegative, largestIsPositive));
          expect(largestIsNegative).not.toBe(largestIsPositive);
          signsOfLargestInOptimum.add(largestIsNegative < largestIsPositive);

          // With no forced card, two small magnitudes can go to the left.
          expect(width([smallest, second])).toBeLessThan(answer);
          // With no two-card quota, only the smallest can stay positive.
          expect(width(magnitudes.slice(1))).toBeLessThan(answer);
          continue;
        }

        const a = number("fixedA");
        const b = number("fixedB");
        const observed = number("reported");
        const absoluteCards = [0, ...magnitudes, a, b];
        const scores = new Map<number, number>();
        let smaller = 0;
        for (const absolute of [0, ...magnitudes]) {
          scores.set(absolute, smaller);
          smaller += absoluteCards.filter((value) => value === absolute).length;
        }
        const score = (negativeCards: readonly number[]) =>
          negativeCards.reduce((total, value) => total + scores.get(value)!, 0);
        const singleSolutions = magnitudes.filter(
          (value) => score([a, b, value]) === observed,
        );
        expect(singleSolutions.map((value) => -value)).toEqual([answer]);
        const selected = -answer;
        equalSignedCardCases.add(selected === a || selected === b);
        // The fixed negative card has another card at exactly the same
        // absolute value. Including that boundary would overcount.
        expect(absoluteCards.filter((value) => value <= a).length).toBe(
          scores.get(a)! + 2,
        );
        expect(absoluteCards.filter((value) => value <= b).length).toBe(
          scores.get(b)! + 2,
        );

        // Dropping the pair count leaves each of the five sign placements.
        expect(
          magnitudes.filter((value) => score([a, b, value]) !== observed),
        ).toHaveLength(4);
        // Without the single-negative rule, two other negatives can give that same count.
        const alternatives = magnitudes.flatMap((first, i) =>
          magnitudes
            .slice(i + 1)
            .filter(
              (second) =>
                first !== selected &&
                second !== selected &&
                score([a, b, first, second]) === observed,
            ),
        );
        expect(alternatives.length).toBeGreaterThan(0);
      }
    }
    expect(signsOfLargestInOptimum).toEqual(new Set([false, true]));
    expect(equalSignedCardCases).toEqual(new Set([false, true]));
  }, 30_000);
});
