import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_INTEGER_RATIONAL_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1IntegerRationalStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "integer-rational-teacher",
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
const section = "정수와 유리수";
const format = "객관식";
const [ticks, distanceRatio] = M1_INTEGER_RATIONAL_STRATEGIES_MCQ;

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

type Figure = {
  points: Record<
    string,
    [number, number] | { x: number; y: number; dot: boolean }
  >;
  segments: Record<string, [string, string]>;
};

function xAt(points: Figure["points"], name: string) {
  const point = points[name];
  return Array.isArray(point) ? point[0] : point.x;
}

describe("J10201 middle-advanced integers and rational numbers", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== ticks.id && family.id !== distanceRatio.id,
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
          (id) => id !== ticks.id && id !== distanceRatio.id,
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
        ticks.id,
        distanceRatio.id,
        "mcq:중1:negative-reciprocal-classification",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === ticks.id) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [ticks, distanceRatio]) {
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
          if (family === ticks) expect(question).toContain("<svg");
          else expect(question).not.toContain("<svg");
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

  it("independently places the fractional ticks and checks both calibration clues", () => {
    for (let seed = 0; seed < 256; seed++) {
      const { item, choices, correct } = checkOptions(ticks, seed);
      const { gaps, qNumerator, qDenominator } = item.parameters as Record<
        string,
        number
      >;
      const { points, segments } = item.figureSpec as unknown as Figure;
      const q = qNumerator / qDenominator;
      const xP = xAt(points, "P");
      const xQ = xAt(points, "Q");
      const zeroX = (xP + xQ) / 2;
      const pixelSpan = xQ - zeroX;
      const positions = Object.entries(segments)
        .flatMap(([name, ends]) =>
          /^tick\d+$/.test(name) ? [xAt(points, ends[0])] : [],
        )
        .sort((a, b) => a - b);
      expect(positions).toHaveLength(gaps + 1);
      const values = positions.map((x) => ((x - zeroX) * q) / pixelSpan);
      const negativeInteger = (v: number) =>
        v < 0 && Math.abs(v - Math.round(v)) < 1e-8;
      expect(
        values
          .map((value, i) => (negativeInteger(value) ? i : -1))
          .filter((index) => index >= 0),
      ).toEqual([correct]);
      expect(values[correct]).toBeCloseTo(-1, 8);
      expect(choices.filter((index) => negativeInteger(values[index]))).toEqual(
        [correct],
      );

      // Keep the same Q value and tick gaps but move the unknown origin.
      const differentIndex = correct - 1;
      const step = (q + 1) / (gaps - differentIndex);
      const movedP = q - gaps * step;
      expect(Math.abs(movedP)).not.toBeCloseTo(q, 5);
      expect(
        values
          .map((_, i) => (negativeInteger(movedP + i * step) ? i : -1))
          .filter((index) => index >= 0),
      ).toEqual([differentIndex]);

      // With Q's value omitted, change the unit while keeping symmetry.
      const differentUnit = 2 / (Math.round(gaps / q) + 2);
      const newQ = (gaps / 2) * differentUnit;
      expect(newQ).not.toBeCloseTo(q, 5);
      expect(
        values
          .map((_, i) => (negativeInteger(-newQ + i * differentUnit) ? i : -1))
          .filter((index) => index >= 0),
      ).toEqual([differentIndex]);
    }
  });

  it("checks both signs for Q and the effect of removing each classification clue", () => {
    const correctSides = new Set<string>();
    for (let seed = 0; seed < 256; seed++) {
      const { item, choices, correct } = checkOptions(distanceRatio, seed);
      const { p, q, distanceNumerator, distanceDenominator } =
        item.parameters as Record<string, number>;
      const distance = distanceNumerator / distanceDenominator;
      const placement = (positionP: number) => {
        const qMagnitude = (Math.abs(positionP) * q) / p;
        return [-qMagnitude, qMagnitude].filter(
          (positionQ) =>
            Math.abs(Math.abs(positionQ - positionP) - distance) < 1e-8,
        );
      };
      const valid = (positionP: number) =>
        positionP < 0 &&
        Number.isInteger(positionP) &&
        placement(positionP).length === 1;
      expect(choices.filter(valid)).toEqual([correct]);
      const [matchingQ] = placement(correct);
      correctSides.add(matchingQ < 0 ? "left" : "right");
      const alternative = (-p * distance) / (matchingQ < 0 ? q + p : q - p);

      // The other side satisfies all distance clues but makes P nonintegral.
      expect(placement(alternative)).toHaveLength(1);
      expect(Math.sign(placement(alternative)[0])).not.toBe(
        Math.sign(matchingQ),
      );
      expect(Number.isInteger(alternative)).toBe(false);
      expect(placement(-correct)[0]).toBeCloseTo(-matchingQ, 8);

      // If the ratio is missing, a different negative integer can sit at
      // exactly the same distance from its chosen Q.
      const shiftedP = correct - 1;
      const shiftedQ = shiftedP + distance;
      expect(Math.abs(shiftedQ - shiftedP)).toBeCloseTo(distance, 8);
      expect(placement(shiftedP)).toEqual([]);
      // The ratio alone also allows stretching both positions.
      expect(Math.abs(2 * matchingQ) / Math.abs(2 * correct)).toBeCloseTo(
        q / p,
        8,
      );
      expect(Math.abs(2 * matchingQ - 2 * correct)).not.toBeCloseTo(
        distance,
        5,
      );
    }
    expect(correctSides).toEqual(new Set(["left", "right"]));
  });

  it("strictly renders every distinct tick layout with upright P and Q and no origin label", async () => {
    const layouts = new Set<number>();
    for (let seed = 0; seed < 256; seed++) {
      const item = ticks.generate(seed, 0);
      const { gaps } = item.parameters as Record<string, number>;
      if (layouts.has(gaps)) continue;
      layouts.add(gaps);
      const { points, segments } = item.figureSpec as unknown as Figure;
      const measured: number[] = [];
      for (let i = 0; i <= gaps; i++) {
        const [t, b] = segments["tick" + i];
        const top = points[t] as [number, number];
        const bottom = points[b] as [number, number];
        expect(top[0]).toEqual(bottom[0]);
        expect(top[1]).toBeLessThan(0);
        expect(bottom[1]).toBeGreaterThan(0);
        measured.push(top[0]);
      }
      expect(measured[0]).toBe(xAt(points, "P"));
      expect(measured[gaps]).toBe(xAt(points, "Q"));
      expect(
        measured
          .slice(1)
          .every(
            (value, i) => value - measured[i] === measured[1] - measured[0],
          ),
      ).toBe(true);

      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      const labels = svgLabels(rendered.svg);
      expect(labels.map(({ text }) => text).sort()).toEqual(["P", "Q"]);
      expect(
        labels.every(
          ({ text, typeset }) =>
            typeset && toTex(text) === "\\mathrm{" + text + "}",
        ),
      ).toBe(true);
      expect(rendered.svg.match(/<line /g)).toHaveLength(gaps + 2);
      expect(ticks.verify({ ...item, figureSpec: null }).valid).toBe(false);
      expect(
        ticks.verify({
          ...item,
          figureSpec: { ...item.figureSpec, labels: { P: "Z" } },
        }).valid,
      ).toBe(false);
    }
    expect(layouts.size).toBe(7);
  }, 20_000);
});

function checkOptions(
  family: (typeof M1_INTEGER_RATIONAL_STRATEGIES_MCQ)[number],
  seed: number,
) {
  expect(family.directSelectionOnly).toBe(true);
  expect(family.recipeScopedVersion).toBe(true);
  expect(family.fulfills).toEqual([]);
  const item = family.generate(seed, seed % 9);
  const { choices } = parseProblemContent(item.content);
  const values = choices.map((choice) =>
    Number(/^\$(-?\d+)\$$/.exec(choice)?.[1]),
  );
  const correct =
    values[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
  expect(values.every(Number.isInteger)).toBe(true);
  expect(new Set(values).size).toBe(5);
  for (const mark of CHOICE_MARKS) {
    expect(family.verify({ ...item, answer: mark }).valid).toBe(
      mark === item.answer,
    );
  }
  expect(item.solution.split("\n\n")).toHaveLength(3);
  expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
  if (family === ticks)
    expect(item.solution).toContain("\\overline{\\mathrm{PQ}}");
  expect(item.content + item.solution).not.toMatch(/\\overline\{[A-Z]/);
  for (const { value, type } of findMathSpans(
    item.content + "\n" + item.solution,
  )) {
    katex.renderToString(value, {
      strict: "error",
      displayMode: type === "display",
    });
  }
  return { item, choices: values, correct };
}
