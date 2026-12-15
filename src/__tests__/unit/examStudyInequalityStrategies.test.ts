import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_INEQUALITY_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2InequalityStrategies";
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
      id: "inequality-teacher",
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

const course = "중2";
const section = "일차부등식의 활용(개수, 예금액, 유리한 방법)";
const format = "객관식";
const [monthlyLedger, twoTies] = M2_INEQUALITY_STRATEGIES_MCQ;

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

describe("Advanced linear inequality applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== monthlyLedger.id && family.id !== twoTies.id,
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
          (id) => id !== monthlyLedger.id && id !== twoTies.id,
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
        monthlyLedger.id,
        twoTies.id,
        "legacy:mid:2-1|일차부등식의 활용|38W",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      expect(
        sheet.questions.every(
          ({ figureSpec, unitSections }) =>
            figureSpec === null && unitSections.includes(section),
        ),
      ).toBe(true);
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

  it("checks discrete solutions, all five options, and the effect of removing conditions", () => {
    for (const family of [monthlyLedger, twoTies]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const answer = Number(
          choices[
            CHOICE_MARKS.indexOf(item.answer as (typeof CHOICE_MARKS)[number])
          ]?.slice(1, -1),
        );
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(2);
        expect(item.solution).not.toMatch(/[?？]|^\s*\d+\./m);
        for (const [, expression] of (
          item.content +
          "\n" +
          item.solution
        ).matchAll(/\$([^$\n]+)\$/g)) {
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        }

        const param = (key: string) => Number(item.parameters[key]);
        if (family === monthlyLedger) {
          const initial = param("initial");
          const withdrawal = param("withdrawal");
          const reduction = param("reduction");
          const reserve = param("reserve");
          const cap = param("cap");
          const realLower = (reserve + withdrawal - initial) / 3;
          const realUpper = (cap + withdrawal + reduction - initial) / 5;
          const first = Math.ceil(realLower);
          const last = Math.floor(realUpper);
          expect(first - 1).toBeLessThan(realLower);
          expect(last + 1).toBeGreaterThan(realUpper);
          expect(first).toBeGreaterThan(realLower);
          expect(last).toBeLessThan(realUpper);
          expect(last - first + 1).toBe(answer);

          // Both neighbors still meet the other month's bound.
          const below = first - 1;
          const above = last + 1;
          expect(initial + 3 * below - withdrawal).toBeLessThan(reserve);
          expect(
            initial + 5 * below - withdrawal - reduction,
          ).toBeLessThanOrEqual(cap);
          expect(2 * below - reduction).toBeGreaterThan(0);
          expect(initial + 3 * above - withdrawal).toBeGreaterThanOrEqual(
            reserve,
          );
          expect(initial + 5 * above - withdrawal - reduction).toBeGreaterThan(
            cap,
          );
        } else {
          const threshold = param("threshold");
          const limit = param("limit");
          const earlyRate = param("earlyRate");
          const lateRate = param("lateRate");
          const rateB = param("rateB");
          const fee = param("fee");
          const firstTie = fee / (earlyRate - rateB);
          const extraCost = threshold * (earlyRate - lateRate);
          const secondTie = (extraCost - fee) / (rateB - lateRate);
          expect(Number.isInteger(firstTie)).toBe(true);
          expect(Number.isInteger(secondTie)).toBe(true);
          expect(firstTie).toBeLessThan(threshold);
          expect(secondTie).toBeGreaterThan(threshold);
          expect(firstTie - 1 + limit - secondTie).toBe(answer);
          const differences = Array.from({ length: limit }, (_, index) => {
            const quantity = index + 1;
            return (
              earlyRate * Math.min(quantity, threshold) +
              lateRate * Math.max(0, quantity - threshold) -
              rateB * quantity -
              fee
            );
          });
          expect(
            differences.flatMap((difference, index) =>
              difference === 0 ? [index + 1] : [],
            ),
          ).toEqual([firstTie, secondTie]);
          expect(
            differences.filter((difference) => difference <= 0),
          ).toHaveLength(answer + 2);
          expect(differences[secondTie]).toBeLessThan(0);
          expect((earlyRate - rateB) * (secondTie + 1) - fee).toBeGreaterThan(
            0,
          );
        }
      }
    }
  });
});
