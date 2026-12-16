import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M3_POLYNOMIAL_PRODUCTS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3PolynomialProducts";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "polynomial-teacher",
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
const section = "다항식의 곱셈";
const difficulty = "심화중";
const format = "객관식";
const [twoValues, twoInequalities] = M3_POLYNOMIAL_PRODUCTS_MCQ;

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

describe("J30201 advanced polynomial products", () => {
  const representativeSeeds = [1, 18, 79, 302];

  it("generates ten practice questions with both new structures and replays the print recipe", async () => {
    const catalog = await GET(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    expect(
      M3_POLYNOMIAL_PRODUCTS_MCQ.every(
        (family) => family.recipeScopedVersion && family.fulfills.length === 0,
      ),
    ).toBe(true);
    const familyIds = data.families
      .filter(
        (family) =>
          family.unitSections.includes(section) &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const existingId = "legacy:mid:3-1|다항식의 곱셈|52V";
    for (const seed of representativeSeeds) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 10,
        }),
      );
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      const types = result.questions.map((item) => item.familyId);
      expect(types).toContain(twoValues.id);
      expect(types).toContain(twoInequalities.id);
      expect(
        new Set(result.questions.map((item) => item.contentDigest)).size,
      ).toBe(10);
      if (seed === 1) {
        const printed = await resolve(
          practiceRequest(
            { recipe: result.recipe, expectedDigest: result.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: result.digest, deliveredCount: 10 },
        });
        const mixed = await POST(
          practiceRequest({ ...result.recipe, preferDistinctFamilies: true }),
        );
        expect(mixed.status).toBe(200);
        const { data: spread }: { data: ExamStudyGeneration } =
          await mixed.json();
        expect(spread.status).toBe("complete");
        const counts = [existingId, twoValues.id, twoInequalities.id]
          .map((id) => spread.questions.filter((q) => q.familyId === id).length)
          .sort((a, b) => a - b);
        expect(counts).toEqual([3, 3, 4]);
        const output = await resolve(
          practiceRequest(
            { recipe: spread.recipe, expectedDigest: spread.digest },
            true,
          ),
        );
        expect(output.status).toBe(200);
      }
    }
    const onePerFamily = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds,
        seed: 1,
        count: 10,
        maxPerFamily: 1,
      }),
    );
    expect(onePerFamily.status).toBe(200);
    const { data: partial }: { data: ExamStudyGeneration } =
      await onePerFamily.json();
    expect(partial.status).toBe("partial");
    expect(partial.questions).toHaveLength(3);
    expect(new Set(partial.questions.map((item) => item.familyId))).toEqual(
      new Set([existingId, twoValues.id, twoInequalities.id]),
    );
  }, 30_000);

  it("checks the five choices and math in student explanations across both parameter domains", () => {
    const observedInputs = new Set<number>();
    const observedBoundKinds = new Set<string>();
    const wrongChoiceChecks = new Map<string, number>();
    for (const family of M3_POLYNOMIAL_PRODUCTS_MCQ) {
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, 2);
        const { choices } = parseProblemContent(item.content);
        const marked = choices.map((choice) => Number(choice.slice(1, -1)));
        const answer =
          marked[
            CHOICE_MARKS.indexOf(item.answer as (typeof CHOICE_MARKS)[number])
          ];
        expect(marked).toHaveLength(5);
        expect(new Set(marked).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        for (const [, expression] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        }
        for (const mark of CHOICE_MARKS.filter(
          (candidate) => candidate !== item.answer,
        )) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
          wrongChoiceChecks.set(
            family.id,
            (wrongChoiceChecks.get(family.id) ?? 0) + 1,
          );
        }
        const param = (key: string) => Number(item.parameters[key]);
        if (family === twoValues) {
          const input = param("input"),
            firstValue = param("firstValue"),
            nextValue = param("nextValue");
          observedInputs.add(input);
          const models: { a: number; k: number; b: number }[] = [];
          // Fit the middle and constant terms at the two inputs for each possible leading coefficient.
          for (let k = 1; k * input ** 2 < firstValue; k++) {
            const linear = nextValue - firstValue - k * (2 * input + 1);
            const constant = firstValue - k * input ** 2 - linear * input;
            for (let a = 1; a <= constant; a++) {
              const b = constant / a;
              if (Number.isInteger(b) && b + a * k === linear)
                models.push({ a, k, b });
            }
          }
          expect(models).toHaveLength(1);
          const { a, k, b } = models[0]!;
          expect(answer).toBe(k);
          const alternative = (x: number, onlyInput: number) =>
            (x + a) * ((k - 1) * x + b + onlyInput);
          expect(alternative(input, input)).toBe(firstValue);
          expect(alternative(input + 1, input)).not.toBe(nextValue);
          expect(alternative(input + 1, input + 1)).toBe(nextValue);
          expect(alternative(input, input + 1)).not.toBe(firstValue);
          expect(item.solution).toContain(`$${input}k+b=`);
          expect(item.solution).toContain(`$${input + 1}k+b=`);
          expect(item.solution).toContain(`따라서 $k=${k}$`);
        } else {
          const a = param("a"),
            b = param("b"),
            c = param("c"),
            d = param("d"),
            e = param("e"),
            f = param("f");
          const upper = (a * b - c * d) / (c + d - a - b);
          const lower = (a * b - e * f) / (e + f - a - b);
          const range = [...Array(201).keys()].map((i) => i - 100);
          const accepted = range.filter((x) => lower < x && x < upper);
          expect(answer).toBe(accepted.length);
          expect(Math.abs(lower)).toBeLessThan(100);
          expect(Math.abs(upper)).toBeLessThan(100);
          const first = accepted[0]!,
            last = accepted.at(-1)!;
          observedBoundKinds.add(
            `${Number.isInteger(lower)}/${Number.isInteger(upper)}`,
          );
          // Immediate outside witnesses when either one of the two inequalities is dropped.
          expect((first - 1 + c) * (first - 1 + d)).toBeLessThan(
            (first - 1 + a) * (first - 1 + b),
          );
          expect((last + 1 + a) * (last + 1 + b)).toBeLessThan(
            (last + 1 + e) * (last + 1 + f),
          );
          expect(item.solution).toContain(`$2x<${upper * 2}$`);
          expect(item.solution).toContain(`$2x>${lower * 2}$`);
          expect(item.solution).toContain(`$${last}-(${first})+1=${answer}$`);
        }
      }
    }
    expect(observedInputs).toEqual(new Set([1, 2, 3, 4]));
    expect(observedBoundKinds.size).toBeGreaterThan(1);
    expect([...wrongChoiceChecks.values()]).toEqual([1024, 1024]);
  }, 30_000);
});
