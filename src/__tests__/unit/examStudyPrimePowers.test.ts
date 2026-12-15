import katex from "katex";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M1_PRIME_POWER_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PrimePowers";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "prime-powers-teacher",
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
const section = "소수와 거듭제곱";
const format = "객관식";
const [differentPowers, squareAndCube] = M1_PRIME_POWER_MCQ;
const seeds = [1, 18, 79];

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
  const values = choices.map((choice) =>
    Number(/^\$([0-9]+)\$$/.exec(choice)![1]),
  );
  expect(values).toHaveLength(5);
  expect(new Set(values).size).toBe(5);
  return {
    question,
    values,
    selected: values[CHOICE_MARKS.findIndex((mark) => mark === item.answer)]!,
  };
}

function primeByDivisorCount(n: number) {
  const divisors = Array.from({ length: n }, (_, index) => index + 1).filter(
    (divisor) => n % divisor === 0,
  );
  return divisors.length === 2;
}

function independentMidCheck(item: ExamStudyDraft) {
  const { question, values, selected } = readItem(item);
  const [, a, bRoot] = /^\$A=(\d+)\$, \$B=(\d+)\^2\$/.exec(question)!;
  const left = Number(a);
  const right = Number(bRoot) ** 2;
  function conditions(p: number) {
    return [
      primeByDivisorCount(p),
      left % p === 0,
      left % (p * p) !== 0,
      right % (p * p) === 0,
    ];
  }
  const agree: number[] = [];
  for (let p = 2; p <= Number(bRoot); p++)
    if (left % p === 0 && conditions(p).every(Boolean)) agree.push(p);
  expect(agree).toEqual([selected]);
  const failedByDistractors = values
    .filter((p) => p !== selected)
    .map((p) => {
      const failed = conditions(p).flatMap((pass, index) =>
        pass ? [] : [index],
      );
      expect(failed).toHaveLength(1);
      return failed[0];
    });
  // Each distractor becomes feasible when exactly its failed condition is removed.
  expect(new Set(failedByDistractors)).toEqual(new Set([0, 1, 2, 3]));
  return selected;
}

function independentHighCheck(item: ExamStudyDraft) {
  const { question, values, selected } = readItem(item);
  const [, a, b] = /N=2\^\{(\d+)\}\\times3\^\{(\d+)\}/.exec(question)!;
  const total = 2 ** Number(a) * 3 ** Number(b);
  const square = (value: number) => Math.round(Math.sqrt(value)) ** 2 === value;
  const cube = (value: number) => Math.round(Math.cbrt(value)) ** 3 === value;
  const allowed: number[] = [];
  let squareOnly = 0;
  let cubeOnly = 0;
  // Enumerate actual divisors of the printed number and check both factors
  // as integer powers. The engine verifier instead scans integer cubes.
  for (let twos = 1; twos <= 2 ** Number(a); twos *= 2) {
    for (let threes = 1; threes <= 3 ** Number(b); threes *= 3) {
      const divisor = twos * threes;
      const first = square(divisor);
      const second = cube(total / divisor);
      if (first) squareOnly++;
      if (second) cubeOnly++;
      if (first && second) allowed.push(divisor);
    }
  }
  expect(allowed).toHaveLength(selected);
  expect(new Set(allowed).size).toBe(selected);
  expect(squareOnly).toBeGreaterThan(selected);
  expect(cubeOnly).toBeGreaterThan(selected);
  const unitSquare = allowed.includes(1);
  expect(allowed.includes(total)).toBe(!unitSquare);
  expect(new Set(values)).toEqual(
    new Set([selected, selected - 1, selected + 1, squareOnly, cubeOnly]),
  );
  return unitSquare;
}

describe("J10101 prime and power strategies", () => {
  it("solves the printed data, checks essential conditions and rejects all four distractors", () => {
    const unitEndpoints = new Set<boolean>();
    const topics = new Set<number>();
    for (const [family, domainSize] of [
      [differentPowers, 120],
      [squareAndCube, 44],
    ] as const) {
      const seen = new Set<string>();
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toHaveLength(0);
      for (let seed = 0; seed < 1024 && seen.size < domainSize; seed++) {
        const item = family.generate(seed, 2);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        if (family === differentPowers) topics.add(independentMidCheck(item));
        else unitEndpoints.add(independentHighCheck(item));
        expect(family.verify(item).valid).toBe(true);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        if (seen.size <= 8) {
          for (const [, expression] of (item.content + item.solution).matchAll(
            /\$([^$]+)\$/g,
          ))
            expect(() =>
              katex.renderToString(expression, { strict: "error" }),
            ).not.toThrow();
        }
      }
      expect(seen.size).toBe(domainSize);
    }
    expect(topics).toEqual(new Set([2, 3, 5, 7, 11]));
    expect(unitEndpoints).toEqual(new Set([true, false]));
  }, 30_000);

  it("serves ten balanced questions per tier and replays the print recipe through the real routes", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10101",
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
    for (const [difficulty, family, oldId] of [
      ["심화중", differentPowers, "legacy:mid:1-1|소인수분해|41U"],
      ["심화상", squareAndCube, "mcq:중1:power-of-two-window"],
    ] as const) {
      const familyIds = data.families
        .filter(
          (entry) =>
            entry.unitSections.includes(section) &&
            entry.formats.includes(format) &&
            (!entry.difficulties.length ||
              entry.difficulties.includes(difficulty)),
        )
        .map(({ id }) => id);
      for (const seed of seeds) {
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
        expect(result.recipe.preferDistinctFamilies).toBe(true);
        expect(result.questions).toHaveLength(10);
        expect(
          new Set(result.questions.map(({ contentDigest }) => contentDigest))
            .size,
        ).toBe(10);
        expect(
          new Set(result.questions.slice(0, 2).map(({ familyId }) => familyId)),
        ).toEqual(new Set([oldId, family.id]));
        expect(
          result.questions.filter(({ familyId }) => familyId === family.id),
        ).toHaveLength(5);
        expect(
          result.questions.filter(({ familyId }) => familyId === oldId),
        ).toHaveLength(5);
        for (const item of result.questions) {
          expect(item).toMatchObject({
            course,
            difficulty,
            questionType: format,
          });
          expect(item.unitSections).toContain(section);
          expect(parseProblemContent(item.content).choices).toHaveLength(5);
          if (item.familyId === differentPowers.id) independentMidCheck(item);
          if (item.familyId === squareAndCube.id) independentHighCheck(item);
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
    }
  }, 30_000);

  it("keeps the new types out of grade-wide replay requests without a family selection", async () => {
    const response = await POST(
      practiceRequest({
        course,
        difficulty: "심화중",
        format,
        seed: 18,
        count: 10,
        maxPerFamily: 10,
      }),
    );
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.questions).toHaveLength(10);
    expect(result.recipe).not.toHaveProperty("familyIds");
    expect(
      result.questions.every(
        (item) => !M1_PRIME_POWER_MCQ.some(({ id }) => item.familyId === id),
      ),
    ).toBe(true);
  });
});
