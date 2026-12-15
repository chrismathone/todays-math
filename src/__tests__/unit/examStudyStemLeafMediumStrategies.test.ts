import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_STEM_LEAF_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1StemLeafMediumStrategies";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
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
      id: "stem-leaf-medium-teacher",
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

const course = "중1";
const section = "줄기와 잎 그림";
const format = "객관식";
const [digitCarries, forcedRanks] = M1_STEM_LEAF_MEDIUM_STRATEGIES_MCQ;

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

describe("J10802 stem-and-leaf diagrams, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== digitCarries.id && family.id !== forcedRanks.id,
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
          (id) => id !== digitCarries.id && id !== forcedRanks.id,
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
        digitCarries.id,
        forcedRanks.id,
        "mcq:중1:missing-leaf-order-statistics",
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
        for (const family of [digitCarries, forcedRanks]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeTruthy();
          expect(
            matchesStatisticsFigure(item.figureSpec!, item.figureSvg!),
          ).toBe(true);
          expect(
            matchesStatisticsFigure(
              { ...item.figureSpec!, headers: ["순위", "잎"] },
              item.figureSvg!,
            ),
          ).toBe(false);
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
  }, 105_000);

  it("independently enumerates nine time corrections, including carries at an exact second", () => {
    for (let index = 0; index < 192; index++) {
      const item = digitCarries.generate(109 * index, index % 19);
      const { question, choices } = parseProblemContent(item.content);
      const stem = Number(item.parameters.first);
      expect(question).toContain(String.raw`$${stem}\mid3$은 $${stem}.3$초`);
      const rows = item.figureSpec?.rows as [string, string][];
      const attempts = Array.from({ length: 9 }, (_, offset) => {
        const counts = rows.slice(0, 2).map(([line, leaves]) => {
          const values = leaves
            .split(" ")
            .map((digit) => Number(`${line}.${digit}`));
          return values.filter(
            (time) =>
              Number((time + (offset + 1) / 10).toFixed(1)) >= Number(line) + 1,
          ).length;
        });
        return { scale: offset + 1, first: counts[0], second: counts[1] };
      });
      const legal = attempts.filter(
        ({ first, second }) => first === 2 && second === 1,
      );
      expect(legal).toHaveLength(1);
      const { scale } = legal[0];
      const values = choices.map((choice) =>
        Number(choice.match(/^\$(\d+)/)?.[1]),
      );
      expect(values.filter((value) => value === scale)).toHaveLength(1);
      expect(values.indexOf(scale)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      // Either row's observation alone permits a second scale.
      expect(
        attempts.filter(({ first }) => first === 2).length,
      ).toBeGreaterThan(1);
      expect(
        attempts.filter(({ second }) => second === 1).length,
      ).toBeGreaterThan(1);
      const thresholdRow = rows[0][1]
        .split(" ")
        .filter((leaf) => Number(leaf) + scale === 10);
      expect(thresholdRow).toHaveLength(2); // Each repeated leaf must carry.
      expect(
        verifyDraft(digitCarries, {
          ...item,
          content: item.content.replace(
            String.raw`$${stem}\mid3$은 $${stem}.3$초`,
            String.raw`$${stem}\mid3$은 $${stem}.4$초`,
          ),
        }).valid,
      ).toBe(false);
      for (const mark of CHOICE_MARKS) {
        expect(verifyDraft(digitCarries, { ...item, answer: mark }).valid).toBe(
          mark === item.answer,
        );
      }
    }
  });

  it("independently tries every tie order to find the only unavoidable positions", () => {
    for (let index = 0; index < 192; index++) {
      const item = forcedRanks.generate(113 * index, index % 23);
      const { choices } = parseProblemContent(item.content);
      const rows = item.figureSpec?.rows as [string, string, string][];
      const toValues = (column: 1 | 2) =>
        rows.flatMap((row) =>
          row[column].split(" ").map((digit) => Number(row[0] + digit)),
        );
      const pooled = toValues(2);
      const groupA = toValues(1);
      const possibleA = new Set<number>();
      let offset = 0;
      for (const score of new Set(pooled)) {
        const length = pooled.filter((value) => score === value).length;
        const a = groupA.filter((value) => score === value).length;
        for (let mask = 0; mask < 2 ** length; mask++) {
          const spots = Array.from(
            { length },
            (_, position) => position,
          ).filter((position) => (mask & (1 << position)) !== 0);
          if (spots.length === a)
            spots.forEach((spot) => possibleA.add(offset + spot));
        }
        offset += length;
      }
      const forced = pooled.length - possibleA.size;
      const values = choices.map((choice) =>
        Number(choice.match(/^\$(\d+)/)?.[1]),
      );
      expect(values.filter((value) => value === forced)).toHaveLength(1);
      expect(values.indexOf(forced)).toBe(
        CHOICE_MARKS.findIndex((mark) => mark === item.answer),
      );
      expect(pooled.length - groupA.length).toBeGreaterThan(forced);
      expect(
        new Set(pooled.filter((score) => !groupA.includes(score))).size,
      ).toBe(3);
      const copiedRows = rows.map((row) => [...row]);
      const [first, second, ...other] = copiedRows[0][2].split(" ");
      copiedRows[0][2] = [second, first, ...other].join(" ");
      if (first !== second)
        expect(
          verifyDraft(forcedRanks, {
            ...item,
            figureSpec: { ...item.figureSpec!, rows: copiedRows },
          }).valid,
        ).toBe(false);
      for (const mark of CHOICE_MARKS) {
        expect(verifyDraft(forcedRanks, { ...item, answer: mark }).valid).toBe(
          mark === item.answer,
        );
      }
    }
  });
});
