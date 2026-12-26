import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { checkFullSelection } from "../helpers/fullStudySelection";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_TANGENT_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3TangentMediumStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "tangent-medium-teacher",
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
const section = "원의 접선";
const format = "객관식";
const [survey, walk] = M3_TANGENT_MEDIUM_STRATEGIES_MCQ;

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

describe("J30602 circle tangent applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== survey.id && family.id !== walk.id,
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
  });

  it("지금 목록에서 추가 묶음까지 모두 직접 골라 열 문항을 고르게 내고 인쇄한다", async () => {
    await checkFullSelection(course, section, practiceRequest);
  });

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
          !isLaterStudyBook(f.id) &&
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
        familyIds: familyIds.filter((id) => id !== survey.id && id !== walk.id),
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
      const counts = [survey.id, walk.id, "legacy:mid:3-2|원과 직선|145X"].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === survey.id || item.familyId === walk.id) {
          expect(item.figureSpec?.version).toBe(2);
          expect(item.figureSvg).toContain("<svg");
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [survey, walk]) {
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
  }, 30_000);

  it("independently finds both distance boundaries and clips the finite survey segment", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = survey.generate(seed, seed % 9);
      const [radius, height, minimum, maximum, left, right] = [
        "radius",
        "height",
        "minimum",
        "maximum",
        "left",
        "right",
      ].map((key) => Number(item.parameters[key]));
      // Invert the relation using the required distance to the centre.
      const lowerDistance = Math.hypot(minimum, radius);
      const upperDistance = Math.hypot(maximum, radius);
      const lowerOffset = Math.sqrt(lowerDistance ** 2 - height ** 2);
      const upperOffset = Math.sqrt(upperDistance ** 2 - height ** 2);
      const low = Math.round(lowerOffset);
      const high = Math.round(upperOffset);
      expect(lowerOffset).toBeCloseTo(low, 8);
      expect(upperOffset).toBeCloseTo(high, 8);
      expect(left).toBeGreaterThan(low);
      expect(left).toBeLessThan(high - 1);
      expect(right).toBeGreaterThan(high);
      const count = left - low + 1 + high - low;
      const choices = checkChoices(survey, item, count);
      expect(choices).toContain(count + 1);
      expect(choices).toContain(count - 2);
      expect(choices).toContain(2 * (high - low));
    }
  });

  it("recovers the only contact distance using separate path records and tests the ratio constraint", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = walk.generate(seed, seed % 9);
      const [p, q, first, second] = ["p", "q", "first", "second"].map((key) =>
        Number(item.parameters[key]),
      );
      const possibilities: { bm: number; mc: number; bf: number }[] = [];
      for (let bm = 1; bm < first; bm++) {
        for (let mc = 1; mc < second; mc++) {
          const bf = first - bm;
          const cf = second - mc;
          if (bf + cf === bm + mc) possibilities.push({ bm, mc, bf });
        }
      }
      const selected = possibilities.filter(({ bm, mc }) => bm * q === mc * p);
      expect(selected).toHaveLength(1);
      const { bm, bf } = selected[0];
      expect(bf).toBeGreaterThan(bm);
      checkChoices(walk, item, bf - bm);
      // This alternative preserves the records and contact order while
      // moving M; only the specified division ratio excludes it.
      expect(
        possibilities.some(
          ({ bm: otherM, bf: otherF }) =>
            otherM === bm + 1 && otherF > otherM && otherF - otherM !== bf - bm,
        ),
      ).toBe(true);
    }
  });

  it("keeps each contact on the circle and perpendicular to its tangent in strict SVG", async () => {
    const first = survey.generate(18, 0);
    const second = walk.generate(18, 0);
    const surveyGeometry = first.figureSpec as unknown as Figure;
    const { A, B, H, O, P } = surveyGeometry.points;
    expect([A[1], H[1], P[1], B[1]]).toEqual([A[1], A[1], A[1], A[1]]);
    expect(A[0]).toBeLessThan(H[0]);
    expect(H[0]).toBeLessThan(P[0]);
    expect(P[0]).toBeLessThan(B[0]);
    expect(dot(diff(P, H), diff(O, H))).toBe(0);
    expect(Math.hypot(...diff(O, H))).toBeGreaterThan(
      surveyGeometry.circles.disk.radius,
    );
    expectTangency(surveyGeometry, "T", "P");

    const walkGeometry = second.figureSpec as unknown as Figure;
    const { B: start, M, F, C } = walkGeometry.points;
    expect([start[1], M[1], F[1], C[1]]).toEqual([
      start[1],
      start[1],
      start[1],
      start[1],
    ]);
    expect(start[0]).toBeLessThan(M[0]);
    expect(M[0]).toBeLessThan(F[0]);
    expect(F[0]).toBeLessThan(C[0]);
    expect(2 * M[0]).toBeGreaterThan(start[0] + C[0]);
    expectTangency(walkGeometry, "E", "B");
    expectTangency(walkGeometry, "F", "C");
    expectTangency(walkGeometry, "G", "C");

    for (const [item, expectedLabels, segments, rightAngles] of [
      [first, "ABHOPT", 4, 2],
      [second, "BCEFGMO", 6, 3],
    ] as const) {
      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      expect(rendered.ok).toBe(true);
      if (!rendered.ok) throw new Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      expect([...rendered.svg.matchAll(/<line /g)]).toHaveLength(segments);
      expect([...rendered.svg.matchAll(/<circle /g)]).toHaveLength(1);
      expect([
        ...rendered.svg.matchAll(
          /<path d="M [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+" fill="none"/g,
        ),
      ]).toHaveLength(rightAngles);
      const labels = svgLabels(rendered.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual([
        ...expectedLabels,
      ]);
      expect(labels.every(({ typeset }) => typeset)).toBe(true);
      expect(labels.map(({ text }) => toTex(text))).toEqual(
        labels.map(({ text }) => "\\mathrm{" + text + "}"),
      );
      expect(item.content).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
    }
  });
});

type Point = [number, number];
type Figure = {
  points: Record<string, Point>;
  circles: { disk: { radius: number } };
};
const diff = ([x, y]: Point, [a, b]: Point): Point => [x - a, y - b];
const dot = ([x, y]: Point, [a, b]: Point) => x * a + y * b;

function expectTangency(figure: Figure, contact: string, exterior: string) {
  const point = figure.points[contact];
  const radius = diff(figure.points.O, point);
  const tangent = diff(figure.points[exterior], point);
  expect(dot(radius, radius)).toBe(figure.circles.disk.radius ** 2);
  expect(dot(radius, tangent)).toBe(0);
}

function checkChoices(
  family: typeof survey,
  item: ReturnType<typeof survey.generate>,
  expected: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const choices = parseProblemContent(item.content).choices;
  const values = choices.map((choice) =>
    Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
  );
  expect(values).toHaveLength(5);
  expect(values.every(Number.isInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  expect(values.filter((value) => value === expected)).toHaveLength(1);
  expect(item.answer).toBe(CHOICE_MARKS[values.indexOf(expected)]);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  expect(item.solution.split("\n\n")).toHaveLength(3);
  for (const span of findMathSpans(item.content + "\n" + item.solution)) {
    expect(() =>
      katex.renderToString(span.value, { throwOnError: true, strict: "error" }),
    ).not.toThrow();
  }
  return values;
}
