import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_TRIG_VALUES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedTrigValues";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-trig-values-teacher",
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
const section = "삼각비의 값";
const difficulty = "심화상";
const format = "객관식";
const [sameHyp, threshold] = M3_ADVANCED_TRIG_VALUES_MCQ;

function practiceRequest(body: unknown, print = false) {
  return new Request(
    "http://localhost/api/exam/practice" + (print ? "/resolve" : ""),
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

function readItem(item: ExamStudyDraft) {
  const { question, choices } = parseProblemContent(item.content);
  const numbers = choices.map((choice) =>
    Number(/^\$(-?\d+)\$$/.exec(choice)![1]),
  );
  expect(numbers).toHaveLength(5);
  expect(new Set(numbers).size).toBe(5);
  return {
    question,
    numbers,
    answer: numbers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
  };
}

const tolerance = 1e-10;

function checkSameHyp(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, first, second] =
    /\$u\$에 접한 직각변의 길이는 \$(\d+)\$이고 \$v\$에 접한 직각변의 길이는 \$(\d+)\$/.exec(
      question,
    )!;
  const a = Number(first);
  const b = Number(second);
  expect(question).toContain("$h$보다 큰 가장 작은 자연수");

  // Work with the second leg w rather than the hypotenuse. The two right
  // triangles give b²(b²+w²-a²)=w²(b²+w²), so w⁴=b²(b²-a²).
  const w = Math.sqrt(Math.sqrt(b ** 2 * (b ** 2 - a ** 2)));
  const hyp = Math.hypot(b, w);
  const angleU = Math.acos(a / hyp);
  const angleV = Math.atan2(w, b);
  expect(Math.abs(Math.sin(angleU) - Math.tan(angleV))).toBeLessThan(tolerance);
  const rounded = Math.round(hyp);
  const whole = Math.abs(hyp - rounded) < tolerance;
  const leastGreater = whole ? rounded + 1 : Math.ceil(hyp);
  expect(numbers.filter((candidate) => candidate === leastGreater)).toEqual([
    answer,
  ]);
  expect(hyp).toBeGreaterThan(b);

  // Drop only the length a. Choosing a shorter hypotenuse still permits
  // equality, but forces a different adjacent leg and different answer.
  const alternativeHyp = b + 0.5;
  const alternativeW = Math.sqrt(alternativeHyp ** 2 - b ** 2);
  const alternativeA = Math.sqrt(
    alternativeHyp ** 2 * (1 - (alternativeW / b) ** 2),
  );
  expect(alternativeA).toBeGreaterThan(0);
  expect(Math.abs(alternativeA - a)).toBeGreaterThan(tolerance);
  expect(Math.sin(Math.acos(alternativeA / alternativeHyp))).toBeCloseTo(
    alternativeW / b,
    10,
  );
  expect(Math.ceil(alternativeHyp)).not.toBe(answer);
  // Keep both adjacent legs and drop equality.
  const originalSin = Math.sin(Math.acos(a / alternativeHyp));
  expect(Math.abs(originalSin - alternativeW / b)).toBeGreaterThan(tolerance);
  if (whole) expect(rounded).toBe(answer! - 1);
  return whole;
}

function checkThreshold(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [a, q, p, low, high] =
    /\$u\$에 접한 직각변의 길이는 \$(\d+)\$이고.*\$v\$에 접한 직각변의 길이는 \$(\d+)\$이고 맞은편 직각변의 길이는 \$(\d+)\$이다\. \$(\d+)\\le n\\le(\d+)\$/
      .exec(question)!
      .slice(1)
      .map(Number) as [number, number, number, number, number];
  expect(question).toContain("정확히 하나만");

  // Construct both acute angles geometrically. The cosine comparison uses
  // the complementary angle, so ties can be checked before any division.
  const ref = Math.atan2(p, q);
  const differences = (n: number) => [
    Math.atan2(n, a) - ref,
    Math.atan2(a, n) - ref,
  ];
  const rows = Array.from({ length: high - low + 1 }, (_, i) =>
    differences(low + i),
  );
  const passes = (diff: number[]) =>
    diff.filter((value) => value > tolerance).length;
  const selected = rows.filter((diff) => passes(diff) === 1);
  expect(numbers.filter((value) => value === selected.length)).toEqual([
    answer,
  ]);
  expect(passes(rows[0]!)).toBe(1);
  expect(passes(rows.at(-1)!)).toBe(1);
  expect(passes(differences(high + 1))).toBe(1);
  expect(passes(differences(a))).toBe(p > q ? 0 : 2);
  // Without 'only one', the overlap is incorrectly accepted.
  if (p < q)
    expect(rows.filter((diff) => passes(diff) > 0).length).toBeGreaterThan(
      selected.length,
    );

  const ties = rows.filter((diff) =>
    diff.some((value) => Math.abs(value) <= tolerance),
  );
  if (ties.length) {
    const nonStrict = rows.filter(
      (diff) => diff.filter((value) => value >= -tolerance).length === 1,
    );
    expect(nonStrict).toHaveLength(
      selected.length + (p > q ? ties.length : -ties.length),
    );
  }
  return { overlap: p < q, ties: ties.length > 0 };
}

describe("J30502 advanced trigonometric ratios", () => {
  it("independently checks 81 printed parameter combinations and condition-removal counterexamples", () => {
    const lengths = new Set<boolean>();
    const comparisons = new Set<string>();
    for (const [family, count] of [
      [sameHyp, 33],
      [threshold, 48],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16_384 && seen.size < count; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        if (family === sameHyp) lengths.add(checkSameHyp(item));
        else {
          const { overlap, ties } = checkThreshold(item);
          comparisons.add(`${overlap}:${ties}`);
        }
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.figureSpec).toBeNull();
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(count);
    }
    expect(lengths).toEqual(new Set([true, false]));
    expect(comparisons).toEqual(
      new Set(["false:false", "false:true", "true:false", "true:true"]),
    );
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30502",
      ),
    ).toMatchObject({ grade: course, section });
    const catalog = await GET(
      new Request(
        "http://localhost/api/exam/practice?course=" +
          encodeURIComponent(course),
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (entry) =>
          !isLaterStudyBook(entry.id) &&
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          (!entry.difficulties.length ||
            entry.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const expected = [
      "mcq:중3:special-angle-rational-irrational-coefficients",
      sameHyp.id,
      threshold.id,
    ];

    const priorDigests = new Map([
      [1, "86838ee0209eedf90c3da896cd43b4b068fabea0c07c109939283d9ff4959499"],
      [18, "fe0abb3332bd3093333628127a0d5470771e7f06529bd4822806e3ed5a5f94d2"],
      [79, "0e6e056ecb0c29dc0715bc09fb714e4c721d9e9275d83da12059fcf6c245f589"],
    ]);
    const priorFamilies = familyIds.filter(
      (id) => id !== sameHyp.id && id !== threshold.id,
    );
    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const priorDigest = priorDigests.get(seed);
      if (priorDigest) {
        const print = await resolve(
          practiceRequest(
            {
              recipe: {
                course,
                difficulty,
                format,
                familyIds: priorFamilies,
                seed,
                count: 10,
                maxPerFamily: 4,
                ...(seed === 18 && { preferDistinctFamilies: true }),
              },
              expectedDigest: priorDigest,
            },
            true,
          ),
        );
        expect(print.status).toBe(200);
        expect(await print.json()).toEqual({
          data: { digest: priorDigest, deliveredCount: 4 },
        });
      }
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          preferDistinctFamilies: true,
        }),
      );
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(expected));
      expect(
        expected
          .map(
            (id) =>
              result.questions.filter(({ familyId }) => id === familyId).length,
          )
          .sort((a, b) => a - b),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        expect(item.unitSections).toContain(section);
        if (item.familyId === sameHyp.id) checkSameHyp(item);
        if (item.familyId === threshold.id) checkThreshold(item);
      }
      const output = await resolve(
        practiceRequest(
          {
            recipe: result.recipe,
            expectedDigest: result.digest,
          },
          true,
        ),
      );
      expect(output.status).toBe(200);
      expect(await output.json()).toEqual({
        data: { digest: result.digest, deliveredCount: 10 },
      });
    }
  }, 30_000);
});
