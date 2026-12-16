import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_EXPONENT_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2ExponentMediumStrategies";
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
      id: "exponent-medium-teacher",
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
const section = "지수법칙";
const format = "객관식";
const [perfectPower, shiftedSum] = M2_EXPONENT_MEDIUM_STRATEGIES_MCQ;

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

describe("J20105 exponent rules", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== perfectPower.id && family.id !== shiftedSum.id,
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
          (id) => id !== perfectPower.id && id !== shiftedSum.id,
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
        perfectPower.id,
        shiftedSum.id,
        "mcq:중2:power-apparent-cancellation",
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
        for (const family of [perfectPower, shiftedSum]) {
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

  it("finds the least multiplier by testing exact positive integer powers", () => {
    for (let seed = 0; seed < 96; seed++) {
      const item = perfectPower.generate(seed * 113, seed % 9);
      const [left, a, right, b, order] = [
        "left",
        "a",
        "right",
        "b",
        "order",
      ].map((key) => Number(item.parameters[key]));
      const product = BigInt(left) ** BigInt(a) * BigInt(right) ** BigInt(b);
      const values = checkChoices(perfectPower, item);
      const validPowers = values
        .filter((m) => hasIntegerPower(product * BigInt(m), order))
        .sort((x, y) => x - y);
      expect(validPowers).toHaveLength(2);
      const [least, larger] = validPowers;
      expect(markedValue(item, values)).toBe(least);
      expect(larger % least).toBe(0);
      // Removing any prime factor from the keyed choice breaks the condition.
      // The test also rejects every smaller multiplier for one representative.
      for (let factor = 2; factor <= least; factor++) {
        if (least % factor === 0) {
          const reduced = product * BigInt(least / factor);
          expect(hasIntegerPower(reduced, order)).toBe(false);
        }
      }
      if (seed === 0) {
        for (let m = 1; m < least; m++)
          expect(hasIntegerPower(product * BigInt(m), order)).toBe(false);
      }
    }
  });

  it("checks the literal sum and the need for consecutive exponents", () => {
    for (let seed = 0; seed < 192; seed++) {
      const item = shiftedSum.generate(seed * 131, seed % 17);
      const [base, start, power] = ["base", "start", "target"].map((key) =>
        Number(item.parameters[key]),
      );
      const b = BigInt(base);
      const target = b ** BigInt(power);
      const offset = b ** BigInt(start);
      const equation = (sum: bigint) => (b - BigInt(1)) * sum + offset;
      const values = checkChoices(shiftedSum, item);
      function terms(count: number) {
        return Array.from({ length: count }, (_, i) => b ** BigInt(start + i));
      }
      const total = (values: bigint[]) =>
        values.reduce((a, next) => a + next, BigInt(0));
      const validCounts = values.filter(
        (count) => equation(total(terms(count))) === target,
      );
      const count = markedValue(item, values);
      expect(validCounts).toEqual([count]);
      // A penultimate power can be unpacked into several smaller terms only
      // when the rule about consecutive powers appearing once is dropped.
      const actual = terms(count);
      const alternative = [...actual];
      const penultimate = count - 2;
      alternative.splice(
        penultimate,
        1,
        ...Array<bigint>(base).fill(actual[penultimate - 1]),
      );
      expect(alternative.length).not.toBe(count);
      expect(equation(total(alternative))).toBe(target);
    }
  });
});

type Family = (typeof M2_EXPONENT_MEDIUM_STRATEGIES_MCQ)[number];
type Item = ReturnType<Family["generate"]>;

function markedValue(item: Item, values: readonly number[]) {
  return values[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
}

function checkChoices(family: Family, item: Item) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(item.figureSpec).toBeNull();
  const values = parseProblemContent(item.content).choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
  expect(values).toHaveLength(5);
  expect(values.every(Number.isSafeInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  for (const mark of CHOICE_MARKS)
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  return values;
}

function hasIntegerPower(value: bigint, order: number) {
  const exponent = BigInt(order);
  const one = BigInt(1);
  const two = BigInt(2);
  let high = one;
  while (high ** exponent < value) high *= two;
  let low = high / two;
  while (low <= high) {
    const middle = (low + high) / two;
    const candidate = middle ** exponent;
    if (candidate === value) return true;
    if (candidate < value) low = middle + one;
    else high = middle - one;
  }
  return false;
}
