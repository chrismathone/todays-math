import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_RADICAL_CALCULATION_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedRadicalCalculation";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-radical-calculation-teacher",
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
const section = "근호를 포함한 식의 계산";
const difficulty = "심화상";
const format = "객관식";
const [quotient, integerPart] = M3_ADVANCED_RADICAL_CALCULATION_MCQ;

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

function independentSignBranches(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, limitText, otherLimit, aText, bText, comparison] =
    /\$-(\d+)\\le n\\le (\d+)\$.*F\(n\)=\\dfrac\{n-\\sqrt\{(\d+)\}\}\{n-\\sqrt\{(\d+)\}\}.*\\dfrac12(\\le|<) F\(n\)\\le 2/.exec(
      question,
    )!;
  const limit = Number(limitText);
  const a = Math.sqrt(Number(aText));
  const b = Math.sqrt(Number(bText));
  const strict = comparison === "<";
  expect(Number(otherLimit)).toBe(limit);
  const selected = [];
  const withoutLower = [];
  const withoutUpper = [];
  // Evaluate the printed quotient itself, including n=0 when the lower
  // boundary is exact, rather than using cross multiplication.
  for (let n = -limit; n <= limit; n++) {
    const denominator = n - b;
    expect(Math.abs(denominator)).toBeGreaterThan(1e-8);
    const value = (n - a) / denominator;
    const low = strict ? value > 0.5 + 1e-10 : value >= 0.5 - 1e-10;
    const high = value <= 2 + 1e-10;
    if (high) withoutLower.push(n);
    if (low) withoutUpper.push(n);
    if (low && high) selected.push(n);
  }
  expect(selected).toHaveLength(answer);
  expect(selected.some((n) => n < b)).toBe(true);
  expect(selected.some((n) => n > b)).toBe(true);
  expect(withoutLower.length).toBeGreaterThan(answer);
  expect(withoutUpper.length).toBeGreaterThan(answer);
  expect(numbers).toContain(withoutLower.length);
  expect(numbers).toContain(withoutUpper.length);
  const sign = Math.abs(2 * a - b) < 1e-8 ? 0 : Math.sign(2 * a - b);
  if (sign === 0) expect(selected.includes(0)).toBe(!strict);
  return [sign, strict].join(":");
}

function dissectRadical(square: number) {
  for (let factor = Math.floor(Math.sqrt(square)); factor >= 1; factor--) {
    if (square % factor ** 2 === 0)
      return { factor, base: square / factor ** 2 };
  }
  throw Error("근호의 정수 계수를 확인할 수 없습니다.");
}

function independentIntegerPart(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, limitText, aText, bText, cText, shiftText, denominatorText] =
    /x\+y\\le (\d+).*\$x\\sqrt\{(\d+)\}-y\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}\+\\dfrac\{x\+y-(\d+)\}\{(\d+)\}/.exec(
      question,
    )!;
  const limit = Number(limitText);
  const shift = Number(shiftText);
  const denominator = Number(denominatorText);
  const [a, b, c] = [aText, bText, cText].map((n) =>
    dissectRadical(Number(n)),
  ) as [
    ReturnType<typeof dissectRadical>,
    ReturnType<typeof dissectRadical>,
    ReturnType<typeof dissectRadical>,
  ];
  expect(a.base).toBe(b.base);
  expect(b.base).toBe(c.base);
  expect(Number.isInteger(Math.sqrt(a.base))).toBe(false);

  // Enumerate sums s=x+y; cancellation then uniquely fixes x by
  // (a.factor+b.factor)x=b.factor*s-c.factor.
  const pairs = [];
  for (let s = 2; s <= limit; s++) {
    const x = (b.factor * s - c.factor) / (a.factor + b.factor);
    const y = s - x;
    if (!Number.isInteger(x) || x < 1 || y < 1) continue;
    expect(a.factor * x - b.factor * y + c.factor).toBe(0);
    pairs.push({ x, y, numerator: s - shift });
  }
  const sum = (entries: { x: number }[]) =>
    entries.reduce((value, pair) => value + pair.x, 0);
  const withoutSign = pairs.filter(
    ({ numerator }) => numerator % denominator === 0,
  );
  const withoutInteger = pairs.filter(({ numerator }) => numerator >= 0);
  const selected = withoutSign.filter(({ numerator }) => numerator >= 0);
  expect(sum(selected)).toBe(answer);
  expect(sum(withoutSign)).toBeGreaterThan(answer);
  expect(sum(withoutInteger)).toBeGreaterThan(answer);
  expect(numbers).toContain(sum(withoutSign));
  expect(numbers).toContain(sum(withoutInteger));
  // Move one unit from y to x at a valid sum. The rational part is
  // unchanged, but the irrational part no longer cancels.
  const { x, y } = selected[0]!;
  expect(y - 1).toBeGreaterThan(0);
  expect(a.factor * (x + 1) - b.factor * (y - 1) + c.factor).toBe(
    a.factor + b.factor,
  );
  return [
    denominator,
    limit === pairs[pairs.length - 1]!.x + pairs[pairs.length - 1]!.y,
  ].join(":");
}

describe("J30103 advanced radical calculation", () => {
  it("independently verifies every generated stem, distractor and condition-removal witness", () => {
    for (const [family, solve, wanted, paragraphs, branchCount] of [
      [quotient, independentSignBranches, 640, 4, 6],
      [integerPart, independentIntegerPart, 1152, 3, 4],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const branches = new Set<string>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        branches.add(solve(item));
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(paragraphs);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution).not.toMatch(/(?<!\\)\dle /);
        if (seen.size <= 12) {
          for (const [, formula] of (item.content + item.solution).matchAll(
            /\$([^$]+)\$/g,
          ))
            expect(() =>
              katex.renderToString(formula!, { strict: "error" }),
            ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
      expect(branches.size).toBe(branchCount);
    }
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin at four per family", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30103",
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
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          (!entry.difficulties.length ||
            entry.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const expected = [
      "legacy:mid:3-1|근호를 포함한 식의 계산|54V",
      quotient.id,
      integerPart.id,
    ];

    for (const seed of [1, 18, 79]) {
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
        if (item.familyId === quotient.id) independentSignBranches(item);
        if (item.familyId === integerPart.id) independentIntegerPart(item);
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
