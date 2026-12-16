import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_QUADRATIC_APPLICATIONS_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3QuadraticApplicationsMediumStrategies";
import { verifyDraft } from "@/lib/examStudy/evidence";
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
      id: "quadratic-applications-medium-teacher",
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

const course = "중3";
const section = "이차방정식의 활용";
const format = "객관식";
const [slidingRod, signalPeriods] =
  M3_QUADRATIC_APPLICATIONS_MEDIUM_STRATEGIES_MCQ;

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

describe("J30303 quadratic applications, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== slidingRod.id && family.id !== signalPeriods.id,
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
          (id) => id !== slidingRod.id && id !== signalPeriods.id,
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
        slidingRod.id,
        signalPeriods.id,
        "mcq:중3:rectangle-change-original-perimeter",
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
        for (const family of [slidingRod, signalPeriods]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeFalsy();
          expect(item.figureSpec).toBeNull();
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
          expect(question).not.toContain("data-figure-svg");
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

  it("recovers both roots by a discriminant and checks both physical positions", () => {
    for (let index = 0; index < 128; index++) {
      const item = slidingRod.generate(101 * index, index % 17);
      const { question, choices } = parseProblemContent(item.content);
      const scale = [...question.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\$/g)];
      const [length, farther, dropped] = scale.map((match) => Number(match[1]));
      const movedSquare = farther ** 2 + dropped ** 2;
      const a = 4 * movedSquare;
      const b = 4 * farther * movedSquare;
      const c = movedSquare ** 2 - 4 * dropped ** 2 * length ** 2;
      const discriminant = b ** 2 - 4 * a * c;
      const sqrt = Math.sqrt(discriminant);
      expect(Number.isInteger(sqrt)).toBe(true);
      const roots = [(-b + sqrt) / (2 * a), (-b - sqrt) / (2 * a)];
      const heightAt = (x: number) =>
        (movedSquare + 2 * farther * x) / (2 * dropped);
      const positions = roots.map((x) => ({ x, y: heightAt(x) }));
      const feasible = positions.filter(({ x, y }) => x > 0 && y > dropped);
      expect(feasible).toHaveLength(1);
      const [{ x, y }] = feasible;
      expect(roots).toEqual([x, -x - farther]);
      expect(x ** 2 + y ** 2).toBe(length ** 2);
      expect((x + farther) ** 2 + (y - dropped) ** 2).toBe(length ** 2);

      const freerX = x + 1;
      const freerY = heightAt(freerX);
      expect(freerY).toBeGreaterThan(dropped);
      expect(freerX ** 2 + freerY ** 2).not.toBe(length ** 2);
      expect(freerX ** 2 + freerY ** 2).toBe(
        (freerX + farther) ** 2 + (freerY - dropped) ** 2,
      );

      const values = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([x, x + farther, y, y - dropped, x - farther]),
      );
      expect(values.indexOf(x)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      for (const mark of CHOICE_MARKS)
        expect(verifyDraft(slidingRod, { ...item, answer: mark }).valid).toBe(
          mark === item.answer,
        );
    }
  });

  it("runs the flashing schedules and rejects the swapped positive root", () => {
    for (let index = 0; index < 128; index++) {
      const item = signalPeriods.generate(109 * index, index % 19);
      const { question, choices } = parseProblemContent(item.content);
      const [, common, count, camera, observation] =
        /함께 켜진 첫 시각은 시작하고 \$(\d+)\$초 후.*횟수의 합은 \$(\d+)\$회.*가장 긴 촬영 간격은 \$(\d+)\$초.*시작하고 \$(\d+)\$초 후에는 가 신호만/.exec(
          question,
        )!;
      const again = Number(common),
        flashes = Number(count);
      const interval = Number(camera),
        observed = Number(observation);
      const times = Array.from(
        { length: again },
        (_, position) => position + 1,
      );
      const periods = times.filter((period) => again % period === 0);
      const schedules = new Map(
        periods.map((period) => [
          period,
          times.filter((t) => t % period === 0),
        ]),
      );
      const roots = periods.flatMap((x) =>
        periods.flatMap((y) => {
          const a = schedules.get(x)!,
            b = schedules.get(y)!;
          const together = a.filter((t) => b.includes(t));
          if (together[0] !== again || a.length + b.length - 2 !== flashes)
            return [];
          const largestCameraInterval = [...periods]
            .reverse()
            .find((candidate) =>
              [...a, ...b].every((t) => t % candidate === 0),
            );
          return largestCameraInterval === interval ? [[x, y]] : [];
        }),
      );
      expect(roots).toHaveLength(2);
      const feasible = roots.filter(
        ([x, y]) => observed % x === 0 && observed % y !== 0,
      );
      expect(feasible).toHaveLength(1);
      const [[first, second]] = feasible;
      expect(roots).toContainEqual([second, first]);
      expect(observed / first).toBeGreaterThanOrEqual(2);
      const values = choices.map((choice) =>
        Number(/^\$(\d+)/.exec(choice)?.[1]),
      );
      expect(new Set(values)).toEqual(
        new Set([first, second, observed, interval, first / interval]),
      );
      expect(values.indexOf(first)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      for (const mark of CHOICE_MARKS)
        expect(
          verifyDraft(signalPeriods, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
    }
  });
});
