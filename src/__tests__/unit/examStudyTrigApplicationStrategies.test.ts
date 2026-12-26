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
import { M3_TRIG_APPLICATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3TrigApplicationStrategies";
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
      id: "trig-application-teacher",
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
const section = "삼각비의 활용";
const format = "객관식";
const [frame, ramp] = M3_TRIG_APPLICATION_STRATEGIES_MCQ;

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

describe("J30503 trigonometric applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== frame.id && family.id !== ramp.id,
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
        familyIds: familyIds.filter((id) => id !== frame.id && id !== ramp.id),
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
        frame.id,
        ramp.id,
        "mcq:중3:two-sightlines-same-height",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === frame.id || item.familyId === ramp.id) {
          expect(item.figureSpec?.version).toBe(2);
          expect(item.figureSvg).toContain("<svg");
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [frame, ramp]) {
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

  it("independently sums the four corner triangles of the enclosing frame", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = frame.generate(seed, seed % 9);
      const [p, q, long, short] = ["p", "q", "long", "short"].map((key) =>
        Number(item.parameters[key]),
      );
      const cosine = Math.sqrt(q ** 2 - p ** 2) / q;
      const sine = p / q;
      // Each edge has a corner triangle, with that edge as its hypotenuse.
      const cornerArea = (edge: number) => (edge ** 2 * sine * cosine) / 2;
      const expected = Math.round(2 * (cornerArea(long) + cornerArea(short)));
      const choices = checkChoices(
        frame,
        item,
        expected,
        /^\$(\d+)\\,\\mathrm\{cm\}\^2\$$/,
      );
      expect(choices).toContain(Math.round(2 * cornerArea(long)));
      expect(choices).toContain(Math.round(2 * cornerArea(short)));

      const alternateSine = q === 5 ? 5 / 13 : 3 / 5;
      expect(
        (long ** 2 + short ** 2) *
          alternateSine *
          Math.sqrt(1 - alternateSine ** 2),
      ).not.toBeCloseTo(expected, 5);
      const fittedHeight = long * sine + short * cosine;
      expect(expected + fittedHeight).toBeGreaterThan(expected);
    }
  });

  it("checks the two cable boundaries by direct tests of squared distance", () => {
    for (let seed = 0; seed < 256; seed++) {
      const item = ramp.generate(seed, seed % 9);
      const [ground, rail, run, slope, cable] = [
        "ground",
        "rail",
        "run",
        "slope",
        "cable",
      ].map((key) => Number(item.parameters[key]));
      // s is the distance in metres along the ramp. Directly test candidate
      // half-metres by squared distance to the ground anchor.
      const reaches = (s: number) =>
        slope * (s ** 2 + ground ** 2 - cable ** 2) <= 2 * s * ground * run;
      const extended = Array.from(
        { length: 2 * (ground + cable) + 1 },
        (_, index) => index / 2,
      ).filter(reaches);
      const low = extended[0];
      const high = extended[extended.length - 1];
      expect(low).toBeGreaterThan(0);
      expect(rail).toBeGreaterThan(low);
      expect(high).toBeGreaterThan(rail);
      expect(2 * rail * run).toBeLessThan(2 * ground * slope);
      expect(reaches(low - 0.5)).toBe(false);
      expect(reaches(low)).toBe(true);
      expect(reaches(rail)).toBe(true);
      expect(reaches(high + 0.5)).toBe(false);
      const choices = checkChoices(
        ramp,
        item,
        rail - low,
        /^\$(\d+)\\,\\mathrm\{m\}\$$/,
      );
      // Ignoring the finite endpoint lets the cable reach further.
      expect(choices).toContain(high - low);
      expect(high - low).toBeGreaterThan(rail - low);
    }
  });

  it("preserves the figure geometry and renders roman labels in strict mode", async () => {
    const board = frame.generate(18, 0);
    const track = ramp.generate(18, 0);
    const boardPoints = (board.figureSpec as unknown as Figure).points;
    const { A, B, C, D, H, U, V, W } = boardPoints;
    expect(dot(diff(B, A), diff(D, A))).toBe(0);
    expect(diff(B, A)).toEqual(diff(C, D));
    expect(diff(D, A)).toEqual(diff(C, B));
    expect([D[0], W[0], U[0]]).toEqual([D[0], D[0], D[0]]);
    expect([B[0], V[0], H[0]]).toEqual([B[0], B[0], B[0]]);
    expect([A[1], H[1], U[1]]).toEqual([A[1], A[1], A[1]]);
    expect([C[1], V[1], W[1]]).toEqual([C[1], C[1], C[1]]);
    expect(A[0]).toBeGreaterThan(D[0]);
    expect(B[0]).toBeGreaterThan(C[0]);
    expect(B[1]).toBeLessThan(D[1]);
    expect(A[1]).toBeGreaterThan(D[1]);
    expect(C[1]).toBeLessThan(B[1]);

    const rampPoints = (track.figureSpec as unknown as Figure).points;
    const railVector = diff(rampPoints.B, rampPoints.A);
    const groundVector = diff(rampPoints.C, rampPoints.A);
    const projection =
      dot(railVector, groundVector) / dot(railVector, railVector);
    expect(groundVector[1]).toBe(0);
    expect(railVector[1]).toBeLessThan(0);
    expect(railVector[0]).toBeGreaterThan(0);
    expect(railVector[0]).toBeLessThan(groundVector[0]);
    expect(projection).toBeGreaterThan(0);
    expect(projection).toBeLessThan(1);

    for (const [item, expectedLabels, segments] of [
      [board, "ABCDH", 12],
      [track, "ABC", 2],
    ] as const) {
      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      expect(rendered.ok).toBe(true);
      if (!rendered.ok) throw new Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      expect([...rendered.svg.matchAll(/<line /g)]).toHaveLength(segments);
      const labels = svgLabels(rendered.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual([
        ...expectedLabels,
      ]);
      expect(labels.every(({ typeset }) => typeset)).toBe(true);
      expect(labels.map(({ text }) => toTex(text))).toEqual(
        labels.map(({ text }) => "\\mathrm{" + text + "}"),
      );
      expect(item.content).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
      expect(item.solution).toMatch(/\\triangle\\mathrm\{[A-Z]{3}\}/);
    }
  });
});

type Point = [number, number];
type Figure = { points: Record<string, Point> };
const diff = ([x, y]: Point, [a, b]: Point): Point => [x - a, y - b];
const dot = ([x, y]: Point, [a, b]: Point) => x * a + y * b;

function checkChoices(
  family: typeof frame,
  item: ReturnType<typeof frame.generate>,
  expected: number,
  pattern: RegExp,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const choices = parseProblemContent(item.content).choices;
  const values = choices.map((choice) => Number(pattern.exec(choice)?.[1]));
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
