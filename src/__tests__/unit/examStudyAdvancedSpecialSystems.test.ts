import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M2_ADVANCED_SPECIAL_SYSTEMS_MCQ } from "@/lib/examStudy/families/multipleChoice/m2AdvancedSpecialSystems";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-special-systems-teacher",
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
const section = "해가 특수한 연립방정식";
const difficulty = "심화상";
const format = "객관식";
const [sums, bounds] = M2_ADVANCED_SPECIAL_SYSTEMS_MCQ;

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

type Row = readonly [number, number, number];

function solutionType(first: Row, second: Row) {
  // Solve for either nonzero coefficient in one row. Substitute into the
  // other row and check the resulting free variable and its residual.
  const valid = ([x, y, right]: Row) => x !== 0 || y !== 0 || right === 0;
  if (!valid(first) || !valid(second)) return "none";
  const active = (row: Row) => row[0] !== 0 || row[1] !== 0;
  if (!active(first) || !active(second)) return "many";
  const pivot = first[0] !== 0 ? 0 : 1;
  const free = pivot === 0 ? 1 : 0;
  const q = first[pivot];
  const constant = first[2] / q;
  const slope = -first[free] / q;
  const remaining = second[free] + second[pivot] * slope;
  const target = second[2] - second[pivot] * constant;
  const check = (t: number) => {
    const solved = constant + slope * t;
    expect(
      Math.abs(first[pivot] * solved + first[free] * t - first[2]),
    ).toBeLessThan(1e-8);
    expect(
      Math.abs(second[pivot] * solved + second[free] * t - second[2]),
    ).toBeLessThan(1e-8);
  };
  if (Math.abs(remaining) > 1e-9) {
    check(target / remaining);
    return "one";
  }
  if (Math.abs(target) > 1e-9) return "none";
  check(0);
  check(1);
  return "many";
}

function checkSums(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /b-a=(\d+).*t\\le(\d+).*\(t-a\)\(x\+(\d+)y\)=(\d+)\(t-a\).*\$(\d+)x\+\(t-b\)y=(\d+)\$.*모든 \$t\$의 합이 \$(\d+)\$/.exec(
      question,
    )!;
  const [gap, limit, c, right, factor, second, observed] = match
    .slice(1)
    .map(Number);
  const classify = (a: number, b: number, t: number) =>
    solutionType(
      [t - a, (t - a) * c, (t - a) * right],
      [factor, t - b, second],
    );
  const outcomes = (a: number, b: number) => {
    const one = [];
    const many = [];
    const none = [];
    for (let t = 0; t <= limit; t++) {
      const type = classify(a, b, t);
      if (type === "one") one.push(t);
      if (type === "many") many.push(t);
      if (type === "none") none.push(t);
    }
    return { many, none, oneSum: one.reduce((sum, value) => sum + value, 0) };
  };

  // The degenerate first row and the other aligned case have a known
  // separation. Work backward from the two omitted settings' total.
  const separation = gap + factor * c;
  const omittedSum = (limit * (limit + 1)) / 2 - observed;
  const a = (omittedSum - separation) / 2;
  expect(a).toBeGreaterThanOrEqual(0);
  expect(Number.isInteger(a)).toBe(true);
  const b = a + gap;
  const data = outcomes(a, b);
  expect(data.oneSum).toBe(observed);
  expect(data.many).toEqual([a]);
  expect(data.none).toHaveLength(1);
  expect(numbers.filter((value) => data.none.includes(value))).toEqual([
    answer,
  ]);
  expect(classify(a, b, b)).toBe("one"); // second y coefficient is zero

  const delta = a > 0 ? -1 : 1;
  const withoutSum = outcomes(a + delta, b + delta);
  expect(withoutSum.many).toHaveLength(1);
  expect(withoutSum.none).toEqual([answer! + delta]);
  expect(withoutSum.oneSum).not.toBe(observed);

  const withoutGap = outcomes(a + 1, b - 1);
  expect(withoutGap.many).toHaveLength(1);
  expect(withoutGap.none).toEqual([answer! - 1]);
  expect(withoutGap.oneSum).toBe(observed);
  return { includesZero: a === 0, includesUpper: answer === limit };
}

function checkBounds(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /\$-(\d+)\\le a\\le(\d+)\$, \$0\\le b\\le(\d+)\$.*\$ax\+\(a\+2\)y=(\d+)\$, \$\(b-(\d+)\)x\+\(b-(\d+)\+4\)y=(\d+)\+a\$/.exec(
      question,
    )!;
  const [limit, printedLimit, upperB, right, shift, repeated, secondRight] =
    match.slice(1).map(Number);
  expect(printedLimit).toBe(limit);
  expect(repeated).toBe(shift);

  const kind = (a: number, b: number, intercept: number) =>
    solutionType([a, a + 2, right], [b - shift, b - shift + 4, intercept + a]);
  const counts = (
    minA: number,
    maxA: number,
    minB: number,
    maxB: number,
    intercept: number,
  ) => {
    const result = { many: 0, none: 0, one: 0 };
    for (let a = minA; a <= maxA; a++)
      for (let b = minB; b <= maxB; b++) result[kind(a, b, intercept)]++;
    return result;
  };

  const full = counts(-limit, limit, 0, upperB, secondRight);
  expect(full.many).toBe(1);
  expect(full.one).toBeGreaterThan(0);
  expect(full.one + full.none + full.many).toBe((2 * limit + 1) * (upperB + 1));
  expect(numbers.filter((n) => n === full.none)).toEqual([answer]);
  expect(
    counts(-limit - 3, limit + 3, 0, upperB, secondRight).none,
  ).toBeGreaterThan(full.none);
  expect(
    counts(-limit, limit, -6, upperB + 6, secondRight).none,
  ).toBeGreaterThan(full.none);
  const noIdenticalRow = counts(
    -limit,
    limit,
    0,
    upperB,
    2 * right - limit - 1,
  );
  expect(noIdenticalRow.many).toBe(0);
  expect(noIdenticalRow.none).toBe(full.none + 1);
  expect(kind(0, shift + 1, secondRight)).toBe("one");
  expect(kind(0, shift, secondRight)).toBe(
    secondRight === 2 * right ? "many" : "none",
  );
  expect(kind(-2, shift - 4, secondRight)).toBe(
    secondRight - 2 === 2 * right ? "many" : "none",
  );
  return upperB % 2;
}

describe("J20305 advanced special linear systems", () => {
  it("verifies all statement combinations, zero coefficients, unique choices and removed conditions", () => {
    const edges = new Set();
    for (const [family, validate, wanted, paragraphs] of [
      [sums, checkSums, 132, 3],
      [bounds, checkBounds, 72, 4],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16_384 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        const branch = validate(item);
        if (typeof branch === "number") edges.add(branch);
        else {
          if (branch.includesZero) edges.add("zero");
          if (branch.includesUpper) edges.add("upper");
        }
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.figureSpec).toBeNull();
        expect(item.solution.split("\n\n")).toHaveLength(paragraphs);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
    }
    expect(edges).toEqual(new Set(["zero", "upper", 0, 1]));
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20305",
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
    const expected = ["legacy:mid:2-1|연립일차방정식|37V", sums.id, bounds.id];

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
        if (item.familyId === sums.id) checkSums(item);
        if (item.familyId === bounds.id) checkBounds(item);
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
