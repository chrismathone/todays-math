import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_SYSTEM_READINGS_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SystemReadings";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "systems-teacher",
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
const section = "연립방정식의 풀이";
const format = "객관식";
const [balance, recover] = M2_SYSTEM_READINGS_MCQ;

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

describe("J20302 middle advanced readings", () => {
  it("serves ten from four structures and resolves the balanced print recipe", async () => {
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
    for (const seed of [1, 18, 79, 302]) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 10,
          preferDistinctFamilies: true,
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      const counts = new Map<string, number>();
      for (const { familyId, questionType, unitSections } of sheet.questions) {
        counts.set(familyId, (counts.get(familyId) ?? 0) + 1);
        expect(questionType).toBe(format);
        expect(unitSections).toContain(section);
      }
      expect([...counts.keys()]).toEqual(
        expect.arrayContaining([
          balance.id,
          recover.id,
          "mcq:중2:difference-first-elimination",
          "mcq:중2:repair-proportional-system-with-fixed-total",
        ]),
      );
      expect([...counts.values()].sort()).toEqual([2, 2, 3, 3]);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      if (seed === 1) {
        const output = await resolve(
          practiceRequest(
            { recipe: sheet.recipe, expectedDigest: sheet.digest },
            true,
          ),
        );
        expect(output.status).toBe(200);
        expect(await output.json()).toEqual({
          data: { digest: sheet.digest, deliveredCount: 10 },
        });
      }
    }
  }, 30_000);

  it("independently solves the samples, rejects the four wrong choices, and tests removed conditions", () => {
    const carryOrders = new Set<string>();
    for (const family of M2_SYSTEM_READINGS_MCQ) {
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const answers = choices.map((choice) => Number(choice.slice(1, -1)));
        const marked = CHOICE_MARKS.findIndex(
          (choice) => choice === item.answer,
        );
        const answer = answers[marked]!;
        expect(answers).toHaveLength(5);
        expect(new Set(answers).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS.filter(
          (choice) => choice !== item.answer,
        ))
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        for (const [
          ,
          expression,
        ] of `${item.content}\n${item.solution}`.matchAll(/\$([^$\n]+)\$/g))
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        const param = (key: string) => Number(item.parameters[key]);
        if (family === balance) {
          const a = param("a"),
            b = param("b"),
            c = param("c"),
            d = param("d");
          const total = param("total"),
            first = param("first"),
            second = param("second");
          const left = first - b * total,
            right = second - d * total;
          // Invert the allowed error interval for each reading.
          const candidates = (
            tolerance: number,
            useFirst = true,
            useSecond = true,
          ) => {
            const low = Math.max(
              1,
              useFirst ? Math.ceil((left - tolerance) / (a - b)) : 1,
              useSecond ? Math.ceil((right - tolerance) / (c - d)) : 1,
            );
            const high = Math.min(
              total - 1,
              useFirst ? Math.floor((left + tolerance) / (a - b)) : total - 1,
              useSecond ? Math.floor((right + tolerance) / (c - d)) : total - 1,
            );
            return Math.max(0, high - low + 1);
          };
          expect(candidates(answer)).toBe(1);
          expect(candidates(answer - 1)).toBe(0);
          expect(candidates(0, false, true)).toBeGreaterThan(0);
          expect(candidates(0, true, false)).toBeGreaterThan(0);
          // Without the total, the unrounded pair of recorded values is feasible.
          const determinant = a * d - b * c;
          const x = (first * d - b * second) / determinant,
            y = (a * second - first * c) / determinant;
          expect(
            Number.isInteger(x) && x > 0 && Number.isInteger(y) && y > 0,
          ).toBe(true);
          expect(x + y).not.toBe(total);
          expect(item.solution).toContain(`$y=${total}-x$`);
          expect(item.solution).toContain(`최솟값은 $${answer}$`);
        } else {
          const divisor = param("divisor"),
            r = param("r"),
            s = param("s");
          const first = param("first"),
            second = param("second");
          const firstCarry = Math.floor((r + 2 * s) / divisor),
            secondCarry = Math.floor((2 * r + s) / divisor);
          carryOrders.add(`${firstCarry}/${secondCarry}`);
          const u = first - firstCarry,
            v = second - secondCarry;
          const qA = (2 * v - u) / 3,
            qB = (2 * u - v) / 3;
          const a = qA * divisor + r,
            b = qB * divisor + s;
          expect(answer).toBe(a);
          const firstQuotient = (a: number, b: number) =>
            Math.floor((a + 2 * b) / divisor);
          const secondQuotient = (a: number, b: number) =>
            Math.floor((2 * a + b) / divisor);
          expect(firstQuotient(a, b)).toBe(first);
          expect(secondQuotient(a, b)).toBe(second);
          // Changing the quotients by (2,−1) or (−1,2) preserves exactly one observation.
          expect(firstQuotient(a + 2 * divisor, b - divisor)).toBe(first);
          expect(secondQuotient(a + 2 * divisor, b - divisor)).not.toBe(second);
          expect(secondQuotient(a - divisor, b + 2 * divisor)).toBe(second);
          expect(firstQuotient(a - divisor, b + 2 * divisor)).not.toBe(first);
          expect(item.solution).toContain(`$x+2y=${first}-${firstCarry}=${u}$`);
          expect(item.solution).toContain(
            `$2x+y=${second}-${secondCarry}=${v}$`,
          );
        }
      }
    }
    expect(carryOrders).toEqual(new Set(["1/2", "2/1"]));
  }, 30_000);
});
