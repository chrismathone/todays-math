import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M2_WORK_SPEED_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2WorkSpeedStrategies";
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
      id: "work-speed-teacher",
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
const section = "연립방정식의 활용(일, 속력)";
const format = "객관식";
const [inspection, running] = M2_WORK_SPEED_STRATEGIES_MCQ;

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

describe("J20308 advanced work and speed", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== inspection.id && family.id !== running.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화상",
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
    const difficulty = "심화상";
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
          (id) => id !== inspection.id && id !== running.id,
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
        inspection.id,
        running.id,
        "mcq:중2:two-pumps-fill-then-drain",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === inspection.id || item.familyId === running.id) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [inspection, running]) {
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
  }, 30_000);

  it("checks distinct choices, timing, and counterexamples for the observation conditions", () => {
    for (const family of [inspection, running]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(\d+)\\,\\mathrm\{m\}\$$/.exec(choice)?.[1]),
        );
        const answer = values[index];
        expect(
          values.every((value) => Number.isInteger(value) && value > 0),
        ).toBe(true);
        expect(new Set(values).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          katex.renderToString(value, {
            strict: "error",
            displayMode: type === "display",
          });
        }

        const number = (key: string) => Number(item.parameters[key]);
        if (family === inspection) {
          const start = number("start");
          const check = number("check");
          const stop = number("stop");
          const finish = number("finish");
          const observed = number("outstanding");
          const divisor = check * (finish - start) - stop * (check - start);
          const producer = (observed * (finish - start)) / divisor;
          const inspector = (observed * stop) / divisor;
          const backlog = (time: number, make: number, inspect: number) =>
            Math.min(time, stop) * make - Math.max(time - start, 0) * inspect;
          expect([start, check, stop, finish]).toEqual(
            [...new Set([start, check, stop, finish])].sort((a, b) => a - b),
          );
          expect(producer).toBeGreaterThan(0);
          expect(inspector).toBeGreaterThan(producer);
          expect(backlog(check, producer, inspector)).toBe(observed);
          expect(backlog(stop, producer, inspector)).toBe(answer);
          for (let minute = start; minute < finish; minute++) {
            expect(backlog(minute, producer, inspector)).toBeGreaterThan(0);
          }
          expect(backlog(finish, producer, inspector)).toBe(0);

          // With no intermediate count, doubling the two rates keeps the final time.
          expect(backlog(finish, 2 * producer, 2 * inspector)).toBe(0);
          expect(backlog(stop, 2 * producer, 2 * inspector)).toBe(2 * answer);
          // Without the end time, smaller rates in this proportion keep the
          // intermediate count and leave more uninspected cable when production stops.
          const change = 1 / (2 * check * stop);
          const slowerProduction = producer - (check - start) * change;
          const slowerInspection = inspector - check * change;
          expect(slowerProduction).toBeGreaterThan(0);
          expect(slowerInspection).toBeGreaterThan(slowerProduction);
          expect(
            backlog(check, slowerProduction, slowerInspection),
          ).toBeCloseTo(observed);
          expect(
            backlog(stop, slowerProduction, slowerInspection),
          ).toBeGreaterThan(answer);
          expect(
            backlog(finish, slowerProduction, slowerInspection),
          ).toBeGreaterThan(0);
          continue;
        }

        const length = number("courseLength");
        const turn = number("turn");
        const first = number("first");
        const second = 60 + number("seconds");
        const speedSum = length / first;
        const speedDiff = (2 * turn - length) / second;
        const a = (speedSum + speedDiff) / 2;
        const b = (speedSum - speedDiff) / 2;
        const verifyMotion = (
          fast: number,
          slow: number,
          marker: number,
          initial: number,
        ) => {
          expect(fast).toBeGreaterThan(slow);
          expect(slow).toBeGreaterThan(0);
          expect(marker).toBeLessThan(length);
          expect(fast * initial).toBeLessThan(marker);
          expect(fast * initial).toBeCloseTo(length - slow * initial);
          expect(fast * second).toBeGreaterThan(marker);
          for (let time = Math.ceil(marker / fast); time < second; time++) {
            expect(marker - (fast * time - marker)).toBeGreaterThan(
              length - slow * time,
            );
          }
          expect(marker - (fast * second - marker)).toBe(
            length - slow * second,
          );
          expect(length - slow * second).toBeGreaterThan(0);
          return length - slow * second;
        };
        expect(verifyMotion(a, b, turn, first)).toBe(answer);
        // Without the first record, both can run faster by the same amount.
        expect(
          verifyMotion(a + 1, b + 1, turn, length / (speedSum + 2)),
        ).not.toBe(answer);
        // Without the marker distance, change the two speeds in opposite
        // directions and move the marker so the second meeting time stays fixed.
        const change = [-1, 1].find(
          (offset) =>
            a + offset > b - offset &&
            length > second * (b - offset) &&
            turn + offset * second < length,
        );
        expect(change).toBeDefined();
        expect(
          verifyMotion(
            a + change!,
            b - change!,
            turn + change! * second,
            first,
          ),
        ).not.toBe(answer);
      }
    }
  }, 30_000);
});
