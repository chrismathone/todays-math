import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_COMMON_DIVISOR_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1CommonDivisorMediumStrategies";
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
      id: "common-divisor-medium-teacher",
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
const section = "공약수와 최대공약수";
const format = "객관식";
const [divisorGroups, matchedDivider] = M1_COMMON_DIVISOR_MEDIUM_STRATEGIES_MCQ;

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

describe("J10103 common divisors, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== divisorGroups.id && family.id !== matchedDivider.id,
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
          (id) => id !== divisorGroups.id && id !== matchedDivider.id,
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
        divisorGroups.id,
        matchedDivider.id,
        "legacy:mid:1-1|최대공약수와 최소공배수|31T",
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
        for (const family of [divisorGroups, matchedDivider]) {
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
    family: typeof divisorGroups,
    item: ReturnType<typeof divisorGroups.generate>,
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

  function divisors(n: number) {
    const small = Array.from(
      { length: Math.floor(Math.sqrt(n)) },
      (_, i) => i + 1,
    ).filter((d) => n % d === 0);
    return [...new Set(small.flatMap((d) => [d, n / d]))];
  }

  function commonDivisors(left: number, right: number) {
    return divisors(left).filter((value) => right % value === 0);
  }

  it("recounts each group from actual divisors and verifies that both counts matter", () => {
    for (let index = 0; index < 160; index++) {
      const item = divisorGroups.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [p, q, otherCount, squareCount] = stem
        .match(
          /소인수는 \$(\d+)\$, \$(\d+)\$뿐이다\. \$\d+\$의 배수가 아닌 공약수는 \$(\d+)\$개이고, \$\d+\^\{2\}\$의 배수인 공약수는 \$(\d+)\$개/,
        )!
        .slice(1)
        .map(Number);
      const countTypes = (n: number) => {
        const actual = commonDivisors(n, 2 * n);
        return [
          actual.filter((value) => value % p !== 0).length,
          actual.filter((value) => value % (p * p) === 0).length,
        ];
      };
      const candidates = [];
      for (let exponent = 2; ; exponent++) {
        const value = p ** exponent * q ** (otherCount - 1);
        if (value > 20_000) break;
        const [other, square] = countTypes(value);
        if (other === otherCount && square === squareCount) {
          candidates.push({ value, exponent });
        }
      }
      expect(candidates).toHaveLength(1);
      const [{ value: answer, exponent: firstExponent }] = candidates;
      const alternate = p ** (otherCount + 1) * q ** (firstExponent - 2);
      expect(alternate).not.toBe(answer);
      expect(countTypes(alternate)[1]).toBe(squareCount);
      expect(countTypes(alternate)[0]).not.toBe(otherCount);
      expect(countTypes(answer * p)[0]).toBe(otherCount);
      expect(countTypes(answer * p)[1]).not.toBe(squareCount);
      checkChoices(divisorGroups, item, answer, [
        answer / p,
        answer * p,
        answer * q,
        p ** (otherCount - 1) * q ** firstExponent,
      ]);
    }
  });

  it("enumerates the exact common divisors before comparing the two greatest divisors", () => {
    for (let index = 0; index < 160; index++) {
      const item = matchedDivider.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [left, right, reference] = stem
        .match(
          /두 자연수 \$(\d+)\$, \$(\d+)\$ 각각에 대해.*\$d\$와 \$(\d+)\$의 최대공약수와 같을 때/,
        )!
        .slice(1)
        .map(Number);
      const available = commonDivisors(left, right);
      const quotientGcd = (d: number) =>
        Math.max(...commonDivisors(left / d, right / d));
      const targetGcd = (d: number, target = reference) =>
        Math.max(...commonDivisors(d, target));
      const matches = available.filter((d) => quotientGcd(d) === targetGcd(d));
      expect(matches).toHaveLength(1);
      const [answer] = matches;
      const greatest = Math.max(...available);
      expect(greatest).not.toBe(answer);
      expect(
        available.filter((d) => quotientGcd(d) === targetGcd(d, 1)),
      ).toEqual([greatest]);
      const marks = parseProblemContent(item.content).choices;
      const others = marks
        .map((choice) => Number(choice.replace(/\$/g, "")))
        .filter((value) => value !== answer);
      expect(others).toContain(quotientGcd(answer));
      expect(
        others.every(
          (d) => available.includes(d) && quotientGcd(d) !== targetGcd(d),
        ),
      ).toBe(true);
      checkChoices(matchedDivider, item, answer, others);
    }
  });
});
