import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_RATIONAL_ORDER_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1RationalOrderMediumStrategies";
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
      id: "rational-order-medium-teacher",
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
const section = "수의 대소관계";
const format = "객관식";
const [origin, removal] = M1_RATIONAL_ORDER_MEDIUM_STRATEGIES_MCQ;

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

describe("J10202 rational order, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== origin.id && family.id !== removal.id,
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
          (id) => id !== origin.id && id !== removal.id,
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
        origin.id,
        removal.id,
        "legacy:mid:1-1|정수와 유리수|95X",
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
        for (const family of [origin, removal]) {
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
    family: typeof origin,
    item: ReturnType<typeof origin.generate>,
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

  it("replays both orders from both possible signs and checks both strict endpoints", () => {
    const answers = new Set<number>();
    for (let index = 0; index < 128; index++) {
      const item = origin.generate(113 * index, index % 23);
      const { question } = parseProblemContent(item.content);
      const [distance, steps] = question
        .match(/절댓값이 \$\\dfrac\{(\d+)\}.*오른쪽으로 \$(\d+)\$칸/)!
        .slice(1)
        .map(Number);
      const [lower, upper] = question
        .match(/위치의 수는 \$([^$]+)\$보다 크고 \$([^$]+)\$보다 작다/)!
        .slice(1)
        .map((token) =>
          token === "0"
            ? 0
            : Number(token.match(/\{(\d+)\}/)![1]) *
              (token.startsWith("-") ? -1 : 1),
        );
      const paths = [];
      for (const reverseFirst of [true, false]) {
        for (const start of [-distance, distance]) {
          let position = reverseFirst ? -start : start;
          if (!reverseFirst)
            for (let tick = 0; tick < steps; tick++) position++;
          const first = position;
          if (reverseFirst) for (let tick = 0; tick < steps; tick++) position++;
          else position = -position;
          paths.push({ first, final: position });
        }
      }
      const allowed = paths.filter(
        ({ final }) => lower < final && final < upper,
      );
      expect(allowed).toHaveLength(1);
      expect(
        paths.filter(({ final }) => final === lower || final === upper),
      ).toHaveLength(1);
      const [{ first: answer }] = allowed;
      expect(paths.filter(({ final }) => final < upper).length).toBeGreaterThan(
        1,
      );
      expect(paths.filter(({ final }) => final > lower).length).toBeGreaterThan(
        1,
      );
      answers.add(answer);
      checkChoices(origin, item, answer, [
        ...paths
          .filter(({ first }) => first !== answer)
          .map(({ first }) => first),
        steps,
      ]);
    }
    expect(answers.size).toBeGreaterThan(5);
  });

  it("enumerates all retained subsets and checks the negative and strict ordering conditions", () => {
    const answers = new Set<number>();
    for (let index = 0; index < 128; index++) {
      const item = removal.generate(131 * index, index % 29);
      const { question } = parseProblemContent(item.content);
      const cards = question
        .split("$")[1]
        .split(",\\;")
        .map((card) =>
          card === "0"
            ? 0
            : Number(card.match(/\{(\d+)\}/)![1]) *
              (card.startsWith("-") ? -1 : 1),
        )
        .sort((a, b) => a - b);
      expect(new Set(cards).size).toBe(cards.length);
      let best = 0;
      let withoutNegative = 0;
      let allowingEquality = 0;
      let withSmallest = 0;
      for (let mask = 1; mask < 2 ** cards.length; mask++) {
        const selected = cards.filter((_, bit) => mask & (1 << bit));
        const distances = selected.map(Math.abs);
        if (distances.some((value, i) => i > 0 && value < distances[i - 1]))
          continue;
        const negative = selected[0] < 0;
        if (negative)
          allowingEquality = Math.max(allowingEquality, selected.length);
        if (new Set(distances).size !== selected.length) continue;
        withoutNegative = Math.max(withoutNegative, selected.length);
        if (!negative) continue;
        best = Math.max(best, selected.length);
        if (selected[0] === cards[0])
          withSmallest = Math.max(withSmallest, selected.length);
      }
      expect(withoutNegative).toBeGreaterThan(best);
      expect(allowingEquality).toBeGreaterThan(best);
      expect(withSmallest).toBeLessThan(best);
      const answer = cards.length - best;
      answers.add(answer);
      checkChoices(removal, item, answer, [
        cards.length - withoutNegative,
        cards.length - allowingEquality,
        cards.length - withSmallest,
        cards.length - 1,
      ]);
    }
    expect(answers.size).toBe(3);
  });
});
