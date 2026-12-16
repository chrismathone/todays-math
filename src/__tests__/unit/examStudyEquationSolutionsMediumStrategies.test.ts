import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_EQUATION_SOLUTIONS_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1EquationSolutionsMediumStrategies";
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
      id: "equation-solutions-medium-teacher",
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

const course = "중1";
const section = "방정식과 그 해";
const format = "객관식";
const [magnitudes, products] = M1_EQUATION_SOLUTIONS_MEDIUM_STRATEGIES_MCQ;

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

describe("J10304 equation solutions, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== magnitudes.id && family.id !== products.id,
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
          (id) => id !== magnitudes.id && id !== products.id,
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
        magnitudes.id,
        products.id,
        "legacy:mid:1-1|일차방정식의 풀이|83X",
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
        for (const family of [magnitudes, products]) {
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

  function checkChoices(
    family: typeof magnitudes,
    item: ReturnType<typeof magnitudes.generate>,
    answer: number,
    wrong: number[],
  ) {
    const { choices } = parseProblemContent(item.content);
    expect(choices).toHaveLength(5);
    const printedChoices = choices.map((choice) =>
      Number(choice.replace(/\$/g, "")),
    );
    expect(printedChoices.sort((a, b) => a - b)).toEqual(
      [answer, ...wrong].sort((a, b) => a - b),
    );
    for (const [index, mark] of CHOICE_MARKS.entries()) {
      const value = Number(choices[index].replace(/\$/g, ""));
      expect(mark === item.answer).toBe(value === answer);
      expect(verifyDraft(family, { ...item, answer: mark }).valid).toBe(
        value === answer,
      );
    }
    expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/mu);
  }

  it("checks the signed expressions at the printed input and both necessary conditions", () => {
    const answerValues = new Set<number>();
    for (let index = 0; index < 144; index++) {
      const item = magnitudes.generate(113 * index, index % 23);
      const { question } = parseProblemContent(item.content);
      const [scale, offset, rightScale, rightConstant, numerator, denominator] =
        question.match(/\d+/g)!.map(Number);
      expect(scale).toBe(denominator);
      const leftBeforeConstant = scale * (-numerator - offset * denominator);
      const right = -rightScale * numerator + rightConstant * denominator;
      const equalMagnitudes = [];
      for (let constant = -100; constant <= 100; constant++) {
        const left = leftBeforeConstant - constant * denominator;
        if (Math.abs(left) === Math.abs(right))
          equalMagnitudes.push({ constant, equality: left === right });
      }
      expect(equalMagnitudes).toHaveLength(2);
      const matched = equalMagnitudes.filter(({ equality }) => !equality);
      expect(matched).toHaveLength(1);
      const [{ constant: answer }] = matched;
      const accidentallyTrue = equalMagnitudes.find(
        ({ equality }) => equality,
      )!.constant;
      const leftZero = leftBeforeConstant / denominator;
      expect(Math.abs(0)).not.toBe(Math.abs(right));
      expect(leftZero).not.toBe(answer);
      answerValues.add(answer);
      checkChoices(magnitudes, item, answer, [
        accidentallyTrue,
        -answer,
        leftZero,
        right / denominator,
      ]);
    }
    expect(answerValues.size).toBeGreaterThan(12);
  });

  it("enumerates direct product evaluations and checks the overlap of original and added roots", () => {
    const overlap = new Set<boolean>();
    for (let index = 0; index < 144; index++) {
      const item = products.generate(131 * index, index % 29);
      const { question } = parseProblemContent(item.content);
      const [
        scale,
        constant,
        right,
        scaleA,
        first,
        scaleB,
        secondSigned,
        unit,
      ] = question.match(/-?\d+/g)!.map(Number);
      const second = -secondSigned;
      expect([scaleA, scaleB, unit]).toEqual([scale, scale, scale]);
      const valid = [];
      const both = [];
      const onlyA = [];
      const onlyB = [];
      for (let numerator = -100; numerator <= 100; numerator++) {
        const left = numerator + constant;
        const factorA = numerator + first;
        const factorB = numerator - second;
        const satisfiesA = left * factorA === right * factorA;
        const satisfiesB = left * factorB === right * factorB;
        if (satisfiesA && satisfiesB) both.push(numerator);
        if (satisfiesA && !satisfiesB) onlyA.push(numerator);
        if (!satisfiesA && satisfiesB) onlyB.push(numerator);
        if (satisfiesA !== satisfiesB) valid.push(numerator);
      }
      expect(both).toHaveLength(1);
      expect(onlyB).toHaveLength(1);
      const [original] = both;
      const same = onlyA.length === 0;
      overlap.add(same);
      const answer = valid.reduce((sum, value) => sum + value, 0);
      const inclusiveOr = answer + original;
      expect(inclusiveOr).not.toBe(answer);
      const ignoringOriginal = second - first;
      expect(ignoringOriginal === answer).toBe(!same);
      checkChoices(
        products,
        item,
        answer,
        same
          ? [inclusiveOr, original, -onlyB[0], first + second]
          : [inclusiveOr, original, onlyB[0], first + second],
      );
    }
    expect([...overlap].sort()).toEqual([false, true]);
  });
});
