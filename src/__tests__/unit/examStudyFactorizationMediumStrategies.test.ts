import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_FACTORIZATION_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3FactorizationMediumStrategies";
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
      id: "factorization-medium-teacher",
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

const course = "중3";
const section = "인수분해";
const format = "객관식";
const [squareCoefficients, factorAllocation] =
  M3_FACTORIZATION_MEDIUM_STRATEGIES_MCQ;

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

describe("J30202 factorization, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== squareCoefficients.id &&
        family.id !== factorAllocation.id,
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
          (id) => id !== squareCoefficients.id && id !== factorAllocation.id,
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
        squareCoefficients.id,
        factorAllocation.id,
        "mcq:중3:shifted-polynomials-share-known-factors",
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
        for (const family of [squareCoefficients, factorAllocation]) {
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
    family: typeof squareCoefficients,
    item: ReturnType<typeof squareCoefficients.generate>,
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

  it("checks both signed squares by polynomial coefficient convolution", () => {
    const signs = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = squareCoefficients.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [a, constant] = stem
        .match(/P=\(x\^2\+(\d+)x\)\^2\+bx\^2\+cx\+(\d+)/)!
        .slice(1)
        .map(Number);
      const sign = stem.includes("계수 $c$는 양수") ? 1 : -1;
      signs.add(sign);
      const convolve = (first: number[], second: number[]) => {
        const result = Array<number>(first.length + second.length - 1).fill(0);
        first.forEach((left, i) =>
          second.forEach((right, j) => {
            result[i + j] += left * right;
          }),
        );
        return result;
      };
      const base = convolve([0, a, 1], [0, a, 1]);
      const signedSquares = Array.from(
        { length: 2 * constant + 1 },
        (_, i) => i - constant,
      )
        .filter((n) => n ** 2 === constant)
        .map((n) => {
          const squared = convolve([n, a, 1], [n, a, 1]);
          expect(squared.slice(3)).toEqual(base.slice(3));
          return { b: squared[2] - base[2], c: squared[1] };
        });
      expect(signedSquares).toHaveLength(2);
      const [match] = signedSquares.filter(({ c }) => Math.sign(c) === sign);
      const [rejected] = signedSquares.filter(({ c }) => Math.sign(c) !== sign);
      const answer = match.b + match.c;
      expect(rejected.b + rejected.c).toBe(-answer);
      checkChoices(squareCoefficients, item, answer, [
        rejected.b + rejected.c,
        match.b,
        match.c,
        answer / 2,
      ]);
    }
    expect(signs).toEqual(new Set([-1, 1]));
  });

  it("recovers the original polynomial from all normalized allocations and removes each clue", () => {
    for (let index = 0; index < 160; index++) {
      const item = factorAllocation.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [leading, linear, constant, ratio] = stem
        .match(
          /다항식 \$(\d+)x\^2\+(\d+)x\+(\d+)\$.*큰 값이 작은 값의 \$(\d+)\$배/,
        )!
        .slice(1)
        .map(Number);
      const evaluate = (x: number) => leading * x * x + linear * x + constant;
      const offsets = Array.from(
        { length: linear / leading },
        (_, i) => i + 1,
      ).filter((offset) => evaluate(-offset) === 0);
      expect(offsets).toHaveLength(2);
      const [u, v] = offsets;
      const options = Array.from(
        { length: Math.floor(Math.sqrt(leading)) },
        (_, i) => i + 1,
      )
        .filter((low) => leading % low === 0)
        .flatMap((low) => {
          const high = leading / low;
          return [
            [u, v],
            [v, u],
          ].map(([left, right]) => ({
            high,
            low,
            highConstant: high * left,
            lowConstant: low * right,
          }));
        });
      const ratioMatches = options.filter(
        ({ high, low }) => high === ratio * low,
      );
      const orderMatches = options.filter(
        ({ highConstant, lowConstant }) => highConstant < lowConstant,
      );
      const accepted = ratioMatches.filter(
        ({ highConstant, lowConstant }) => highConstant < lowConstant,
      );
      expect(ratioMatches).toHaveLength(2);
      expect(orderMatches.length).toBeGreaterThan(1);
      expect(accepted).toHaveLength(1);
      const [winner] = accepted;
      const answer = winner.high + winner.highConstant;
      for (const { high, low, highConstant, lowConstant } of options) {
        expect([
          high * low,
          high * lowConstant + low * highConstant,
          highConstant * lowConstant,
        ]).toEqual([leading, linear, constant]);
      }
      const shifted = ratioMatches.find((option) => option !== winner)!;
      checkChoices(factorAllocation, item, answer, [
        shifted.high + shifted.highConstant,
        winner.low + winner.lowConstant,
        1 + u,
        winner.highConstant,
      ]);
    }
  });
});
