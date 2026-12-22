import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M3_FACTORIZATION_APPLICATIONS_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3FactorizationApplicationsMediumStrategies";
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
      id: "factorization-applications-medium-teacher",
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
const section = "인수분해의 응용";
const format = "객관식";
const [nestedDifference, primeRemainders] =
  M3_FACTORIZATION_APPLICATIONS_MEDIUM_STRATEGIES_MCQ;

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

describe("J30203 factorization applications, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        !isLaterStudyBook(family.id) &&
        family.course === course &&
        family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== nestedDifference.id && family.id !== primeRemainders.id,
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
          !isLaterStudyBook(f.id) &&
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
          (id) => id !== nestedDifference.id && id !== primeRemainders.id,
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
        nestedDifference.id,
        primeRemainders.id,
        "mcq:중3:two-squares-area-via-factor-pairs",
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
        for (const family of [nestedDifference, primeRemainders]) {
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
    family: typeof nestedDifference,
    item: ReturnType<typeof nestedDifference.generate>,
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

  it("evaluates the original quotient exactly on both conjugate inputs", () => {
    for (let index = 0; index < 160; index++) {
      const item = nestedDifference.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [s, u, shiftedSquares, k, c] = stem
        .match(
          /x\+y=(\d+)\$, \$\(x\+(\d+)\)\^2\+\(y\+\d+\)\^2=(\d+)\$.*P\(t\)=t\^2-(\d+)t\+(\d+)/,
        )!
        .slice(1)
        .map(Number);

      // The exact values of 2x and 2y are center ± sqrt(radicand). Work
      // with 4P(x) and 4P(y) to keep all coefficients integral.
      const radicand = 2 * shiftedSquares - (s + 2 * u) ** 2;
      expect(radicand).toBeGreaterThan(0);
      expect(Number.isInteger(Math.sqrt(radicand))).toBe(false);
      const evaluate = (center: number, square: number, constant: number) => {
        const real = center ** 2 + square - 2 * k * center + 4 * constant;
        const radical = 2 * center - 2 * k;
        return (4 * real * radical) / 16;
      };
      const answer = evaluate(s, radicand, c);
      const reflected = -s - 4 * u;
      expect(((reflected + 2 * u) ** 2 + radicand) / 2).toBe(shiftedSquares);
      expect(evaluate(reflected, radicand, c)).not.toBe(answer);
      expect(evaluate(s, radicand + 2, c)).not.toBe(answer);
      checkChoices(nestedDifference, item, answer, [
        answer / (s - k),
        -answer,
        evaluate(s, 2 * shiftedSquares - s ** 2, c),
        evaluate(s, radicand, c / 2),
      ]);
    }
  });

  it("exhausts both expanded polynomial conditions on every remainder", () => {
    for (let index = 0; index < 160; index++) {
      const item = primeRemainders.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [linearP, constantP, linearQ, constantQ, modulus] = stem
        .match(
          /P=x\^2\+(\d+)x\+(\d+)\$, \$Q=x\^2\+(\d+)x\+(\d+)\$.*모두 \$(\d+)\$의 배수/,
        )!
        .slice(1)
        .map(Number);
      const residues = Array.from({ length: modulus }, (_, r) => r);
      const P = (r: number) => r ** 2 + linearP * r + constantP;
      const Q = (r: number) => r ** 2 + linearQ * r + constantQ;
      const p = residues.find((r) => r > 1 && modulus % r === 0)!;
      const q = modulus / p;
      const onlyP = residues.filter((r) => P(r) % modulus === 0);
      const onlyQ = residues.filter((r) => Q(r) % modulus === 0);
      const shared = onlyP.filter((r) => onlyQ.includes(r));
      expect(onlyP).toHaveLength(4);
      expect(onlyQ).toHaveLength(4);
      expect(shared).toHaveLength(1);
      const [answer] = shared;
      expect(P(answer + modulus) % modulus).toBe(0);
      expect(Q(answer + modulus) % modulus).toBe(0);
      expect(
        residues.filter((r) => P(r) % p === 0 && Q(r) % p === 0),
      ).toHaveLength(q);
      expect(
        residues.filter((r) => P(r) % q === 0 && Q(r) % q === 0),
      ).toHaveLength(p);

      const pFactors = residues.filter((t) => t * (linearP - t) === constantP);
      const qFactors = residues.filter((t) => t * (linearQ - t) === constantQ);
      const [a] = pFactors.filter((t) => qFactors.includes(t + p));
      const b = linearP - a;
      const swapped = residues.find(
        (r) => (r + b) % p === 0 && (r + a) % q === 0,
      )!;
      const distractors = [
        modulus - a,
        modulus - b,
        modulus - (a + p),
        swapped,
      ];
      expect(
        distractors
          .slice(0, 2)
          .every((r) => onlyP.includes(r) && !onlyQ.includes(r)),
      ).toBe(true);
      expect(onlyQ.includes(distractors[2])).toBe(true);
      expect(onlyP.includes(swapped)).toBe(true);
      checkChoices(primeRemainders, item, answer, distractors);
    }
  });
});
