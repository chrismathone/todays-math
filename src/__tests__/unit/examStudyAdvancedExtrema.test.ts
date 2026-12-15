import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_EXTREMA_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedExtrema";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-extrema-teacher",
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
const section = "이차함수의 최댓값과 최솟값";
const difficulty = "심화상";
const format = "객관식";
const [productWindows, commonHeights] = M3_ADVANCED_EXTREMA_MCQ;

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

function independentProductWindows(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [h, leftRoot, rightRoot, k] = [
    ...question.matchAll(/\(x-(\d+)\)|\\ge (\d+)/g),
  ].map(([, root, level]) => Number(root ?? level)) as [
    number,
    number,
    number,
    number,
  ];
  const evaluate = (x: number) => (x - leftRoot) * (x - rightRoot);

  // Get the roots of each equality from their sum and product. Check the
  // actual inequality between consecutive roots before comparing distances.
  const rootsAt = (level: number) => {
    const sum = leftRoot + rightRoot;
    const difference = Math.sqrt(sum ** 2 - 4 * (leftRoot * rightRoot - level));
    return [(sum - difference) / 2, (sum + difference) / 2] as const;
  };
  const [left, right] = rootsAt(k);
  const [low, high] = rootsAt(-k);
  const roots = [left, low, high, right];
  expect(roots.every(Number.isInteger)).toBe(true);
  const samples = [
    left - 1,
    (left + low) / 2,
    (low + high) / 2,
    (high + right) / 2,
    right + 1,
  ];
  expect(samples.map((x) => Math.abs(evaluate(x)) >= k)).toEqual([
    true,
    false,
    true,
    false,
    true,
  ]);
  expect(roots.map((x) => evaluate(x))).toEqual([k, -k, -k, k]);
  expect(Math.abs(evaluate(h))).toBeLessThan(k);
  expect(numbers).toContain(h);

  const nearest = (values: number[]) => {
    const distances = values.map((x) => Math.abs(x - h));
    return values.filter(
      (_, index) => distances[index] === Math.min(...distances),
    );
  };
  const sum = (values: number[]) => values.reduce((total, x) => total + x, 0);
  const minimizers = nearest(roots);
  expect(answer).toBe(sum(minimizers));
  const positiveOnly = sum(nearest([left, right]));
  const negativeOnly = sum(nearest([low, high]));
  expect(positiveOnly).not.toBe(negativeOnly);
  expect(numbers).toContain(positiveOnly);
  expect(numbers).toContain(negativeOnly);
  return minimizers.length === 2 ? 0 : Math.sign(evaluate(minimizers[0]!));
}

function independentCommonHeights(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [coefficient, constant, upper, minV, product, linear] = [
    ...question.matchAll(/(?:x\^2-|x\+|v\\le |v\\ge |uv\\le |v-2u\\le )(\d+)/g),
  ].map(([, number]) => Number(number)) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const f = (x: number) => x ** 2 - coefficient * x + constant;
  const h = coefficient / 2;
  expect(upper).toBe(2 * h);
  const allowed = (u: number, v: number) =>
    0 <= u &&
    u <= v &&
    v <= upper &&
    v >= minV &&
    u * v <= product &&
    v - 2 * u <= linear &&
    f(u) === f(v);

  // Equal heights require v=u or v=c-u, with c the linear coefficient's
  // absolute value. Inspect each inequality's breakpoints and midpoints.
  const diagonalCap = Math.sqrt(product);
  const change = Math.sqrt(coefficient ** 2 - 4 * product);
  const diagonal = {
    at: (u: number) => u,
    cuts: [0, minV, -linear, diagonalCap, h, upper],
  };
  const reflected = {
    at: (u: number) => coefficient - u,
    cuts: [
      0,
      h,
      coefficient - upper,
      coefficient - minV,
      (coefficient - linear) / 3,
      (coefficient - change) / 2,
      (coefficient + change) / 2,
    ],
  };
  const bounds = ({ at, cuts }: typeof diagonal) => {
    const points = [...new Set(cuts)].sort((a, b) => a - b);
    const values = points.filter((u) => allowed(u, at(u))).map(f);
    for (let i = 1; i < points.length; i++) {
      const low = points[i - 1]!;
      const high = points[i]!;
      if (allowed((low + high) / 2, at((low + high) / 2))) {
        expect(allowed(low, at(low))).toBe(true);
        expect(allowed(high, at(high))).toBe(true);
      }
    }
    expect(values.length).toBeGreaterThan(1);
    return { min: Math.min(...values), max: Math.max(...values) };
  };
  const equal = bounds(diagonal);
  const distinct = bounds(reflected);
  const min = Math.min(equal.min, distinct.min);
  const max = Math.max(equal.max, distinct.max);
  expect(answer).toBe(max - min);
  expect(equal.min).toBeLessThan(distinct.min);

  // (h,h) and (upper,upper) supply the full range once the product cap
  // is removed. The linear cap alone excludes the reflected (0,upper).
  for (const x of [h, upper]) {
    expect(x >= minV && -x <= linear && x * x > product).toBe(true);
  }
  const noProduct = f(upper) - f(h);
  expect(upper >= minV && upper > linear && f(0) === f(upper)).toBe(true);
  const noLinear = f(upper) - min;
  expect(noProduct).toBeGreaterThan(noLinear);
  expect(noLinear).toBeGreaterThan(answer);
  expect(numbers).toContain(noProduct);
  expect(numbers).toContain(noLinear);
  expect(allowed(0, upper)).toBe(false);
  return Math.sign(equal.max - distinct.max);
}

describe("J30403 advanced quadratic extrema", () => {
  it("independently verifies every generated statement and the condition-removal witnesses", () => {
    for (const [family, independentlySolve, wanted, paragraphCount] of [
      [productWindows, independentProductWindows, 432, 3],
      [commonHeights, independentCommonHeights, 102, 4],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const branches = new Set<number>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        branches.add(independentlySolve(item));
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(paragraphCount);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (seen.size <= 8) {
          for (const [, formula] of (item.content + item.solution).matchAll(
            /\$([^$]+)\$/g,
          ))
            expect(() =>
              katex.renderToString(formula!, { strict: "error" }),
            ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
      expect(branches).toEqual(new Set([-1, 0, 1]));
    }
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30403",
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
      "mcq:중3:quadratic-spread-two-windows",
      productWindows.id,
      commonHeights.id,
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
          maxPerFamily: 10,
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
        if (item.familyId === productWindows.id)
          independentProductWindows(item);
        if (item.familyId === commonHeights.id) independentCommonHeights(item);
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
