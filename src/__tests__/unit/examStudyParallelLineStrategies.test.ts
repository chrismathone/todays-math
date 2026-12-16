import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_PARALLEL_LINE_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1ParallelLineStrategies";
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
      id: "parallel-lines-teacher",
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
const section = "평행선";
const format = "객관식";
const [recordRepair, matchedTurns] = M1_PARALLEL_LINE_STRATEGIES_MCQ;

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

describe("J10505 advanced parallel lines", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== recordRepair.id && family.id !== matchedTurns.id,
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
          (id) => id !== recordRepair.id && id !== matchedTurns.id,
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
        recordRepair.id,
        matchedTurns.id,
        "legacy:mid:1-2|위치 관계|81X",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === recordRepair.id ||
          item.familyId === matchedTurns.id
        ) {
          expect(item.figureSpec).toBeNull();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [recordRepair, matchedTurns]) {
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

  it("verifies separate geometric arguments, one correct choice and necessary conditions", () => {
    const corrections = new Set<number>();
    for (const family of [recordRepair, matchedTurns]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(\d+)\^\\circ\$$/.exec(choice)?.[1]),
        );
        const answer = values[index];
        expect(
          values.every(
            (angle) => Number.isInteger(angle) && angle > 0 && angle < 180,
          ),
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
        expect(item.content).not.toMatch(
          /\\(?:angle|overline|overrightarrow)\{?[A-Z]/,
        );

        const number = (key: string) => Number(item.parameters[key]);
        if (family === recordRepair) {
          const [a, b, c, d, gap] = [
            "topT",
            "topU",
            "bottomT",
            "bottomU",
            "gap",
          ].map(number);
          const measured = [a, b, c, d];
          const angleT = a === c ? a : b - gap;
          const angleU = b === d ? b : a + gap;
          const corrected = [angleT, angleU, angleT, angleU];
          const errors = corrected
            .map((value, i) => (value === measured[i] ? -1 : i))
            .filter((i) => i >= 0);
          expect(errors).toHaveLength(1);
          const [error] = errors;
          expect(corrected[error]).toBe(answer);
          expect(0 < angleT && angleT < angleU && angleU < 90).toBe(true);
          corrections.add(error);

          // The unordered observed angle still allows the opposite ray order.
          const droppedOrder = [...corrected];
          droppedOrder[error] = droppedOrder[(error + 2) % 4] = measured[error];
          expect(droppedOrder[0] - droppedOrder[1]).toBe(gap);
          expect(
            droppedOrder.filter((value, i) => value !== measured[i]),
          ).toHaveLength(1);
          expect(measured[error]).not.toBe(answer);

          // Without parallel baselines, the incorrect row can have a different
          // tilt. Keep the reported angle at the corrected ray and repair the
          // angle of the other ray in that row instead.
          const adjacent = error ^ 1;
          const nonParallel = [...corrected];
          nonParallel[error] = measured[error];
          nonParallel[adjacent] =
            measured[error] + (error % 2 === 0 ? gap : -gap);
          expect(nonParallel[1] - nonParallel[0]).toBe(gap);
          expect(nonParallel[3] - nonParallel[2]).toBe(gap);
          expect(
            nonParallel.filter((value, i) => value !== measured[i]),
          ).toEqual([nonParallel[adjacent]]);
          expect(nonParallel.every((value) => value > 0 && value < 90)).toBe(
            true,
          );
          expect(nonParallel[adjacent]).not.toBe(answer);
          continue;
        }

        const a = number("a");
        const b = 180 - number("oppositeB");
        const c = number("c");
        const d = 180 - number("oppositeD");
        const meetingTurn = [
          (c - a) / 2,
          (d - a) / 2,
          (c - b) / 2,
          (d - b) / 2,
        ];
        const counts = new Map<number, number>();
        for (const change of meetingTurn)
          counts.set(change, (counts.get(change) ?? 0) + 1);
        expect([...counts].filter(([, pairs]) => pairs === 2)).toEqual([
          [answer, 2],
        ]);
        expect(a + answer).toBe(c - answer);
        expect(b + answer).toBe(d - answer);
        expect(a + answer).toBeLessThan(b + answer);
        expect(a + answer).toBeGreaterThan(0);
        expect(b + answer).toBeLessThan(180);

        // Requiring only one pair would admit either unmatched turning angle.
        expect([...counts].filter(([, pairs]) => pairs === 1)).toHaveLength(2);
        // Without the second line's initial reading, it could be below the
        // first, allowing the other pairing and a different common turn.
        const alternativeB = a - (d - c);
        const alternativeTurn = (d - a) / 2;
        expect(alternativeB).toBeGreaterThan(0);
        expect(alternativeB + alternativeTurn).toBe(c - alternativeTurn);
        expect(a + alternativeTurn).toBe(d - alternativeTurn);
        expect(alternativeTurn).not.toBe(answer);
      }
    }
    expect(corrections).toEqual(new Set([0, 1, 2, 3]));
  }, 30_000);
});
