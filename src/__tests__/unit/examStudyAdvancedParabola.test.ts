import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_PARABOLA_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedParabola";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-parabola-teacher",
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
const section = "이차함수 y=ax^2+bx+c의 그래프";
const difficulty = "심화상";
const format = "객관식";
const [translation, axisGap] = M3_ADVANCED_PARABOLA_MCQ;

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

const inputs = Array.from({ length: 51 }, (_, index) => index - 20);
const sum = (x: number, y: number) => x + y;

function validateTranslation(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /f\(x\)=(\d+)x\^2\+bx\+c.*g\(x\)=f\(x-(\d+)\)\+(\d+).*\$\((\d+),(-?\d+)\)\$/.exec(
      question,
    )!;
  const a = Number(match[1]);
  const shift = Number(match[2]);
  const rise = Number(match[3]);
  const crossing = Number(match[4]);
  const y = Number(match[5]);
  expect(question).toContain("$y=g(x)$의 그래프보다 위");

  // Move the origin to the printed intersection. Fit the second known
  // point of f at -shift and evaluate directly, without recovering b and c.
  const f = (x: number) => {
    const u = x - crossing;
    return a * u * (u + shift) + (rise / shift) * u + y;
  };
  const g = (x: number) => f(x - shift) + rise;
  expect(f(crossing)).toBe(y);
  expect(g(crossing)).toBe(y);
  expect(inputs.filter((x) => f(x) === g(x))).toEqual([crossing]);

  const roots = inputs.filter((x) => f(x) === 0);
  expect(roots).toHaveLength(2);
  expect(roots.filter((x) => f(x) > g(x))).toEqual([answer]);
  expect(roots.filter((x) => f(x) < g(x))).toEqual([roots[0]]);
  expect(numbers.filter((x) => f(x) === 0 && f(x) > g(x))).toEqual([answer]);
  expect(roots[0]).not.toBe(answer);

  // Without the ordinate the same unique crossing x permits a vertical
  // translation of both graphs and hence a different right intercept.
  const newRight = roots[1]! + 1;
  const lowered = (x: number) => f(x) - f(newRight);
  const loweredG = (x: number) => lowered(x - shift) + rise;
  expect(lowered(crossing)).toBe(loweredG(crossing));
  expect(lowered(crossing)).not.toBe(y);
  expect(
    inputs.filter((x) => lowered(x) === 0 && lowered(x) > loweredG(x)),
  ).toEqual([newRight]);

  // Without the comparison at the intercept, both zeros satisfy the rest.
  expect(numbers).toContain(roots[0]);
}

function validateAxisGap(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /대칭축은 \$x=(\d+)\$.*y=(-?\d+)x\+(\d+).*평균은 \$(\d+)\$이다\. \$x=(\d+)\$.*\$(\d+)\$만큼 아래/.exec(
      question,
    )!;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const intercept = Number(match[3]);
  const center = Number(match[4]);
  expect(Number(match[5])).toBe(center);
  const gap = Number(match[6]);
  const line = (x: number) => m * x + intercept;
  const atCenter = line(center) - gap;
  const construct =
    (a: number, axis: number, fxCenter: number) => (x: number) =>
      fxCenter + a * (x - center) * (x + center - 2 * axis);

  // Within the sampled integer coefficient domain identify the unique
  // function for which equal offsets about center give equal gaps to the line.
  const scales = inputs
    .filter((a) => a > 0)
    .filter((a) => {
      const f = construct(a, h, atCenter);
      return (
        f(center - 1) - line(center - 1) === f(center + 1) - line(center + 1)
      );
    });
  expect(scales).toHaveLength(1);
  const [a] = scales as [number];
  const f = construct(a, h, atCenter);
  const roots = inputs.filter((x) => f(x) === line(x));
  expect(roots).toHaveLength(2);
  expect(roots.reduce(sum) / 2).toBe(center);
  expect(f(h - 1)).toBe(f(h + 1));
  expect(line(center) - f(center)).toBe(gap);
  const separation = ([first, second]: number[]) => second! - first!;
  expect(numbers.filter((choice) => choice === separation(roots))).toEqual([
    answer,
  ]);

  // Keep both axes and the line, but restore a different central reading.
  const newRadius = separation(roots) / 2 + 1;
  const deeper = construct(a, h, line(center) - a * newRadius ** 2);
  expect(deeper(h - 1)).toBe(deeper(h + 1));
  const fartherRoots = inputs.filter((x) => deeper(x) === line(x));
  expect(fartherRoots.reduce(sum) / 2).toBe(center);
  expect(separation(fartherRoots)).toBe(answer! + 2);

  // Without the original axis, a different coefficient and axis preserve
  // the exact printed central reading and intersection average.
  const otherAxis = (h + center) / 2;
  const other = construct(2 * a, otherAxis, atCenter);
  expect(other(otherAxis - 1)).toBeCloseTo(other(otherAxis + 1));
  expect(other(center)).toBe(atCenter);
  const newHalf = Math.sqrt(gap / (2 * a));
  for (const x of [center - newHalf, center + newHalf]) {
    expect(other(x)).toBeCloseTo(line(x), 8);
  }
  expect(2 * newHalf).not.toBeCloseTo(answer!, 8);
  return [Math.sign(m), Math.sign(roots[0]!)];
}

describe("J30402 advanced quadratic graphs", () => {
  it("verifies every prompt, conditional choice, distractor and formula", () => {
    const directions = new Set<number>();
    const signs = new Set<number>();
    for (const [family, verify, wanted] of [
      [translation, validateTranslation, 135],
      [axisGap, validateAxisGap, 144],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16_384 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        const result = verify(item);
        if (result) {
          directions.add(result[0]!);
          signs.add(result[1]!);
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
      expect(seen.size).toBe(wanted);
    }
    expect(directions).toEqual(new Set([-1, 1]));
    expect(signs).toEqual(new Set([-1, 0, 1]));
  }, 20_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30402",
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
      "mcq:중3:parabola-two-intercepts-and-height",
      translation.id,
      axisGap.id,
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
        if (item.familyId === translation.id) validateTranslation(item);
        if (item.familyId === axisGap.id) validateAxisGap(item);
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
