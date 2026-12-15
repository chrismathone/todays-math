import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_TRIG_VALUES_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3TrigValuesMediumStrategies";
import { gcd } from "@/lib/elementary/math";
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
      id: "trig-values-medium-teacher",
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
const section = "삼각비의 값";
const format = "객관식";
const [parallelArea, nestedRatios] = M3_TRIG_VALUES_MEDIUM_STRATEGIES_MCQ;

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

describe("J30502 trigonometric values, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== parallelArea.id && family.id !== nestedRatios.id,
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
          (id) => id !== parallelArea.id && id !== nestedRatios.id,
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
        parallelArea.id,
        nestedRatios.id,
        "legacy:mid:3-2|삼각비|131X",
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
        for (const family of [parallelArea, nestedRatios]) {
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

  it("tests all possible areas using the coordinates implied by each tangent", () => {
    for (let i = 0; i < 128; i++) {
      const item = parallelArea.generate(97 * i, i % 17);
      const [areaFactor, adjacent, inner] = [
        "areaFactor",
        "adjacent",
        "inner",
      ].map((key) => Number(item.parameters[key]));
      const choices = choiceValues(item.content);
      const matches = choices.filter((k) => {
        const fullRise = (k * adjacent) / 12;
        const sectionX = (adjacent * inner) / fullRise;
        if (sectionX >= adjacent) return false;
        const outerArea = (adjacent * fullRise) / 2;
        const innerArea = (sectionX * inner) / 2;
        return Math.abs(outerArea / innerArea - 1 - areaFactor) < 1e-9;
      });
      expect(matches).toEqual([publishedValue(item)]);
      expect(item.content).toContain("\\overline{\\mathrm{DE}}");
      expect(item.content).toContain("\\angle\\mathrm{BAC}");
      expect(item.solution).toContain(
        "\\triangle\\mathrm{ADE}\\sim\\triangle\\mathrm{ACB}",
      );
      for (const answer of CHOICE_MARKS)
        expect(parallelArea.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });

  it("enumerates rational candidates and checks the threefold segment condition", () => {
    for (let i = 0; i < 128; i++) {
      const item = nestedRatios.generate(103 * i, i % 19);
      const upper = Number(item.parameters.upper);
      const lower = Number(item.parameters.lower);
      const matches = [];
      for (let p = 1; p <= 11; p++) {
        for (let q = 1; q <= 9; q++) {
          if (gcd(p, q) !== 1) continue;
          const opposite = 3 * p;
          // Compare the squared sine and cosine using the same candidate right triangles.
          const sinNumerator = opposite ** 2;
          const sinDenominator = opposite ** 2 + (3 * q) ** 2;
          const cosNumerator = opposite ** 2;
          const cosDenominator = opposite ** 2 + q ** 2;
          if (
            cosNumerator * sinDenominator * lower ===
            sinNumerator * cosDenominator * upper
          )
            matches.push([p, q]);
        }
      }
      expect(matches).toHaveLength(1);
      const [p, q] = matches[0];
      expect(publishedValue(item)).toBe(p);
      expect(item.content).toContain(
        "\\overline{\\mathrm{AC}}=3\\overline{\\mathrm{CD}}",
      );
      expect(item.content).toContain("\\cos\\angle\\mathrm{CBD}");
      const alternativeSquared = (16 * lower - upper) / (16 * (upper - lower));
      expect(alternativeSquared).toBeGreaterThan(0);
      expect(alternativeSquared).not.toBe((p / q) ** 2);
      for (const answer of CHOICE_MARKS)
        expect(nestedRatios.verify({ ...item, answer }).valid).toBe(
          answer === item.answer,
        );
    }
  });
});

function choiceValues(content: string) {
  return parseProblemContent(content).choices.map((choice) =>
    Number(choice.slice(1, -1)),
  );
}

function publishedValue(item: { content: string; answer: string }) {
  return choiceValues(item.content)[
    CHOICE_MARKS.findIndex((mark) => mark === item.answer)
  ];
}
