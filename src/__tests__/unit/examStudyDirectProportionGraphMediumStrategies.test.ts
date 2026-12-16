import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_DIRECT_PROPORTION_GRAPH_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1DirectProportionGraphMediumStrategies";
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
      id: "direct-proportion-graph-medium-teacher",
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
const section = "정비례 관계 y=ax의 그래프";
const format = "객관식";
const [midpoint, firstReturn] =
  M1_DIRECT_PROPORTION_GRAPH_MEDIUM_STRATEGIES_MCQ;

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

describe("J10404 direct-proportion graphs, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== midpoint.id && family.id !== firstReturn.id,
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
          (id) => id !== midpoint.id && id !== firstReturn.id,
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
        midpoint.id,
        firstReturn.id,
        "legacy:mid:1-1|정비례와 반비례|52V",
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
        for (const family of [midpoint, firstReturn]) {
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

  function checkChoices(
    family: typeof midpoint,
    item: ReturnType<typeof midpoint.generate>,
    answer: number,
    wrong: number[],
  ) {
    const { choices } = parseProblemContent(item.content);
    expect(choices).toHaveLength(5);
    const printedChoices = choices.map((choice) =>
      Number(choice.replace(/\$/g, "")),
    );
    expect(printedChoices.sort((a, b) => a - b)).toEqual(
      [answer, ...wrong].sort((a, b) => a - b),
    );
    for (const [index, mark] of CHOICE_MARKS.entries()) {
      const value = Number(choices[index].replace(/\$/g, ""));
      expect(mark === item.answer).toBe(value === answer);
      expect(verifyDraft(family, { ...item, answer: mark }).valid).toBe(
        value === answer,
      );
    }
    expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/mu);
  }

  it("reconstructs the midpoint by choosing one signed coordinate and checking the other", () => {
    const signs = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = midpoint.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      expect(stem).toContain(String.raw`\overline{\mathrm{PQ}}`);
      expect(stem).toContain(String.raw`\mathrm{M}`);
      const [a, b, c, d, m] = stem
        .match(
          /y=\\dfrac\{(\d+)\}\{(\d+)\}x.*y=-\\dfrac\{(\d+)\}\{(\d+)\}x.*중점이 \$\\mathrm\{M\}\((-?\d+),0\)/,
        )!
        .slice(1)
        .map(Number);
      // The two line equations and zero midpoint ordinate imply equal signs
      // for the two abscissas, which restricts both between 0 and 2m.
      const from = Math.min(0, 2 * m);
      const to = Math.max(0, 2 * m);
      const equalOrdinateMagnitudes = (u: number, v: number) =>
        a * d * u === c * b * v;
      const acceptable = Array.from(
        { length: to - from + 1 },
        (_, i) => from + i,
      ).filter((u) => equalOrdinateMagnitudes(u, 2 * m - u));
      expect(acceptable).toHaveLength(1);
      const [xP] = acceptable;
      const xQ = 2 * m - xP;
      signs.add(Math.sign(m));
      expect(equalOrdinateMagnitudes(2 * xP, 2 * xQ)).toBe(true);
      expect((2 * xP + 2 * xQ) / 2).not.toBe(m);
      expect((xP + 1 + xQ - 1) / 2).toBe(m);
      expect(equalOrdinateMagnitudes(xP + 1, xQ - 1)).toBe(false);
      checkChoices(midpoint, item, xP, [xQ, -xP, m, 2 * xP]);
    }
    expect(signs).toEqual(new Set([-1, 1]));
  });

  it("enumerates the signed coordinates after every move and checks the first return", () => {
    const answerSteps = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = firstReturn.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [h, v, j, w] = stem
        .match(
          /변화량은 각각 \$(-?\d+)\$, \$(-?\d+)\$이다\. 나에서 .*변화량은 각각 \$(-?\d+)\$, \$(-?\d+)\$/,
        )!
        .slice(1)
        .map(Number);
      const [, sign, a, b] = stem.match(/y=(-?)\\dfrac\{(\d+)\}\{(\d+)\}x/)!;
      const p = Number(sign + a);
      const q = Number(b);
      const onGraph = (x: number, y: number) => q * y === p * x;
      const returns = Array.from({ length: 40 }, (_, i) => i + 1).filter(
        (step) => {
          const firstMoves = Math.ceil(step / 2);
          const secondMoves = Math.floor(step / 2);
          return onGraph(
            firstMoves * h + secondMoves * j,
            firstMoves * v + secondMoves * w,
          );
        },
      );
      expect(returns).toHaveLength(1);
      const [step] = returns;
      expect(step % 2).toBe(1);
      const pairs = (step - 1) / 2;
      expect(
        onGraph((pairs + 1) * h + pairs * j, (pairs + 1) * v + pairs * w),
      ).toBe(true);
      expect(
        onGraph((pairs + 1) * h + pairs * j, (pairs + 1) * v + pairs * (w + 1)),
      ).toBe(false);
      answerSteps.add(step);
      checkChoices(firstReturn, item, step, [
        pairs,
        pairs + 1,
        step - 1,
        step + 1,
      ]);
    }
    expect(answerSteps.size).toBe(7);
  });
});
