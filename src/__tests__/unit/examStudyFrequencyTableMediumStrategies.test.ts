import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_FREQUENCY_TABLE_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1FrequencyTableMediumStrategies";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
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
      id: "frequency-table-medium-teacher",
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
const section = "도수분포표";
const format = "객관식";
const [minimumMultiples, tripledValues] =
  M1_FREQUENCY_TABLE_MEDIUM_STRATEGIES_MCQ;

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

describe("J10803 frequency tables, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== minimumMultiples.id && family.id !== tripledValues.id,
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
          (id) => id !== minimumMultiples.id && id !== tripledValues.id,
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
        minimumMultiples.id,
        tripledValues.id,
        "mcq:중1:combined-frequency-with-partial-totals",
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
        for (const family of [minimumMultiples, tripledValues]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeTruthy();
          expect(
            matchesStatisticsFigure(item.figureSpec!, item.figureSvg!),
          ).toBe(true);
          expect(
            matchesStatisticsFigure(
              { ...item.figureSpec!, headers: ["순위", "도수"] },
              item.figureSvg!,
            ),
          ).toBe(false);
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
          expect(question).toContain("data-figure-svg");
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

  it("constructs minimizing records within half-open bins and checks both necessary restrictions", () => {
    for (let index = 0; index < 96; index++) {
      const item = minimumMultiples.generate(98 * index, index % 17);
      const { choices, question } = parseProblemContent(item.content);
      const rows = item.figureSpec?.rows as [string, string, string][];
      const known = Number(/이 중 \$(\d+)\$쪽/.exec(question)?.[1]);
      const divisor = Number(/쪽수가 \$(\d+)\$의 배수/.exec(question)?.[1]);
      const records: number[] = [];
      let lowerBound = 0;
      let withoutKnown = 0;
      let priorUpper: number | undefined;
      rows.forEach(([from, to, count]) => {
        const lo = Number(from),
          hi = Number(to);
        if (priorUpper !== undefined) expect(lo).toBe(priorUpper);
        priorUpper = hi;
        expect(hi - lo).toBe(Number(item.parameters.width));
        const frequency = Number(count);
        const possible = Array.from({ length: hi - lo }, (_, j) => lo + j);
        const nonmultiples = possible.filter((value) => value % divisor !== 0);
        const mustUse = possible.includes(known) ? [known] : [];
        const free = nonmultiples.slice(0, frequency - mustUse.length);
        const required = frequency - free.length - mustUse.length;
        const added = possible
          .filter((value) => value % divisor === 0 && value !== known)
          .slice(0, required);
        expect(added).toHaveLength(required);
        records.push(...mustUse, ...free, ...added);
        lowerBound += Math.max(frequency - nonmultiples.length, mustUse.length);
        withoutKnown += Math.max(frequency - nonmultiples.length, 0);
      });
      expect(new Set(records).size).toBe(records.length);
      expect(records).toContain(known);
      expect(records.filter((value) => value % divisor === 0)).toHaveLength(
        lowerBound,
      );
      expect(withoutKnown).toBe(lowerBound - 1);
      expect(lowerBound).toBeGreaterThan(1); // With repeats, fill all other slots with nonmultiples.
      const answers = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(answers.filter((answer) => answer === lowerBound)).toHaveLength(1);
      expect(
        answers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
      ).toBe(lowerBound);
      for (const mark of CHOICE_MARKS) {
        expect(
          verifyDraft(minimumMultiples, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
      }
    }
  });

  it("enumerates multiplicities and verifies countermodels when either key observation is removed", () => {
    function possibleLists(
      original: number,
      distinct: number,
      maximum: number,
    ) {
      const cases = new Map<string, { once: number; thrice: number }>();
      function visit(
        left: number,
        slots: number,
        once: number,
        thrice: number,
      ) {
        if (slots === 0 && left === 0)
          cases.set(`${once}:${thrice}`, { once, thrice });
        if (slots === 0 || left < slots || left > maximum * slots) return;
        for (let n = 1; n <= maximum; n++) {
          visit(
            left - n,
            slots - 1,
            once + Number(n === 1),
            thrice + Number(n === 3),
          );
        }
      }
      visit(original, distinct, 0, 0);
      return [...cases.values()];
    }

    for (let index = 0; index < 96; index++) {
      const item = tripledValues.generate(103 * index, index % 19);
      const { choices, question } = parseProblemContent(item.content);
      const [, first, last, singletonCount] =
        /\$(\d+)\$쪽 이상 \$(\d+)\$쪽 미만에서 처음에 한 번만 나온 쪽수는 \$(\d+)\$가지/.exec(
          question,
        )!;
      const selected = (
        item.figureSpec?.rows as [string, string, string, string][]
      ).filter(([lower, upper]) => {
        return Number(first) <= Number(lower) && Number(upper) <= Number(last);
      });
      expect(selected).toHaveLength(2);
      const totals = (maximum: number, keepSingles: boolean) => {
        const [a, b] = selected.map(([, , before, after]) =>
          possibleLists(Number(before), Number(after), maximum),
        );
        return new Set(
          a.flatMap((left) =>
            b
              .filter(
                (right) =>
                  !keepSingles ||
                  left.once + right.once === Number(singletonCount),
              )
              .map((right) => left.thrice + right.thrice),
          ),
        );
      };
      const values = totals(3, true);
      expect(values.size).toBe(1);
      expect(totals(3, false).size).toBeGreaterThan(1);
      expect(totals(4, true).size).toBeGreaterThan(1);
      const value = [...values][0];
      const answers = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(answers.filter((answer) => answer === value)).toHaveLength(1);
      expect(
        answers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
      ).toBe(value);
      for (const mark of CHOICE_MARKS) {
        expect(
          verifyDraft(tripledValues, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
      }
    }
  });
});
