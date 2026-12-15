import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_RELATIVE_FREQUENCY_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1RelativeFrequencyMediumStrategies";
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
      id: "relative-frequency-medium-teacher",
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
const section = "상대도수";
const format = "객관식";
const [overlap, sharedGroup] = M1_RELATIVE_FREQUENCY_MEDIUM_STRATEGIES_MCQ;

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

describe("J10806 relative frequencies, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== overlap.id && family.id !== sharedGroup.id,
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
          (id) => id !== overlap.id && id !== sharedGroup.id,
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
        overlap.id,
        sharedGroup.id,
        "legacy:mid:1-2|도수분포표와 상대도수|62W",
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
        for (const family of [overlap, sharedGroup]) {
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
  }, 60_000);

  it("reconstructs the four cells and checks the necessity of each reported share", () => {
    for (let i = 0; i < 128; i++) {
      const item = overlap.generate(97 * i, i % 17);
      const [reading, art, neither] = ["reading", "art", "neither"].map((key) =>
        Number(item.parameters[key]),
      );
      const matching: number[][] = [];
      for (let readingOnly = 0; readingOnly <= reading; readingOnly++) {
        for (let artOnly = 0; artOnly <= art; artOnly++) {
          const doubleCounted = reading - readingOnly;
          if (artOnly + doubleCounted !== art) continue;
          if (readingOnly + artOnly + doubleCounted + neither !== 100) continue;
          matching.push([readingOnly, artOnly, doubleCounted]);
        }
      }
      expect(matching).toHaveLength(1);
      const [left, right, common] = matching[0];
      const percent = (l: number, r: number, c: number) =>
        (100 * c) / (l + r + c);
      expect(publishedValue(item)).toBe(percent(left, right, common));
      expect(percent(left, right - 1, common + 1)).not.toBe(
        publishedValue(item),
      );
      expect(percent(left - 1, right, common + 1)).not.toBe(
        publishedValue(item),
      );
      expect(percent(left - 1, right - 1, common + 1)).not.toBe(
        publishedValue(item),
      );
      expect(common).not.toBe(publishedValue(item));
      for (const answer of CHOICE_MARKS)
        expect(overlap.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });

  it("recomputes both report denominators for every possible shared frequency", () => {
    for (let i = 0; i < 128; i++) {
      const item = sharedGroup.generate(103 * i, i % 19);
      const [firstSize, secondSize, firstYes, secondYes, added] = [
        "firstSize",
        "secondSize",
        "firstYes",
        "secondYes",
        "added",
      ].map((key) => Number(item.parameters[key]));
      expect(secondSize).toBeGreaterThan(firstSize);
      expect(firstYes).toBeGreaterThan(0);
      expect(firstYes).toBeLessThan(firstSize);
      expect(secondYes).toBeLessThan(secondSize);
      const reconstruct = (newSize: number) =>
        Array.from({ length: newSize + 1 }, (_, x) => x).filter(
          (x) =>
            (firstYes + x) / (firstSize + newSize) ===
            (secondYes + x) / (secondSize + newSize),
        );
      const observed = reconstruct(added);
      const chosen = publishedValue(item);
      expect(observed).toEqual([chosen]);
      expect(chosen).toBeGreaterThan(0);
      expect(chosen).toBeLessThan(added);
      expect(reconstruct(added + secondSize - firstSize)).toEqual([
        chosen + secondYes - firstYes,
      ]);
      expect(firstYes / firstSize).not.toBe(secondYes / secondSize);
      for (const answer of CHOICE_MARKS)
        expect(sharedGroup.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });
});

function publishedValue(item: { content: string; answer: string }) {
  const choice = parseProblemContent(item.content).choices[
    CHOICE_MARKS.findIndex((mark) => mark === item.answer)
  ];
  return Number(/^\$(\d+)/.exec(choice)?.[1]);
}
