import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_LINEAR_EQUATION_SOLVING_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1LinearEquationSolvingMediumStrategies";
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
      id: "linear-equation-solving-medium-teacher",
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
const section = "일차방정식의 풀이";
const format = "객관식";
const [signedGap, numeratorTransfer] =
  M1_LINEAR_EQUATION_SOLVING_MEDIUM_STRATEGIES_MCQ;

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

describe("J10306 linear equation solving, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== signedGap.id && family.id !== numeratorTransfer.id,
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
          (id) => id !== signedGap.id && id !== numeratorTransfer.id,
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
        signedGap.id,
        numeratorTransfer.id,
        "legacy:mid:1-1|일차방정식의 풀이|94T",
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
        for (const family of [signedGap, numeratorTransfer]) {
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
    family: typeof signedGap,
    item: ReturnType<typeof signedGap.generate>,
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

  it("checks both possible signed readings and identifies the necessary sign and trial records", () => {
    const observedSigns = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = signedGap.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [, direction, left, firstText, right, secondText] = stem.match(
        /우변보다 (크다|작다).*값이 \$(-?\d+)\$일 때.*뺀 값은 \$([^$]+)\$.*값이 \$(-?\d+)\$일 때.*절댓값은 \$([^$]+)\$/,
      )!;
      function parse(value: string): [number, number] {
        const fraction = value.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
        return fraction
          ? [Number(fraction[1] + fraction[2]), Number(fraction[3])]
          : [Number(value), 1];
      }
      const [firstNumerator, firstDenominator] = parse(firstText);
      const [gapNumerator, gapDenominator] = parse(secondText);
      const first = firstNumerator * gapDenominator;
      const gap = gapNumerator * firstDenominator;
      const u = Number(left);
      const v = Number(right);
      const span = v - u;
      const sign = direction === "크다" ? 1 : -1;
      observedSigns.add(sign);
      expect(Math.abs(first) < gap).toBe(true);
      expect(firstDenominator > 1 || gapDenominator > 1).toBe(true);
      const possibilities = [-gap, gap].map((second) => {
        const slopeNumerator = second - first;
        const constantNumerator = first * span - slopeNumerator * u;
        return {
          slopeNumerator,
          constantNumerator,
          root: -constantNumerator / slopeNumerator + 0,
        };
      });
      const [accepted] = possibilities.filter(
        ({ slopeNumerator }) => Math.sign(slopeNumerator * span) === sign,
      );
      const [other] = possibilities.filter(
        ({ slopeNumerator }) => Math.sign(slopeNumerator * span) !== sign,
      );
      expect(accepted.root).not.toBe(other.root);
      const { slopeNumerator, root } = accepted;
      for (const anchor of [u, v]) {
        const alternateRoot = (root + anchor) / 2;
        expect(alternateRoot).not.toBe(root);
        expect(2 * slopeNumerator * (anchor - alternateRoot)).toBe(
          slopeNumerator * (anchor - root),
        );
      }
      checkChoices(signedGap, item, root, [
        other.root,
        (u + v) / 2,
        u + (first * span) / slopeNumerator,
        v - (first * span) / slopeNumerator,
      ]);
    }
    expect(observedSigns).toEqual(new Set([-1, 1]));
  });

  it("independently clears fractions, checks the shifted root, and rejects four ways to misread the transfer", () => {
    const signs = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = numeratorTransfer.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [a, b, l, c, d, r, shift] = stem
        .match(
          /\\dfrac\{(\d+)x\+(\d+)\}\{(\d+)\}=\\dfrac\{(\d+)x\+(\d+)\}\{(\d+)\}.*뺀 값이 \$(\d+)\$/,
        )!
        .slice(1)
        .map(Number);
      function zeroOf(evaluate: (x: number) => number) {
        const intercept = evaluate(0);
        const slope = evaluate(1) - intercept;
        expect(slope).not.toBe(0);
        return -intercept / slope + 0;
      }
      const gap = (x: number, leftChange = 0, rightChange = 0) =>
        (a * x + b + leftChange) * r - (c * x + d + rightChange) * l;
      const original = zeroOf(gap);
      const shifted = original + shift;
      const root = zeroOf((t) => gap(shifted, -t, t));
      signs.add(Math.sign(root));
      expect(zeroOf((x) => gap(x, -root, root))).toBe(shifted);
      const laterRoot = shifted + l + r;
      const later = zeroOf((t) => gap(laterRoot, -t, t));
      expect(Number.isInteger(later)).toBe(true);
      expect(later).not.toBe(root);
      expect(zeroOf((x) => gap(x, -later, later))).toBe(laterRoot);
      checkChoices(numeratorTransfer, item, root, [
        zeroOf((t) => gap(shifted, t, -t)),
        zeroOf((t) => gap(shifted, -t, 0)),
        zeroOf((t) => gap(shifted, -t, -t)),
        zeroOf((t) => gap(shifted) - 2 * t),
      ]);
    }
    expect(signs).toEqual(new Set([-1, 1]));
  });
});
