import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_COMMON_MULTIPLE_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1CommonMultipleMediumStrategies";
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
      id: "common-multiple-medium-teacher",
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
const section = "공배수와 최소공배수";
const format = "객관식";
const [pairedMultiples, restoredNumber] =
  M1_COMMON_MULTIPLE_MEDIUM_STRATEGIES_MCQ;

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

describe("J10104 common multiples, medium challenge", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== pairedMultiples.id && family.id !== restoredNumber.id,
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
          (id) => id !== pairedMultiples.id && id !== restoredNumber.id,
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
        pairedMultiples.id,
        restoredNumber.id,
        "legacy:mid:1-1|최대공약수와 최소공배수|51V",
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
        for (const family of [pairedMultiples, restoredNumber]) {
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
    family: typeof pairedMultiples,
    item: ReturnType<typeof pairedMultiples.generate>,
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

  it("enumerates actual pairs with the printed sum and checks the common-divisor filter", () => {
    for (let index = 0; index < 160; index++) {
      const item = pairedMultiples.generate(101 * index, index % 19);
      const stem = parseProblemContent(item.content).question;
      const [a, b, total, limit] = stem
        .match(
          /두 자연수 \$(\d+)\$, \$(\d+)\$의 양의 공배수.*고른 두 수의 합은 \$(\d+)\$.*최대공약수는 \$(\d+)\$보다 작다/,
        )!
        .slice(1)
        .map(Number);
      const possible = [];
      for (let left = a; left < total / 2; left += a) {
        const right = total - left;
        if (left % b === 0 && right % a === 0 && right % b === 0) {
          possible.push([left, right] as const);
        }
      }
      const multiple = possible[0][0];
      const prime = divisors(total / multiple)
        .filter((value) => value > 1 && divisors(value).length === 2)
        .find((value) => value !== 2)!;
      const accepted = possible.filter(
        ([left, right]) =>
          Math.max(...divisors(left).filter((d) => right % d === 0)) ===
          multiple,
      );
      expect(possible.length).toBeGreaterThan(accepted.length);
      expect(accepted.length).toBeGreaterThan(1);
      expect(limit).toBe(2 * multiple);
      expect(possible).toContainEqual([2 * multiple, total - 2 * multiple]);
      expect(accepted).not.toContainEqual([2 * multiple, total - 2 * multiple]);
      expect(divisors(1).filter((d) => (total - 1) % d === 0)).toEqual([1]);
      expect(1 % a).not.toBe(0);
      expect(3 * multiple).not.toBe(total);
      checkChoices(pairedMultiples, item, accepted.length, [
        possible.length,
        possible.filter(([left]) => left % (2 * multiple) !== 0).length,
        possible.filter(([left]) => left % (prime * multiple) !== 0).length,
        possible.filter(([left]) => left % (2 * multiple) !== 0).length -
          possible.filter(([left]) => left % (prime * multiple) === 0).length,
      ]);
    }
  });

  it("exhausts divisors of the printed first least common multiple and checks each changed pair", () => {
    const firstCommon = (a: number, b: number) => {
      const step = Math.max(a, b);
      for (let n = step; n <= a * b; n += step) {
        if (n % a === 0 && n % b === 0) return n;
      }
      throw Error("두 자연수의 양의 공배수가 필요합니다.");
    };
    for (let index = 0; index < 160; index++) {
      const item = restoredNumber.generate(211 * index, index % 21);
      const stem = parseProblemContent(item.content).question;
      const [
        p,
        u,
        q,
        v,
        s,
        e,
        t,
        f,
        r,
        first,
        firstScale,
        second,
        exponent,
        secondScale,
      ] = stem
        .match(
          /자연수 \$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\$와 \$x\$의 최소공배수는 \$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\\times(\d+)\$이다.*x\$ 대신 \$(\d+)x\$를 쓰면.*처음의 \$(\d+)\$배가 된다.*x\$ 대신 \$(\d+)\^\{(\d+)\}x\$를 쓰면.*처음의 \$(\d+)\$배가 된다/,
        )!
        .slice(1)
        .map(Number);
      const base = p ** u * q ** v;
      const original = s ** e * t ** f * r;
      const candidates = divisors(original).filter(
        (x) => firstCommon(base, x) === original,
      );
      const firstMatches = candidates.filter(
        (x) => firstCommon(base, first * x) === firstScale * original,
      );
      const secondMatches = candidates.filter(
        (x) =>
          firstCommon(base, second ** exponent * x) === secondScale * original,
      );
      expect(firstMatches.length).toBeGreaterThan(1);
      expect(secondMatches.length).toBeGreaterThan(1);
      const matches = firstMatches.filter((x) => secondMatches.includes(x));
      expect(matches).toHaveLength(1);
      const [answer] = matches;
      const wrong = [answer / p, answer / q, answer * q, answer / r];
      expect(secondMatches).toContain(wrong[0]);
      expect(firstMatches).toContain(wrong[1]);
      expect(firstMatches).toContain(wrong[2]);
      expect(candidates).not.toContain(wrong[3]);
      checkChoices(restoredNumber, item, answer, wrong);
    }
  });
});
