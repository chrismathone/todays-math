import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M1_LINEAR_MEANING_MCQ } from "@/lib/examStudy/families/multipleChoice/m1LinearMeaning";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "linear-expressions-teacher",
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
const section = "일차식의 뜻Ⅰ";
const difficulty = "심화상";
const format = "객관식";
const [swapTerms, matchExpressions] = M1_LINEAR_MEANING_MCQ;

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
    Number(/^\$(\d+)\$$/.exec(choice)![1]),
  );
  expect(numbers).toHaveLength(5);
  expect(new Set(numbers).size).toBe(5);
  return {
    question,
    numbers,
    answer: numbers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
  };
}

function independentSwap(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [min, max, product, input, difference] = [
    ...question.matchAll(/\$(?:x=)?(-?\d+)\$/g),
  ].map((match) => Number(match[1]));
  const range = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const gap = difference / (input - 1);
  const differenceOnly = range.filter((a) => range.includes(a + gap));
  const productOnly = range.filter((a) => range.includes(product / a));
  const matches = differenceOnly.filter((a) => a * (a + gap) === product);
  expect(matches).toEqual([answer]);
  expect(numbers.some((a) => a !== answer && differenceOnly.includes(a))).toBe(
    true,
  );
  expect(numbers.some((a) => a !== answer && productOnly.includes(a))).toBe(
    true,
  );
  expect(item.solution).toContain("$b-a=");
  expect(item.solution).toContain(
    "$(a,b)=(" + answer + ", " + (answer + gap) + ")$",
  );
  return difference;
}

function independentMatches(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const shift = Number(/대신 \$x\+(\d+)\$/.exec(question)![1]);
  const terms = question
    .split("\n\n")[1]
    .slice(1, -1)
    .split(", ")
    .map((expression) => {
      const [, multiplier, offset] = /^(-?\d+)x([+-]\d+)?$/.exec(expression)!;
      return {
        slope: Number(multiplier),
        zero: Number(offset ?? 0),
      };
    });
  const shifted = terms.map(({ slope, zero }) => ({
    slope,
    zero: zero + shift * slope,
  }));
  const pairs = terms.flatMap((second, j) =>
    shifted.filter(
      (first, i) =>
        i !== j &&
        first.zero === second.zero &&
        first.zero + first.slope === second.zero + second.slope,
    ),
  );
  const constantsOnly = terms.reduce(
    (sum, second, j) =>
      sum +
      shifted.filter((first, i) => i !== j && first.zero === second.zero)
        .length,
    0,
  );
  const coefficientsOnly = terms.reduce(
    (sum, second, j) =>
      sum +
      shifted.filter((first, i) => i !== j && first.slope === second.slope)
        .length,
    0,
  );
  expect(pairs).toHaveLength(answer);
  expect(constantsOnly).toBeGreaterThan(answer);
  expect(coefficientsOnly).toBeGreaterThan(answer);
  expect(numbers).toContain(constantsOnly);
  expect(numbers).toContain(coefficientsOnly);
  expect(item.solution).toContain("$x=0$");
  expect(item.solution).toContain("$x=1$");
  return answer;
}

describe("J10302 advanced linear expressions", () => {
  it("independently solves both structures and verifies witnesses for dropping either condition", () => {
    const directions = new Set<number>();
    const counts = new Set<number>();
    for (const [family, wanted] of [
      [swapTerms, 720],
      [matchExpressions, 256],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16384 && seen.size < wanted; seed++) {
        const base = family.generate(seed, 0);
        const { question } = parseProblemContent(base.content);
        if (seen.has(question)) continue;
        seen.add(question);
        if (family === swapTerms)
          directions.add(Math.sign(independentSwap(base)));
        else counts.add(independentMatches(base));
        expect(family.verify(base).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== base.answer)
            expect(family.verify({ ...base, answer: mark }).valid).toBe(false);
        }
        expect(base.solution.split("\n\n")).toHaveLength(2);
        expect(base.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (seen.size <= 8) {
          for (const [, formula] of (base.content + base.solution).matchAll(
            /\$([^$]+)\$/g,
          ))
            expect(() =>
              katex.renderToString(formula, { strict: "error" }),
            ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
    }
    expect(directions).toEqual(new Set([-1, 1]));
    expect(counts).toEqual(new Set([2, 3, 4]));
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10302",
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
      "mcq:중1:linear-only-combination",
      swapTerms.id,
      matchExpressions.id,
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
        if (item.familyId === swapTerms.id) independentSwap(item);
        if (item.familyId === matchExpressions.id) independentMatches(item);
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
