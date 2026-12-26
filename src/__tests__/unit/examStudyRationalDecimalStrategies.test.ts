import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { checkFullSelection } from "../helpers/fullStudySelection";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_RATIONAL_DECIMAL_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2RationalDecimalStrategies";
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
      id: "rational-decimal-teacher",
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
const section = "유리수와 소수";
const format = "객관식";
const [denominator, division] = M2_RATIONAL_DECIMAL_STRATEGIES_MCQ;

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

// Compare to a common decimal grid using integer arithmetic, independently
// of the generator's factor reasoning and the verifier's long division.
const decimalGrid = BigInt("10000000000000000");

function finiteOnDecimalGrid(numerator: number, denominator: number) {
  return (BigInt(numerator) * decimalGrid) % BigInt(denominator) === BigInt(0);
}

describe("J20101 middle-advanced rational numbers and decimals", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== denominator.id && family.id !== division.id,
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
    // 전체 목록에서는 뒤에 보강된 중등 유형도 기본 출제 대상이다.
    expect(current.questions).toHaveLength(7);
    expect(current).toEqual(previous);
    // 보강 전 목록에서 두 유형만 추가하던 때의 4문항과 판도 그대로 대조한다.
    const original = families.filter(({ id }) => !isLaterStudyBook(id));
    const historical = await generateExamStudy(request, { families: original });
    expect(historical.questions).toHaveLength(4);
    expect(historical).toEqual(
      await generateExamStudy(request, {
        families: oldFamilies.filter(({ id }) => !isLaterStudyBook(id)),
      }),
    );
  });

  it("지금 목록에서 추가 묶음까지 모두 직접 골라 열 문항을 고르게 내고 인쇄한다", async () => {
    await checkFullSelection(course, section, practiceRequest);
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
          !isLaterStudyBook(f.id) &&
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
          (id) => id !== denominator.id && id !== division.id,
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
        denominator.id,
        division.id,
        "mcq:중2:terminating-fractions-after-reduction",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === denominator.id || item.familyId === division.id) {
          expect(item.figureSpec).toBeNull();
          expect(item.figureSvg).toBeFalsy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [denominator, division]) {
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
  }, 30_000);

  it("independently checks the restored denominator and the necessity of both records", () => {
    let incompleteRecordAmbiguities = 0;
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(denominator, seed);
      const { from, to, first, second, lower, upper } =
        item.parameters as Record<string, number>;
      const matches = (d: number) => {
        const hits = [];
        for (let n = from; n <= to; n++) {
          if (finiteOnDecimalGrid(n, d)) hits.push(n);
        }
        return hits;
      };
      const sameRecord = (d: number) => {
        if (!finiteOnDecimalGrid(first, d) || !finiteOnDecimalGrid(second, d)) {
          return false;
        }
        const hits = matches(d);
        return hits.length === 2 && hits[0] === first && hits[1] === second;
      };

      const inRange = Array.from(
        { length: upper - lower + 1 },
        (_, i) => lower + i,
      );
      expect(inRange.filter(sameRecord)).toEqual([correct]);
      expect(values.filter(sameRecord)).toEqual([correct]);
      // Removing the denominator range admits a different value with the same record.
      expect(matches(correct * 2)).toEqual([first, second]);
      // Removing the observations admits the lower endpoint, which gives a different record.
      expect(lower).not.toBe(correct);
      expect(matches(lower)).not.toEqual([first, second]);
      // Reporting two hits without saying they are the only hits can be insufficient.
      if (
        inRange.some(
          (d) =>
            d !== correct &&
            finiteOnDecimalGrid(first, d) &&
            finiteOnDecimalGrid(second, d),
        )
      ) {
        incompleteRecordAmbiguities++;
      }
    }
    expect(incompleteRecordAmbiguities).toBeGreaterThan(0);
  });

  it("independently finds the maximum and checks both decimal conditions and the cap", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, values, correct } = checkOptions(division, seed);
      const { first, second, limit } = item.parameters as Record<
        string,
        number
      >;
      const firstFinite = (n: number) => finiteOnDecimalGrid(first, 10 * n);
      const secondFinite = (n: number) => finiteOnDecimalGrid(second, 10 * n);
      const qualifies = (n: number) => firstFinite(n) && !secondFinite(n);
      const counts = Array.from({ length: limit }, (_, i) => i + 1);
      expect(counts.filter(qualifies).at(-1)).toBe(correct);
      const smaller = values.filter((n) => n !== correct && qualifies(n));
      expect(smaller).toHaveLength(1);
      expect(smaller[0]).toBeLessThan(correct);

      const withOnlyFirst = counts.filter(firstFinite).at(-1)!;
      const withOnlySecond = counts.filter((n) => !secondFinite(n)).at(-1)!;
      expect(withOnlyFirst).toBeGreaterThan(correct);
      expect(withOnlySecond).toBeGreaterThan(correct);
      expect(values).toContain(withOnlyFirst);
      expect(values).toContain(withOnlySecond);
      expect(secondFinite(withOnlyFirst)).toBe(true);
      expect(firstFinite(withOnlySecond)).toBe(false);

      expect(correct * 2).toBeGreaterThan(limit);
      expect(qualifies(correct * 2)).toBe(true);
      expect(values.every((n) => n > 0 && n <= limit)).toBe(true);
    }
  });
});

function checkOptions(
  family: (typeof M2_RATIONAL_DECIMAL_STRATEGIES_MCQ)[number],
  seed: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const item = family.generate(seed, seed % 9);
  const { choices } = parseProblemContent(item.content);
  const values = choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
  const correct =
    values[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
  expect(values.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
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
  return { item, values, correct };
}
