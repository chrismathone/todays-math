import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_INEQUALITY_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2InequalityMediumStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { choiceStockAdoptionRequestSchema } from "@/contracts/choiceStockAdoption.contract";
import { prepareChoiceStockAdoption } from "@/lib/examStudy/choiceStock/adopt";
import release from "@/app/review/stock/release-20261214.json";
import manifest from "@/lib/examStudy/choiceStock/review-manifest-engine-inequality-medium-20261216.json";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "inequality-medium-teacher",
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

const course = "중2";
const section = "부등식";
const format = "객관식";
const [signedShift, truthReports] = M2_INEQUALITY_MEDIUM_STRATEGIES_MCQ;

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

describe("J20201 inequality properties, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== signedShift.id && family.id !== truthReports.id,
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
          (id) => id !== signedShift.id && id !== truthReports.id,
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
        signedShift.id,
        truthReports.id,
        "legacy:mid:2-1|일차부등식|35V",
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
        for (const family of [signedShift, truthReports]) {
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

  it("tests the signed reading and both endpoints at every truth change", () => {
    for (let i = 0; i < 128; i++) {
      const item = signedShift.generate(109 * i, i % 17);
      const [low, high, divisor, targetLow, targetHigh] = [
        "low",
        "high",
        "divisor",
        "targetLow",
        "targetHigh",
      ].map((key) => Number(item.parameters[key]));
      const validShifts = (includeLeft: boolean, includeRight: boolean) => {
        const valid = [];
        for (let k = targetLow + 1; k < targetHigh; k++) {
          // x = 0 is permitted. It gives a finite exhaustive range for k.
          const points = criticalValues([
            -divisor * low,
            -divisor * high,
            targetLow - k,
            targetHigh - k,
          ]);
          const inside = points.filter((x) => {
            const reading = x / -divisor;
            return (
              (includeLeft ? reading <= high : reading < high) &&
              (includeRight ? reading >= low : reading > low)
            );
          });
          if (inside.every((x) => targetLow < x + k && x + k < targetHigh))
            valid.push(k);
        }
        return valid;
      };
      const valid = validShifts(false, true);
      expect(valid.length).toBeGreaterThanOrEqual(3);
      const answer = valid[0] + valid[valid.length - 1];
      expect(publishedValue(item)).toBe(answer);
      expect(validShifts(true, true)).toEqual(valid.slice(1));
      expect(validShifts(false, false)).toEqual([
        ...valid,
        valid[valid.length - 1] + 1,
      ]);
      for (const selected of CHOICE_MARKS)
        expect(signedShift.verify({ ...item, answer: selected }).valid).toBe(
          selected === item.answer,
        );
    }
  });

  it("finds the only integer interval and a counterexample for each omitted claim", () => {
    for (let i = 0; i < 128; i++) {
      const item = truthReports.generate(113 * i, i % 19);
      const [left, right, p, q] = [
        "low",
        "high",
        "positiveScale",
        "negativeScale",
      ].map((key) => Number(item.parameters[key]));
      const scale = p * q;
      const checks = (a: number, b: number) => {
        const t = criticalValues([
          scale * a,
          scale * b,
          scale * left,
          scale * left + q,
          scale * right,
        ]).filter((x) => scale * a < x && x <= scale * b);
        return [
          t.every((x) => p * x > p * left * scale),
          t.some((x) => p * x < (p * left + 1) * scale),
          t.every((x) => -q * x >= -q * right * scale),
          t.some((x) => -q * x <= -q * right * scale),
        ];
      };
      const found = [];
      for (let a = left - 3; a <= right + 2; a++)
        for (let b = a + 1; b <= right + 3; b++)
          if (checks(a, b).every(Boolean)) found.push([a, b]);
      expect(found).toEqual([[left, right]]);
      expect(publishedValue(item)).toBe(found[0][0] + found[0][1]);
      for (const [index, interval] of [
        [left - 1, right],
        [left + 1, right],
        [left, right + 1],
        [left, right - 1],
      ].entries()) {
        expect(checks(interval[0], interval[1])).toEqual(
          [0, 1, 2, 3].map((k) => k !== index),
        );
      }
      // Without the integer endpoint requirement, the left cut can lie strictly between the two thresholds.
      expect(checks(left + 1 / (2 * p), right).every(Boolean)).toBe(true);
      for (const selected of CHOICE_MARKS)
        expect(truthReports.verify({ ...item, answer: selected }).valid).toBe(
          selected === item.answer,
        );
    }
  });
});

it("replays the registered inequality representatives from the stock review release", async () => {
  const released = release.choices.find((request) =>
    request.items.some((item) => item.id === manifest.entries[0].id),
  );
  const request = choiceStockAdoptionRequestSchema.parse(released);
  const entries = await prepareChoiceStockAdoption(request);

  expect(entries.map((entry) => entry.id)).toEqual(
    request.items.map((item) => item.id),
  );
  expect(entries.map((entry) => entry.selectionFamilyKey).sort()).toEqual(
    manifest.entries.map((entry) => entry.familyKey).sort(),
  );
}, 60_000);

function publishedValue(item: { content: string; answer: string }) {
  const mark = CHOICE_MARKS.find((candidate) => candidate === item.answer)!;
  return Number(
    parseProblemContent(item.content).choices[CHOICE_MARKS.indexOf(mark)].slice(
      1,
      -1,
    ),
  );
}

function criticalValues(cuts: number[]) {
  const sorted = [...new Set(cuts)].sort((a, b) => a - b);
  return [...sorted, ...sorted.slice(1).map((end, i) => (sorted[i] + end) / 2)];
}
