import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_QUADRATIC_GRAPH_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3QuadraticGraphStrategies";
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
      id: "quadratic-graph-teacher",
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
const section = "이차함수 y=ax^2+bx+c의 그래프";
const format = "객관식";
const [commonHeights, parallelCrossing] = M3_QUADRATIC_GRAPH_STRATEGIES_MCQ;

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

describe("J30402 general-form quadratic graphs", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== commonHeights.id && family.id !== parallelCrossing.id,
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
          (id) => id !== commonHeights.id && id !== parallelCrossing.id,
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
        commonHeights.id,
        parallelCrossing.id,
        "legacy:mid:3-1|이차함수의 그래프 ⑵|22T",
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
        for (const family of [commonHeights, parallelCrossing]) {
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

  it("counts shared heights by enumerating pairs and checks the role of both windows", () => {
    for (let i = 0; i < 128; i++) {
      const item = commonHeights.generate(101 * i, i % 17);
      const [p, q, leftStart, leftEnd, rightStart, rightEnd] = [
        "p",
        "q",
        "leftStart",
        "leftEnd",
        "rightStart",
        "rightEnd",
      ].map((key) => Number(item.parameters[key]));
      const axis = (p + q) / 2;
      const f = (x: number, center: number) => -3 * (x - center) ** 2 + 11;
      const paired = (
        center: number,
        from: number,
        to: number,
        lo: number,
        hi: number,
      ) => {
        const shared = new Set<number>();
        for (let x = from; x <= to; x++) {
          for (let y = lo; y <= hi; y++) {
            if (f(x, center) === f(y, center)) shared.add(f(x, center));
          }
        }
        return shared.size;
      };
      expect(leftEnd).toBeLessThan(axis);
      expect(axis).toBeLessThan(rightStart);
      expect(f(p, axis)).toBe(f(q, axis));
      const expected = paired(axis, leftStart, leftEnd, rightStart, rightEnd);
      const choices = parseProblemContent(item.content).choices;
      expect(
        choices[
          CHOICE_MARKS.indexOf(item.answer as (typeof CHOICE_MARKS)[number])
        ],
      ).toBe(`$${expected}$`);
      expect(
        paired(axis - 1, leftStart, leftEnd, rightStart, rightEnd),
      ).not.toBe(expected);
      expect(
        paired(
          axis,
          2 * axis - rightEnd,
          2 * axis - rightStart,
          rightStart,
          rightEnd,
        ),
      ).toBeGreaterThan(expected);
      expect(
        paired(
          axis,
          leftStart,
          leftEnd,
          2 * axis - leftEnd,
          2 * axis - leftStart,
        ),
      ).toBeGreaterThan(expected);
      const fractionalX =
        2 * axis - (Math.max(rightStart, 2 * axis - leftEnd) + 0.5);
      expect(fractionalX).toBeGreaterThanOrEqual(leftStart);
      expect(fractionalX).toBeLessThanOrEqual(leftEnd);
      expect(Number.isInteger(f(fractionalX, axis))).toBe(false);
      for (const answer of CHOICE_MARKS)
        expect(commonHeights.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });

  it("finds both crossings by direct substitution and checks indispensable readings", () => {
    for (let i = 0; i < 128; i++) {
      const item = parallelCrossing.generate(103 * i, i % 19);
      const [left, right, height] = ["leftRoot", "rightRoot", "yIntercept"].map(
        (key) => Number(item.parameters[key]),
      );
      const crossings = (r: number, s: number, c: number, slope: number) => {
        const result = [];
        for (let x = -60; x <= 60; x++) {
          // Multiply through to stay in integer arithmetic even when the leading coefficient is fractional.
          if (c * (x - r) * (x - s) === r * s * slope * (x - s))
            result.push(x === s ? 0 : slope * (x - s));
        }
        return result;
      };
      const slope = -height / left;
      expect(slope).toBeLessThan(0);
      const found = crossings(left, right, height, slope);
      expect(found).toHaveLength(2);
      const [expected] = found;
      expect(expected).toBeGreaterThan(0);
      expect(found[1]).toBe(0);
      const choices = parseProblemContent(item.content).choices;
      expect(
        choices[
          CHOICE_MARKS.indexOf(item.answer as (typeof CHOICE_MARKS)[number])
        ],
      ).toBe(`$${expected}$`);
      expect(crossings(left, right, 2 * height, 2 * slope)).toEqual([
        2 * expected,
        0,
      ]);
      const a = height / (left * right);
      for (const alternative of [
        crossings(2 * left, right, height, slope / 2),
        crossings(left, 2 * right, height, slope),
        crossings(left, right, height, slope - a),
      ]) {
        expect(alternative).toHaveLength(2);
        expect(alternative[1]).toBe(0);
        expect(alternative[0]).not.toBe(expected);
      }
      for (const answer of CHOICE_MARKS)
        expect(parallelCrossing.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });
});
