import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_PRIME_FACTORIZATION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PrimeFactorizationStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "prime-factorization-teacher",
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

const course = "중1";
const section = "소인수분해";
const format = "객관식";
const [pairProducts, divisionStops] = M1_PRIME_FACTORIZATION_STRATEGIES_MCQ;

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

describe("J10102 advanced prime factorization", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== pairProducts.id && family.id !== divisionStops.id,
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
          (id) => id !== pairProducts.id && id !== divisionStops.id,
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
        pairProducts.id,
        divisionStops.id,
        "legacy:mid:1-1|소인수분해|42U",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (
          item.familyId === pairProducts.id ||
          item.familyId === divisionStops.id
        ) {
          expect(item.figureSpec).toBeNull();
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
  }, 30_000);

  it("reconstructs the hidden values independently and checks necessary conditions", () => {
    const signatures = new Set<string>();
    for (const family of [pairProducts, divisionStops]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const answer = Number(/^\$(\d+)\$$/.exec(choices[index])?.[1]);
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          expect(() =>
            katex.renderToString(value, {
              strict: "error",
              displayMode: type === "display",
            }),
          ).not.toThrow();
        }

        if (family === pairProducts) {
          const [xz, first, second] = ["xz", "first", "second"].map((key) => {
            const exponents = item.parameters[key] as readonly number[];
            return 2 ** exponents[0] * 3 ** exponents[1] * 5 ** exponents[2];
          });
          // Identify the larger power of 2 using divisibility of the evaluated products.
          const powerOfTwo = (value: number) => {
            let exponent = 0;
            while (value % 2 === 0) {
              exponent++;
              value /= 2;
            }
            return exponent;
          };
          const firstIsXy = powerOfTwo(first) > powerOfTwo(second);
          const xy = firstIsXy ? first : second;
          const yz = firstIsXy ? second : first;
          signatures.add("pair order " + firstIsXy);
          const x = Math.sqrt(xz * (xy / yz));
          expect(x).toBeCloseTo(answer);
          const y = xy / answer;
          const z = xz / answer;
          expect(Number.isInteger(y) && Number.isInteger(z)).toBe(true);
          expect(y * z).toBe(yz);
          expect(z % 2).toBe(1);

          // Exchanging x and z preserves the labeled product and the two unordered values.
          expect(z * x).toBe(xz);
          expect([z * y, y * x].sort()).toEqual([first, second].sort());
          expect(z).not.toBe(answer);
          expect(x % 2).toBe(0);

          // Without the xz label, exchanging x and y also fits the records and keeps z odd.
          expect([y * x, x * z, y * z].sort()).toEqual(
            [xz, first, second].sort(),
          );
          expect(y).not.toBe(answer);
        } else {
          const n = (key: string) => Number(item.parameters[key]);
          const k = n("k");
          const l = n("l");
          const pLeft = n("pLeft");
          const qLeft = n("qLeft");
          signatures.add("division ends " + pLeft + qLeft);
          const observations = (a: number, b: number) => {
            const stopsA = Math.min(Math.floor(a / 2), b);
            const stopsB = Math.min(a, Math.floor(b / 2));
            return {
              k: stopsA,
              l: stopsB,
              pLeft: Number(a > 2 * stopsA),
              qLeft: Number(b > 2 * stopsB),
              product: a * b,
            };
          };
          const candidates = [];
          for (let a = 1; a <= 16; a++) {
            for (let b = 1; b <= 16; b++) {
              const seen = observations(a, b);
              if (
                seen.k === k &&
                seen.l === l &&
                seen.pLeft === pLeft &&
                seen.qLeft === qLeft
              ) {
                candidates.push([a, b]);
                expect(seen.product).toBe(answer);
              }
            }
          }
          expect(candidates).toHaveLength(1);
          const [[a, b]] = candidates;
          expect(observations(2 * k + 1 - pLeft, b)).toMatchObject({
            k,
            l,
            pLeft: 1 - pLeft,
            qLeft,
          });
          expect(observations(a, 2 * l + 1 - qLeft)).toMatchObject({
            k,
            l,
            pLeft,
            qLeft: 1 - qLeft,
          });
          expect(observations(a + 2, b)).toMatchObject({
            k: k + 1,
            l,
            pLeft,
            qLeft,
          });
          expect(observations(a, b + 2)).toMatchObject({
            k,
            l: l + 1,
            pLeft,
            qLeft,
          });
          expect(a * (2 * l + 1 - qLeft)).not.toBe(answer);
          expect((2 * k + 1 - pLeft) * b).not.toBe(answer);
        }
      }
    }
    expect(signatures.size).toBe(6);
  });
});
