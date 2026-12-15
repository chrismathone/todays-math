import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_QUADRATIC_FORMULA_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3QuadraticFormulaMediumStrategies";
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
      id: "quadratic-formula-medium-teacher",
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
const section = "이차방정식의 근의 공식과 응용";
const format = "객관식";
const [twoEdits, absoluteEquation] = M3_QUADRATIC_FORMULA_MEDIUM_STRATEGIES_MCQ;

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

describe("J30302 quadratic formula, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== twoEdits.id && family.id !== absoluteEquation.id,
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
          (id) => id !== twoEdits.id && id !== absoluteEquation.id,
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
        twoEdits.id,
        absoluteEquation.id,
        "mcq:중3:quadratic-formula-root-gap",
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
        for (const family of [twoEdits, absoluteEquation]) {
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
    family: typeof twoEdits,
    item: ReturnType<typeof twoEdits.generate>,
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

  it("isolates the correct constant by verifying the reported root's order", () => {
    for (let index = 0; index < 160; index++) {
      const item = twoEdits.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [increase, decrease, root] = stem
        .match(
          /상수항만 \$(\d+)\$만큼.*계수만 \$(\d+)\$만큼.*큰 근이 \$(\d+)\$/,
        )!
        .slice(1)
        .map(Number);
      // Evaluate the first discriminant for each constant that makes the
      // reported number a root of the second edit. Two hits exhaust the
      // real candidates because this condition is quadratic in b.
      const limit = root + decrease * root + increase + 1;
      const hits = Array.from(
        { length: 2 * limit + 1 },
        (_, i) => i - limit,
      ).flatMap((b) => {
        const c = (2 * b + decrease) * root - root ** 2;
        const discr = (2 * b) ** 2 - 4 * (c + increase);
        return discr === 0 ? [{ b, c, other: c / root }] : [];
      });
      expect(hits).toHaveLength(2);
      const [small, big] = hits;
      expect(small.other).toBeLessThan(root);
      expect(big.other).toBeGreaterThan(root);
      for (const { b, c, other } of hits) {
        expect(other ** 2 - (2 * b + decrease) * other + c).toBe(0);
        expect(b ** 2 - 2 * b * b + c + increase).toBe(0);
      }
      const withoutFirst = small.c + 2 * root;
      const withoutSecond = (small.b + 1) ** 2 - increase;
      expect(withoutFirst / root).toBeLessThan(root);
      expect((small.b + 1) ** 2 - withoutSecond - increase).toBe(0);
      expect(withoutFirst).not.toBe(small.c);
      expect(withoutSecond).not.toBe(small.c);
      checkChoices(twoEdits, item, small.c, [
        big.c,
        small.b ** 2,
        small.b ** 2 + increase,
        small.b,
      ]);
    }
  });

  it("brackets each branch root exactly before summing accepted inputs", () => {
    for (let index = 0; index < 160; index++) {
      const item = absoluteEquation.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [h, constant, linear, increase] = stem
        .match(/\(x-(\d+)\)\^2-(\d+)\\right\|=(\d+)\(x-\d+\)\+(\d+)/)!
        .slice(1)
        .map(Number);
      const candidates = (c: number, b: number) => {
        const f = (t: number) => t ** 2 + b * t + c;
        const bound = Math.abs(c) + Math.abs(b) + 1;
        const cells = Array.from(
          { length: 2 * bound },
          (_, index) => index - bound,
        ).filter((left) => f(left) * f(left + 1) < 0);
        expect(cells).toHaveLength(2);
        return cells;
      };
      const [negativePlus, positivePlus] = candidates(
        -constant - increase,
        -linear,
      );
      const [negativeMinus, positiveMinus] = candidates(
        -constant + increase,
        linear,
      );
      for (const negative of [negativePlus, negativeMinus]) {
        expect(linear * (negative + 1) + increase).toBeLessThan(0);
      }
      for (const positive of [positivePlus, positiveMinus]) {
        expect(linear * positive + increase).toBeGreaterThan(0);
      }
      const lowest = h + positiveMinus + 1;
      const greatest = h + positivePlus;
      const included = Array.from(
        { length: greatest - lowest + 1 },
        (_, i) => lowest + i,
      );
      const sum = (values: number[]) =>
        values.reduce((running, value) => running + value, 0);
      const onlyRightBranch = Array.from(
        { length: positivePlus - negativePlus },
        (_, i) => h + negativePlus + 1 + i,
      );
      expect(sum(onlyRightBranch)).not.toBe(sum(included));
      checkChoices(absoluteEquation, item, sum(included), [
        sum(included.slice(1)),
        sum(included) + greatest + 1,
        sum(included.map((v) => v - h)),
        sum(onlyRightBranch),
      ]);
    }
  });
});
