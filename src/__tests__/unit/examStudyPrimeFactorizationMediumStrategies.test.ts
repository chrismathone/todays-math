import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_PRIME_FACTORIZATION_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PrimeFactorizationMediumStrategies";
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
      id: "prime-factorization-medium-teacher",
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
const section = "소인수분해";
const format = "객관식";
const [inventory, omittedFactor] = M1_PRIME_FACTORIZATION_MEDIUM_STRATEGIES_MCQ;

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

describe("J10102 prime factorization, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== inventory.id && family.id !== omittedFactor.id,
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
          (id) => id !== inventory.id && id !== omittedFactor.id,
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
        inventory.id,
        omittedFactor.id,
        "mcq:중1:square-multiple-minimum-multiplier",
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
        for (const family of [inventory, omittedFactor]) {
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
    family: typeof inventory,
    item: ReturnType<typeof inventory.generate>,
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

  it("enumerates inventories with the printed product and verifies that each observation matters", () => {
    const possibleAnswers = new Set<number>();
    for (let index = 0; index < 160; index++) {
      const item = inventory.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [total, p, first, q, second, difference] = stem
        .match(
          /모두 \$(\d+)\$장.*소인수분해는 \$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\$이다.*카드보다 \$(\d+)\$장 더 많다/,
        )!
        .slice(1)
        .map(Number);
      const product = BigInt(p) ** BigInt(first) * BigInt(q) ** BigInt(second);
      const arrangements = [];
      for (let repeated = 0; repeated <= first / 2; repeated++) {
        for (
          let mixed = 0;
          mixed <= Math.min(first - 2 * repeated, second);
          mixed++
        ) {
          const compositeProduct =
            BigInt(p * p) ** BigInt(repeated) * BigInt(p * q) ** BigInt(mixed);
          let remainder = product / compositeProduct;
          let onlyP = 0;
          let onlyQ = 0;
          while (remainder % BigInt(p) === BigInt(0)) {
            onlyP++;
            remainder /= BigInt(p);
          }
          while (remainder % BigInt(q) === BigInt(0)) {
            onlyQ++;
            remainder /= BigInt(q);
          }
          expect(remainder).toBe(BigInt(1));
          arrangements.push({
            onlyQ,
            repeated,
            mixed,
            count: onlyP + onlyQ + repeated + mixed,
          });
        }
      }
      const withCount = arrangements.filter(({ count }) => count === total);
      const withDifference = arrangements.filter(
        ({ repeated, mixed }) => repeated - mixed === difference,
      );
      const matching = withCount.filter((arrangement) =>
        withDifference.includes(arrangement),
      );
      expect(matching).toHaveLength(1);
      const [{ onlyQ, repeated, mixed }] = matching;
      expect(withCount.some((arrangement) => arrangement.onlyQ !== onlyQ)).toBe(
        true,
      );
      expect(
        withDifference.some((arrangement) => arrangement.onlyQ !== onlyQ),
      ).toBe(true);
      possibleAnswers.add(onlyQ);
      checkChoices(inventory, item, onlyQ, [
        second,
        second - repeated - mixed,
        second - repeated,
        mixed,
      ]);
    }
    expect(possibleAnswers.size).toBeGreaterThan(5);
  });

  it("checks every omitted number by multiplying and comparing both recorded conditions", () => {
    for (let index = 0; index < 160; index++) {
      const item = omittedFactor.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [low, high, twos, zeros] = stem
        .match(
          /\$(\d+)\$부터 \$(\d+)\$까지의 자연수.*\$2\$의 지수는 \$(\d+)\$이다.*정확히 \$(\d+)\$개/,
        )!
        .slice(1)
        .map(Number);
      const values = Array.from({ length: high - low + 1 }, (_, i) => low + i);
      const original = values.reduce(
        (product, value) => product * BigInt(value),
        BigInt(1),
      );
      const cases = values.map((excluded) => {
        const product = original / BigInt(excluded);
        const trailing = String(product).match(/0*$/)![0].length;
        let odd = product;
        let twoCount = 0;
        while (odd % BigInt(2) === BigInt(0)) {
          twoCount++;
          odd /= BigInt(2);
        }
        return { excluded, trailing, twoCount };
      });
      const matchTwos = cases.filter(({ twoCount }) => twoCount === twos);
      const matchZeros = cases.filter(({ trailing }) => trailing === zeros);
      const accepted = matchTwos.filter((candidate) =>
        matchZeros.includes(candidate),
      );
      expect(accepted).toHaveLength(1);
      expect(matchTwos.length).toBeGreaterThanOrEqual(3);
      expect(matchZeros.length).toBeGreaterThanOrEqual(3);
      const [{ excluded }] = accepted;
      const options = parseProblemContent(item.content).choices.map((choice) =>
        Number(choice.replace(/\$/g, "")),
      );
      const wrong = options.filter((value) => value !== excluded);
      expect(
        wrong.filter((value) =>
          matchTwos.some((row) => row.excluded === value),
        ),
      ).toHaveLength(2);
      expect(
        wrong.filter((value) =>
          matchZeros.some((row) => row.excluded === value),
        ),
      ).toHaveLength(2);
      checkChoices(omittedFactor, item, excluded, wrong);
    }
  });
});
