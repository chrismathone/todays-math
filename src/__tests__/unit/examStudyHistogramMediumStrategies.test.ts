import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_HISTOGRAM_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1HistogramMediumStrategies";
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
      id: "histogram-medium-teacher",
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
const section = "히스토그램";
const format = "객관식";
const [overlappingTotals, boundarySwitch] = M1_HISTOGRAM_MEDIUM_STRATEGIES_MCQ;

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

describe("J10804 histograms, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== overlappingTotals.id && family.id !== boundarySwitch.id,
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
          (id) => id !== overlappingTotals.id && id !== boundarySwitch.id,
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
        overlappingTotals.id,
        boundarySwitch.id,
        "legacy:mid:1-2|도수분포표와 상대도수|73X",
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
        for (const family of [overlappingTotals, boundarySwitch]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeTruthy();
          expect(
            matchesStatisticsFigure(item.figureSpec!, item.figureSvg!),
          ).toBe(true);
          expect(
            matchesStatisticsFigure(
              { ...item.figureSpec!, xLabel: "(초)" },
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

  it("reconstructs both groups from their overlapping pairs and rejects any second valid answer", () => {
    for (let i = 0; i < 128; i++) {
      const item = overlappingTotals.generate(97 * i, i % 17);
      const {
        width,
        firstTotal,
        secondTotal,
        thirdTotal,
        firstTwoA,
        lastTwoA,
        bothEndsB,
      } = Object.fromEntries(
        Object.entries(item.parameters).map(([key, value]) => [
          key,
          Number(value),
        ]),
      );
      expect(item.figureSpec?.classes).toEqual([
        0,
        width,
        2 * width,
        3 * width,
        4 * width,
      ]);
      const matches = [];
      for (let left = 0; left <= firstTotal; left++) {
        for (let middle = 0; middle <= secondTotal; middle++) {
          for (let right = 0; right <= thirdTotal; right++) {
            if (left + middle !== firstTwoA || middle + right !== lastTwoA)
              continue;
            if (firstTotal - left + (thirdTotal - right) !== bothEndsB)
              continue;
            matches.push(secondTotal - middle);
          }
        }
      }
      expect(matches).toEqual([publishedValue(item)]);
      for (const answer of CHOICE_MARKS)
        expect(overlappingTotals.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });

  it("re-bins individual records with right endpoints included and checks the boundary counts", () => {
    for (let i = 0; i < 128; i++) {
      const item = boundarySwitch.generate(103 * i, i % 19);
      const { width, first, second, third, fourth, nextFirst, nextSecond } =
        Object.fromEntries(
          Object.entries(item.parameters).map(([key, value]) => [
            key,
            Number(value),
          ]),
        );
      const cut1 = nextFirst - first;
      const cut2 = nextFirst + nextSecond - first - second;
      const raw = [
        ...Array(first).fill(width / 2),
        ...Array(cut1).fill(width),
        ...Array(second - cut1).fill(1.5 * width),
        ...Array(cut2).fill(2 * width),
        ...Array(third - cut2).fill(2.5 * width),
        ...Array(fourth).fill(3.5 * width),
      ];
      const breaks = [0, width, 2 * width, 3 * width, 4 * width];
      const leftClosed = breaks
        .slice(0, -1)
        .map(
          (left, i) => raw.filter((x) => left <= x && x < breaks[i + 1]).length,
        );
      const rightClosed = breaks
        .slice(0, -1)
        .map(
          (left, i) => raw.filter((x) => left < x && x <= breaks[i + 1]).length,
        );
      expect(item.figureSpec?.classes).toEqual(breaks);
      expect(item.figureSpec?.values).toEqual(leftClosed);
      expect(rightClosed.slice(0, 2)).toEqual([nextFirst, nextSecond]);
      expect(raw.filter((x) => x === width || x === 2 * width)).toHaveLength(
        publishedValue(item),
      );
      for (const answer of CHOICE_MARKS)
        expect(boundarySwitch.verify({ ...item, answer }).valid).toBe(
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
