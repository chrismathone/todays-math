import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_BOX_PLOT_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3BoxPlotMediumStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "box-plot-medium-teacher",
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

const course = "중3";
const section = "상자그림";
const format = "객관식";
const [boundedPair, matchPlot] = M3_BOX_PLOT_MEDIUM_STRATEGIES_MCQ;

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

describe("J30703 box plot strategies", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== boundedPair.id && family.id !== matchPlot.id,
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
          (id) => id !== boundedPair.id && id !== matchPlot.id,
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
        boundedPair.id,
        matchPlot.id,
        "mcq:중3:quartiles-after-adding-extremes",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === matchPlot.id) {
          expect(item.figureSpec).toMatchObject({
            version: "elem-1",
            kind: "boxPlot",
          });
          expect(item.figureSvg).toContain("<svg");
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [boundedPair, matchPlot]) {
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
          if (family === matchPlot)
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
  }, 60_000);

  it("enumerates the two missing ranks and the effect of both given constraints", () => {
    for (let i = 0; i < 112; i++) {
      const item = boundedPair.generate(i * 97, i % 17);
      const [low, fourth, q1, gap] = ["low", "fourth", "q1", "gap"].map((key) =>
        Number(item.parameters[key]),
      );
      const possible = new Set<number>();
      const withoutGap = new Set<number>();
      const withoutQuartile = new Set<number>();
      for (let x = low + 1; x < fourth; x++) {
        for (let y = x + 1; y < fourth; y++) {
          const validGaps = [x - low, y - x, fourth - y].every(
            (difference) => difference <= gap,
          );
          if (validGaps) withoutQuartile.add(y);
          if ((x + y) / 2 === q1) {
            withoutGap.add(y);
            if (validGaps) possible.add(y);
          }
        }
      }
      expect(withoutGap.size).toBeGreaterThan(possible.size);
      expect(withoutQuartile.size).toBeGreaterThan(possible.size);
      const sorted = [...possible].sort((a, b) => a - b);
      expect(sorted.at(-1)! - sorted[0] + 1).toBe(possible.size);
      checkChoices(boundedPair, item, possible.size);
    }
  });

  it("distinguishes every record using the displayed five statistics and actual rank cases", () => {
    const seenSizes = new Set<number>();
    for (let i = 0; i < 128; i++) {
      const item = matchPlot.generate(i * 127, i % 19);
      const expected = (item.figureSpec as unknown as Plot).values;
      const candidates = [
        ...item.content.matchAll(/\$([1-5])\$번 기록은 \$([\d, ]+)\$이다/g),
      ];
      const matching: number[] = [];
      const eliminatedBy = new Set<number>();
      expect(candidates).toHaveLength(5);
      for (const [, label, printed] of candidates) {
        const values = printed.split(", ").map(Number);
        expect(values).toEqual([...values].sort((a, b) => a - b));
        seenSizes.add(values.length);
        const ranks = rankCases[values.length];
        const summary = ranks.map(
          (indices) =>
            indices.reduce((sum, index) => sum + values[index], 0) /
            indices.length,
        );
        const mismatches = summary.flatMap((value, index) =>
          value === expected[index] ? [] : [index],
        );
        if (!mismatches.length) matching.push(Number(label));
        else {
          expect(mismatches).toHaveLength(1);
          // Omit this single tick/edge and the wrong record also fits.
          expect(summary.filter((_, index) => index !== mismatches[0])).toEqual(
            expected.filter((_, index) => index !== mismatches[0]),
          );
          eliminatedBy.add(mismatches[0]);
        }
      }
      expect(matching).toHaveLength(1);
      expect(eliminatedBy.size).toBe(4);
      checkChoices(matchPlot, item, matching[0]);
    }
    expect([...seenSizes].sort((a, b) => a - b)).toEqual([7, 8, 9, 10]);
  });

  it("draws the box, median, whiskers and labels at the same scale as the score axis", async () => {
    for (const seed of [1, 18, 79]) {
      const item = matchPlot.generate(seed, 0);
      const spec = item.figureSpec as unknown as Plot;
      const drawn = await renderFigureSpec(item.figureSpec, { strict: true });
      expect(drawn.ok).toBe(true);
      if (!drawn.ok) throw new Error(drawn.error);
      expect(drawn.droppedDimensions).toBeUndefined();
      const root = new DOMParser().parseFromString(drawn.svg, "image/svg+xml");
      const texts = [...root.querySelectorAll("text")];
      const ticks = [...root.querySelectorAll("g[data-label]")].filter((el) =>
        /^\d+$/.test(el.getAttribute("data-label") ?? ""),
      );
      const tick = (value: number) =>
        ticks.find(
          (element) => element.getAttribute("data-label") === String(value),
        )!;
      const coordinate = (element: Element, field: string) =>
        Number(element.getAttribute(field));
      expect(texts.map((el) => el.textContent)).toEqual(
        expect.arrayContaining(["자료", "(점)"]),
      );
      expect(ticks.map((el) => Number(el.getAttribute("data-label")))).toEqual(
        Array.from(
          { length: (spec.axisMax - spec.axisMin) / spec.axisStep + 1 },
          (_, index) => spec.axisMin + index * spec.axisStep,
        ),
      );
      const [minimum, q1, center, q3, maximum] = spec.values;
      const x = (value: number) => coordinate(tick(value), "data-x");
      const box = root.querySelector('rect[fill="#ffffff"]')!;
      expect(coordinate(box, "x")).toBeCloseTo(x(q1), 2);
      expect(coordinate(box, "x") + coordinate(box, "width")).toBeCloseTo(
        x(q3),
        2,
      );
      const lines = [...root.querySelectorAll("line")].map((el) =>
        ["x1", "y1", "x2", "y2"].map((field) => coordinate(el, field)),
      );
      expect(
        lines.some(
          ([x1, y1, x2, y2]) =>
            Math.abs(x1 - x(center)) < 0.02 &&
            x1 === x2 &&
            Math.abs(y2 - y1) === coordinate(box, "height"),
        ),
      ).toBe(true);
      for (const [start, end] of [
        [minimum, q1],
        [q3, maximum],
      ]) {
        expect(
          lines.some(
            ([x1, y1, x2, y2]) =>
              y1 === y2 &&
              Math.abs(x1 - x(start)) < 0.02 &&
              Math.abs(x2 - x(end)) < 0.02,
          ),
        ).toBe(true);
      }
    }
  });
});

type Plot = {
  values: number[];
  axisMin: number;
  axisMax: number;
  axisStep: number;
};
const rankCases: Record<number, number[][]> = {
  7: [[0], [1], [3], [5], [6]],
  8: [[0], [1, 2], [3, 4], [5, 6], [7]],
  9: [[0], [1, 2], [4], [6, 7], [8]],
  10: [[0], [2], [4, 5], [7], [9]],
};

function checkChoices(
  family: typeof boundedPair,
  item: ReturnType<typeof boundedPair.generate>,
  expected: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  const values = parseProblemContent(item.content).choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
  expect(values).toHaveLength(5);
  expect(values.every(Number.isSafeInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  for (const mark of CHOICE_MARKS)
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
}
