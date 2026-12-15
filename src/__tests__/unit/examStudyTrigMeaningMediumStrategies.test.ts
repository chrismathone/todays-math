import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_TRIG_MEANING_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3TrigMeaningMediumStrategies";
import { gcd } from "@/lib/elementary/math";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "trig-meaning-medium-teacher",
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
const section = "삼각비의 뜻";
const format = "객관식";
const [centroid, areaShares] = M3_TRIG_MEANING_MEDIUM_STRATEGIES_MCQ;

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

describe("J30501 trigonometric applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== centroid.id && family.id !== areaShares.id,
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
          (id) => id !== centroid.id && id !== areaShares.id,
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
        centroid.id,
        areaShares.id,
        "legacy:mid:3-2|삼각비|44U",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === centroid.id || item.familyId === areaShares.id) {
          expect(item.figureSpec?.version).toBe(2);
          expect(item.figureSvg).toContain("<svg");
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [centroid, areaShares]) {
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

  function checkChoices(
    family: typeof centroid,
    item: ReturnType<typeof centroid.generate>,
    expected: number,
    wrong: number[],
  ) {
    const { choices } = parseProblemContent(item.content);
    const printed = choices.map((choice) => Number(choice.replace(/\$/g, "")));
    expect([...printed].sort((a, b) => a - b)).toEqual(
      [expected, ...wrong].sort((a, b) => a - b),
    );
    for (const [index, mark] of CHOICE_MARKS.entries()) {
      expect(mark === item.answer).toBe(printed[index] === expected);
      expect(verifyDraft(family, { ...item, answer: mark }).valid).toBe(
        printed[index] === expected,
      );
    }
    expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/mu);
    expect(item.content).toMatch(/\\angle\\mathrm\{[A-Z]{3}\}/);
    expect(item.solution).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
    for (const { value } of findMathSpans(item.content + "\n" + item.solution))
      katex.renderToString(value, { strict: "error" });
  }

  it("rebuilds the centroid from coordinate averages and tests the independent givens", () => {
    for (let seed = 0; seed < 128; seed++) {
      const item = centroid.generate(101 * seed, seed % 13);
      const [gh, p, q] = parseProblemContent(item.content)
        .question.match(
          /\\overline\{\\mathrm\{GH\}\}=(\d+).*\\tan\\angle\\mathrm\{GCH\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
        )!
        .slice(1)
        .map(Number);
      const ch = (gh * q) / p;
      const ac = ch * 3;
      const bc = gh * 3;
      const B = [0, bc];
      const H = [ch, 0];
      const square = (B[0] - H[0]) ** 2 + (B[1] - H[1]) ** 2;
      const hypotenuse = Math.sqrt(square);
      expect(Number.isInteger(hypotenuse)).toBe(true);
      expect([ac / 3, bc / 3]).toEqual([ch, gh]);
      // A different upright side preserves the projected point and tangent
      // if the point is not required to be the centroid.
      expect(ch / ac + gh / (4 * gh)).toBeLessThan(1);
      expect(ch ** 2 + (4 * gh) ** 2).not.toBe(square);
      expect((ch + 1) ** 2 + bc ** 2).not.toBe(square);
      checkChoices(centroid, item, hypotenuse, [ch, bc, bc + ch, ac]);
    }
  });

  it("rebuilds both interior points by signed triangle areas", () => {
    for (let seed = 0; seed < 128; seed++) {
      const item = areaShares.generate(211 * seed, seed % 17);
      const [fromA, m, fromB, n, p, q] = parseProblemContent(item.content)
        .question.match(
          /\\mathrm\{ABD\}\$의 넓이는.*?\\dfrac\{(\d+)\}\{(\d+)\}.*?\\mathrm\{ABE\}\$의 넓이는.*?\\dfrac\{(\d+)\}\{(\d+)\}.*?\\tan\\angle\\mathrm\{BAC\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
        )!
        .slice(1)
        .map(Number);
      const ac = q * m * n;
      const bc = p * m * n;
      const cd = ac - q * n * fromA;
      const ce = bc - p * m * fromB;
      const twiceABD = bc * (ac - cd);
      const twiceABE = ac * (bc - ce);
      expect(twiceABD * m).toBe(ac * bc * fromA);
      expect(twiceABE * n).toBe(ac * bc * fromB);
      expect(cd * bc).not.toBe(ce * ac);
      const d = gcd(ce, cd);
      const wrongAD = ac - cd;
      const wrongBE = bc - ce;
      const swapNumerator = p * m * (n - fromA);
      const swapDenominator = q * n * (m - fromB);
      checkChoices(areaShares, item, ce / d, [
        cd / d,
        p,
        wrongBE / gcd(wrongAD, wrongBE),
        swapNumerator / gcd(swapNumerator, swapDenominator),
      ]);
    }
  });

  it("checks the schematic incidence, strict SVG and roman point labels", async () => {
    type Point = [number, number];
    type Figure = {
      points: Record<string, Point>;
      angles: Record<string, { right: boolean }>;
    };
    for (const [family, labels, rightAngles] of [
      [centroid, "ABCGH", 2],
      [areaShares, "ABCDE", 1],
    ] as const) {
      const item = family.generate(18, 0);
      const figure = item.figureSpec as unknown as Figure;
      const { A, B, C, G, H, D, E } = figure.points;
      expect(A[1]).toBe(C[1]);
      expect(B[0]).toBe(C[0]);
      expect(A[0]).toBeGreaterThan(C[0]);
      expect(B[1]).toBeGreaterThan(C[1]);
      if (family === centroid) {
        expect([3 * G[0], 3 * G[1]]).toEqual([
          A[0] + B[0] + C[0],
          A[1] + B[1] + C[1],
        ]);
        expect(H).toEqual([G[0], C[1]]);
        expect(H[0]).toBeGreaterThan(C[0]);
        expect(H[0]).toBeLessThan(A[0]);
      } else {
        expect(D[1]).toBe(C[1]);
        expect(E[0]).toBe(C[0]);
        expect(D[0]).toBeGreaterThan(C[0]);
        expect(E[1]).toBeGreaterThan(C[1]);
        expect(D[0]).toBeLessThan(A[0]);
        expect(E[1]).toBeLessThan(B[1]);
        expect((D[0] - C[0]) * (B[1] - C[1])).not.toBe(
          (E[1] - C[1]) * (A[0] - C[0]),
        );
      }
      expect(
        Object.values(figure.angles).filter(({ right }) => right),
      ).toHaveLength(rightAngles);
      const result = await renderFigureSpec(item.figureSpec, { strict: true });
      if (!result.ok) throw new Error(result.error);
      expect(result.droppedDimensions).toBeUndefined();
      const points = svgLabels(result.svg);
      expect(points.map(({ text }) => text).sort()).toEqual([...labels]);
      expect(
        points.every(
          ({ text, typeset }) =>
            typeset && toTex(text) === "\\mathrm{" + text + "}",
        ),
      ).toBe(true);
      await expect(
        renderFigureSpec(item.figureSpec, { strict: true }),
      ).resolves.toEqual(result);
      const changed = structuredClone(item);
      delete (changed.figureSpec?.points as Record<string, Point>).C;
      expect(verifyDraft(family, changed).valid).toBe(false);
    }
  }, 30_000);
});
