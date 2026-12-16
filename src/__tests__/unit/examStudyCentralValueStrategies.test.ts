import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_CENTRAL_VALUE_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1CentralValueStrategies";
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
      id: "central-value-teacher",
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
const section = "대푯값";
const format = "객관식";
const [overlap, modeFrequency] = M1_CENTRAL_VALUE_STRATEGIES_MCQ;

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

describe("J10801 advanced representative values", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== overlap.id && family.id !== modeFrequency.id,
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
          (id) => id !== overlap.id && id !== modeFrequency.id,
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
        overlap.id,
        modeFrequency.id,
        "mcq:중1:replace-extreme-mean-and-median",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === overlap.id ||
          item.familyId === modeFrequency.id
        ) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [overlap, modeFrequency]) {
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

  it("rebuilds the observations and checks that the conditions select one answer", () => {
    const medianKinds = new Set<boolean>();
    const recordedSides = new Set<boolean>();
    const sum = (values: readonly number[]) =>
      values.reduce((total, value) => total + value, 0);
    const mean = (values: readonly number[]) => sum(values) / values.length;
    const segment = (size: number, total: number) =>
      Array.from(
        { length: size },
        (_, i) => Math.floor(total / size) + Number(i < total % size),
      );
    for (const family of [overlap, modeFrequency]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(\d+)\$$/.exec(choice)?.[1]),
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
        if (family === overlap) {
          const [days, nFirst, nLast, whole, first, last] = [
            "total",
            "firstCount",
            "lastCount",
            "wholeMean",
            "firstMean",
            "lastMean",
          ].map(number);
          const shared = Array.from({ length: days }, (_, i) => i).filter(
            (i) => i < nFirst && i >= days - nLast,
          );
          const outside = [
            ...segment(days - nLast, days * whole - nLast * last),
            ...segment(days - nFirst, days * whole - nFirst * first),
          ];
          const target = (days * whole - sum(outside)) / shared.length;
          const actual = [
            ...outside.slice(0, days - nLast),
            ...Array<number>(shared.length).fill(target),
            ...outside.slice(days - nLast),
          ];
          expect(actual).toHaveLength(days);
          expect(
            actual.every((value) => Number.isInteger(value) && value >= 0),
          ).toBe(true);
          expect(mean(actual)).toBe(whole);
          expect(mean(actual.slice(0, nFirst))).toBe(first);
          expect(mean(actual.slice(-nLast))).toBe(last);
          expect(mean(shared.map((i) => actual[i]))).toBe(answer);

          // Without the whole mean, one unit per shared day can be moved
          // from each exclusive segment while preserving both period means.
          const changed = [...actual];
          changed[0] -= shared.length;
          changed[days - 1] -= shared.length;
          for (const day of shared) changed[day]++;
          expect(changed.every((value) => value >= 0)).toBe(true);
          expect(mean(changed.slice(0, nFirst))).toBe(first);
          expect(mean(changed.slice(-nLast))).toBe(last);
          expect(mean(changed)).not.toBe(whole);
          expect(mean(shared.map((i) => changed[i]))).toBe(answer + 1);
          continue;
        }

        const [a, b, c, d] = item.parameters.values as readonly number[];
        const modes = item.parameters.modes as readonly number[];
        const [total, known, knownCount, median, requested] = [
          "total",
          "recordedValue",
          "knownCount",
          "center",
          "targetMode",
        ].map(number);
        const otherUnknown = [a, b, c, d].find(
          (value) => value !== known && !modes.includes(value),
        )!;
        const knownSide = known < median;
        const response = total / 2 - knownCount;
        medianKinds.add(Number.isInteger(median));
        recordedSides.add(knownSide);
        const records = (counts: Map<number, number>) =>
          [a, b, c, d].flatMap((value) =>
            Array<number>(counts.get(value)!).fill(value),
          );
        const getModes = (counts: Map<number, number>) => {
          const max = Math.max(...counts.values());
          return [a, b, c, d].filter((value) => counts.get(value) === max);
        };
        const medianOf = (data: number[]) =>
          (data[total / 2] + data[total / 2 - 1]) / 2;
        const counts = new Map([
          [known, knownCount],
          [otherUnknown, knownCount],
          ...modes.map((value) => [value, response] as const),
        ]);
        expect(records(counts)).toHaveLength(total);
        expect(medianOf(records(counts))).toBe(median);
        expect(getModes(counts)).toEqual(modes);
        expect(counts.get(requested)).toBe(answer);

        // Both modes can occur once fewer if the median is unconstrained.
        const noMedian = new Map(counts);
        noMedian.set(otherUnknown, knownCount + 2);
        for (const value of modes) noMedian.set(value, response - 1);
        expect(records(noMedian)).toHaveLength(total);
        expect(getModes(noMedian)).toEqual(modes);
        expect(medianOf(records(noMedian))).not.toBe(median);
        expect(noMedian.get(requested)).not.toBe(answer);
        // Without the two-mode condition, move one count within the other
        // half. Its size, and thus the two middle entries, stay the same.
        const noModes = new Map(counts);
        noModes.set(otherUnknown, knownCount - 1);
        noModes.set(requested, response + 1);
        expect(records(noModes)).toHaveLength(total);
        expect(medianOf(records(noModes))).toBe(median);
        expect(getModes(noModes)).toEqual([requested]);
        expect(noModes.get(requested)).not.toBe(answer);
      }
    }
    expect(medianKinds).toEqual(new Set([false, true]));
    expect(recordedSides).toEqual(new Set([false, true]));
  }, 30_000);
});
