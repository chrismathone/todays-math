import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_PROBABILITY_CALCULATION_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2ProbabilityCalculationMediumStrategies";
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
      id: "probability-calculation-medium-teacher",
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

const course = "중2";
const section = "확률의 계산";
const format = "객관식";
const [recoverCardCounts, symmetricTickets] =
  M2_PROBABILITY_CALCULATION_MEDIUM_STRATEGIES_MCQ;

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

describe("J20904 probability calculations, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== recoverCardCounts.id && family.id !== symmetricTickets.id,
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
          (id) => id !== recoverCardCounts.id && id !== symmetricTickets.id,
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
        recoverCardCounts.id,
        symmetricTickets.id,
        "mcq:중2:draw-without-replacement-two-color-event",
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
        for (const family of [recoverCardCounts, symmetricTickets]) {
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

  it("checks each hidden count against both event observations and the card order", () => {
    for (let index = 0; index < 128; index++) {
      const item = recoverCardCounts.generate(101 * index, index % 17);
      const { question, choices } = parseProblemContent(item.content);
      const size = Number(/각각 카드가 \$(\d+)\$장/.exec(question)?.[1]);
      const fewer = question.includes("둘째 상자보다 적다");
      const observations = [...question.matchAll(/\\dfrac\{(\d+)\}\{(\d+)\}/g)];
      const both = Number(observations[0][1]);
      const neither = Number(observations[1][1]);
      expect(observations.map((item) => Number(item[2]))).toEqual([
        size ** 2,
        size ** 2,
      ]);
      expect(question).toContain(`\\dfrac{k}{${size ** 2}}`);

      const hypotheses = Array.from({ length: size + 1 }, (_, a) =>
        Array.from({ length: size + 1 }, (_, b) => ({
          a,
          b,
          redAOnly: a * (size - b),
          both: a * b,
          neither: size * size - size * (a + b) + a * b,
        })),
      ).flat();
      const ordered = hypotheses.filter(
        ({ a, b }) => a !== b && a < b === fewer,
      );
      const matches = ordered.filter(
        (row) => row.both === both && row.neither === neither,
      );
      expect(matches).toHaveLength(1);
      const [{ redAOnly: correct, a, b }] = matches;
      const redBOnly = (size - a) * b;
      const values = choices.map((choice) =>
        Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([correct, redBOnly, correct + redBOnly, both, neither]),
      );
      expect(values.indexOf(correct)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      expect(
        ordered.some((row) => row.both === both && row.redAOnly !== correct),
      ).toBe(true);
      expect(
        ordered.some(
          (row) => row.neither === neither && row.redAOnly !== correct,
        ),
      ).toBe(true);
      expect(
        hypotheses.some(
          (row) =>
            row.a === b &&
            row.b === a &&
            row.both === both &&
            row.neither === neither &&
            row.redAOnly !== correct,
        ),
      ).toBe(true);
      for (const mark of CHOICE_MARKS)
        expect(
          verifyDraft(recoverCardCounts, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
    }
  });

  it("enumerates the restricted ticket box, checks equality and both endpoints, and names each wrong probability", () => {
    const reducedSum = (a: number, b: number) => {
      const candidates = Array.from({ length: b }, (_, offset) => b - offset);
      return (
        (a + b) /
        candidates.find((divisor) => a % divisor === 0 && b % divisor === 0)!
      );
    };

    for (let index = 0; index < 128; index++) {
      const item = symmetricTickets.generate(103 * index, index % 19);
      const { question, choices } = parseProblemContent(item.content);
      const [, largest, min, max] =
        /두 수는 각각 \$1\$부터 \$(\d+)\$까지.*합이 \$(\d+)\$ 이상 \$(\d+)\$ 이하/.exec(
          question,
        )!;
      const numbers = Array.from(
        { length: Number(largest) },
        (_, position) => position + 1,
      );
      const all = numbers.flatMap((red) =>
        numbers.map((blue) => ({ red, blue, sum: red + blue })),
      );
      const tickets = all.filter(
        ({ sum }) => Number(min) <= sum && sum <= Number(max),
      );
      const wins = tickets.filter(({ red, blue }) => red > blue);
      const ties = tickets.filter(({ red, blue }) => red === blue);
      const noMax = tickets.filter(({ sum }) => sum < Number(max));
      const noMin = all.filter(({ sum }) => sum <= Number(max));
      expect(wins.length * noMin.length).not.toBe(
        tickets.length * noMin.filter(({ red, blue }) => red > blue).length,
      );
      expect(wins.length * noMax.length).not.toBe(
        tickets.length * noMax.filter(({ red, blue }) => red > blue).length,
      );
      expect(ties.length).toBeGreaterThan(0);
      expect(wins.length).toBe(
        tickets.filter(({ red, blue }) => red < blue).length,
      );
      const correct = reducedSum(wins.length, tickets.length);
      const values = choices.map((choice) =>
        Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([
          correct,
          3,
          reducedSum(wins.length, all.length),
          reducedSum(wins.length + ties.length, tickets.length),
          reducedSum(
            noMax.filter(({ red, blue }) => red > blue).length,
            noMax.length,
          ),
        ]),
      );
      expect(values.indexOf(correct)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      for (const mark of CHOICE_MARKS)
        expect(
          verifyDraft(symmetricTickets, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
    }
  });
});
