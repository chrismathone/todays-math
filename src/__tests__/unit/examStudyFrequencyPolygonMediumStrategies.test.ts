import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_FREQUENCY_POLYGON_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1FrequencyPolygonMediumStrategies";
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
      id: "frequency-polygon-medium-teacher",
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
const section = "도수분포다각형";
const format = "객관식";
const [symmetricPairs, rankTrims] = M1_FREQUENCY_POLYGON_MEDIUM_STRATEGIES_MCQ;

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

describe("J10805 frequency polygons, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== symmetricPairs.id && family.id !== rankTrims.id,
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
          (id) => id !== symmetricPairs.id && id !== rankTrims.id,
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
        symmetricPairs.id,
        rankTrims.id,
        "mcq:중1:frequency-polygon-area-gap",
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
        for (const family of [symmetricPairs, rankTrims]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          expect(item.figureSvg).toBeTruthy();
          expect(
            matchesStatisticsFigure(item.figureSpec!, item.figureSvg!),
          ).toBe(true);
          expect(
            matchesStatisticsFigure(
              { ...item.figureSpec!, xLabel: "(초)" },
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

  it("independently checks the symmetric pair capacity and necessity of both pairing rules", () => {
    for (let variant = 0; variant < 192; variant++) {
      const item = symmetricPairs.generate(98 * variant, variant % 17);
      const { question, choices } = parseProblemContent(item.content);
      const width = Number(item.parameters.width);
      const values = item.figureSpec?.values as number[];
      expect(item.figureSpec?.classes).toEqual(
        [1, 2, 3, 4, 5, 6].map((index) => index * width),
      );
      const target = Number(/계급값을 더하면 \$(\d+)\$분/.exec(question)?.[1]);
      const centers = [3, 5, 7, 9, 11].map((factor) => (factor * width) / 2);
      const eligible = centers.flatMap((left, i) =>
        centers.flatMap((right, j) =>
          i <= j && left + right === target ? [[i, j]] : [],
        ),
      );
      expect(eligible).toEqual([
        [0, 4],
        [1, 3],
        [2, 2],
      ]);

      // Enumerate the number assigned to each of the three disjoint sets.
      const canMake = new Set<number>();
      for (let outside = 0; outside <= values[0]; outside++) {
        for (let inside = 0; inside <= values[1]; inside++) {
          for (let middle = 0; middle <= values[2]; middle++) {
            if (
              outside <= values[4] &&
              inside <= values[3] &&
              middle * 2 <= values[2]
            )
              canMake.add(outside + inside + middle);
          }
        }
      }
      const answer = Math.max(...canMake);
      const choiceValues = choices.map((choice) =>
        Number(choice.match(/^\$?(\d+)/)?.[1]),
      );
      expect(new Set(choiceValues).size).toBe(5);
      expect(choiceValues[CHOICE_MARKS.indexOf(item.answer as "①")]).toBe(
        answer,
      );
      expect(
        choiceValues.reduce(
          (total, count) => total + Number(count === answer),
          0,
        ),
      ).toBe(1);
      expect([...canMake].filter((count) => count > answer)).toHaveLength(0);

      const countAll = values.reduce((sum, count) => sum + count, 0);
      expect(Math.floor(countAll / 2)).toBeGreaterThan(answer); // Remove the sum rule.
      expect(answer - Math.floor(values[2] / 2)).toBeLessThan(answer); // Exclude same-class pairs.
      expect(values[0] * values[4] + values[1] * values[3]).toBeGreaterThan(
        answer,
      ); // Drop the single-use rule and take all eligible cross-class pairs.
      for (const mark of CHOICE_MARKS) {
        expect(
          verifyDraft(symmetricPairs, { ...item, answer: mark }).valid,
        ).toBe(mark === item.answer);
      }
    }
  });

  it("independently enumerates both ranks and checks each included or excluded edge", () => {
    for (let variant = 0; variant < 192; variant++) {
      const item = rankTrims.generate(103 * variant, variant % 19);
      const { choices } = parseProblemContent(item.content);
      const values = item.figureSpec?.values as number[];
      const width = Number(item.parameters.width);
      const observations = values.flatMap((count, index) =>
        Array.from(
          { length: count },
          (_, offset) => (index + 1) * width + (width * offset) / count,
        ),
      );
      const cases = Array.from(
        { length: Math.floor((observations.length - 1) / 2) },
        (_, index) => {
          const k = index + 1;
          return {
            k,
            remaining: [
              ...new Set(
                observations.slice(k, -k).map((x) => Math.floor(x / width)),
              ),
            ].join(","),
          };
        },
      );
      const valid = cases.filter(({ remaining }) => remaining === "2,3,4");
      const choiceValues = choices.map((choice) =>
        Number(choice.match(/^\$?(\d+)/)?.[1]),
      );
      expect(new Set(choiceValues).size).toBe(5);
      expect(choiceValues[CHOICE_MARKS.indexOf(item.answer as "①")]).toBe(
        valid.length,
      );
      expect(
        choiceValues.filter((count) => count === valid.length),
      ).toHaveLength(1);
      const first = valid[0].k;
      const last = valid.at(-1)!.k;
      const tooFew = cases.find(({ k }) => k === first - 1)!.remaining;
      const tooMany = cases.find(({ k }) => k === last + 1)!.remaining;
      expect(["1,2,3,4", "2,3,4,5"]).toContain(tooFew);
      expect(["2,3", "3,4"]).toContain(tooMany);
      // Relaxing the requirement at either end changes the range.
      expect(
        cases.filter(({ remaining }) => [tooFew, "2,3,4"].includes(remaining))
          .length,
      ).toBeGreaterThan(valid.length);
      expect(
        cases.filter(({ remaining }) => [tooMany, "2,3,4"].includes(remaining))
          .length,
      ).toBeGreaterThan(valid.length);
      for (const mark of CHOICE_MARKS) {
        expect(verifyDraft(rankTrims, { ...item, answer: mark }).valid).toBe(
          mark === item.answer,
        );
      }
    }
  });
});
