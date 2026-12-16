import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_QUADRATIC_EXTREMA_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3QuadraticExtremaMediumStrategies";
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
      id: "quadratic-extrema-medium-teacher",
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
const section = "이차함수의 최댓값과 최솟값";
const format = "객관식";
const [fixedGap, divisibleOutputs] = M3_QUADRATIC_EXTREMA_MEDIUM_STRATEGIES_MCQ;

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

describe("J30403 quadratic extrema, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== fixedGap.id && family.id !== divisibleOutputs.id,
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
          (id) => id !== fixedGap.id && id !== divisibleOutputs.id,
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
        fixedGap.id,
        divisibleOutputs.id,
        "mcq:중3:quadratic-ends-from-range",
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
        for (const family of [fixedGap, divisibleOutputs]) {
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
    family: typeof fixedGap,
    item: ReturnType<typeof fixedGap.generate>,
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

  it("exhausts spaced pairs, both possible winning sides, and the unrestricted counterexample", () => {
    const winners = new Set<number>();
    for (let index = 0; index < 128; index++) {
      const item = fixedGap.generate(101 * index, index % 17);
      const stem = parseProblemContent(item.content).question;
      const [coefficient, center, shift, limit, spacing] = stem
        .match(
          /f\(x\)=(\d*)\(x-(\d+)\)\^2\+(\d+).*0\\le u<v\\le (\d+).*v-u=(\d+)/,
        )!
        .slice(1)
        .map(Number);
      // Quarter-step samples of both inputs use exact integer arithmetic.
      const a = coefficient || 1;
      const scaledF = (x: number) => a * (x - 4 * center) ** 2 + 16 * shift;
      const pairs = Array.from(
        { length: 4 * (limit - spacing) + 1 },
        (_, u) => scaledF(u + 4 * spacing) - scaledF(u),
      );
      expect(
        new Set(pairs.slice(1).map((value, i) => value - pairs[i])).size,
      ).toBe(1);
      const lowGap = Math.min(...pairs);
      const highGap = Math.max(...pairs);
      expect(lowGap).toBeLessThan(0);
      expect(highGap).toBeGreaterThan(0);
      const answer = Math.max(-lowGap, highGap) / 16;
      winners.add(Math.sign(lowGap + highGap));
      const distance = Math.max(center, limit - center);
      const withoutSpacing =
        Math.abs(
          scaledF(4 * (center + (distance === center ? -distance : distance))) -
            scaledF(4 * center),
        ) / 16;
      expect(withoutSpacing).toBeGreaterThan(answer);
      checkChoices(fixedGap, item, answer, [
        Math.min(-lowGap, highGap) / 16,
        withoutSpacing,
        a * spacing * (distance - spacing),
        a * spacing * (2 * distance + spacing),
      ]);
    }
    expect(winners).toEqual(new Set([-1, 1]));
  });

  it("enumerates the output filters and distinguishes real and integer inputs", () => {
    const farSides = new Set<number>();
    for (let index = 0; index < 128; index++) {
      const item = divisibleOutputs.generate(211 * index, index % 17);
      const stem = parseProblemContent(item.content).question;
      const [h, k, left, right, first, second] = stem
        .match(
          /f\(x\)=\(x-(\d+)\)\^2\+(\d+).*\$(-?\d+)\\le x\\le (-?\d+)\$.*\$(\d+)\$의 배수이면서 \$(\d+)\$의 배수/,
        )!
        .slice(1)
        .map(Number);
      farSides.add(Math.sign(right + left - 2 * h));
      const values = Array.from(
        { length: right - left + 1 },
        (_, i) => (left + i - h) ** 2 + k,
      );
      const span = (items: number[]) => Math.max(...items) - Math.min(...items);
      const divisibleBy = (divisor: number) =>
        values.filter((value) => value % divisor === 0);
      const valid = divisibleBy(first).filter((value) => value % second === 0);
      const commonMultiple = first * second;
      // The real input interval contains the vertex and every distance to
      // the farther endpoint. Hence all multiples between extrema occur.
      const realMin =
        commonMultiple * Math.ceil(Math.min(...values) / commonMultiple);
      const realMax =
        commonMultiple * Math.floor(Math.max(...values) / commonMultiple);
      const wrong = [
        Math.max(...valid),
        span(divisibleBy(second)),
        span(divisibleBy(first)),
        realMax - realMin,
      ];
      const answer = span(valid);
      expect(wrong.slice(1).every((value) => value > answer)).toBe(true);
      checkChoices(divisibleOutputs, item, answer, wrong);
    }
    expect(farSides).toEqual(new Set([-1, 1]));
  });
});
