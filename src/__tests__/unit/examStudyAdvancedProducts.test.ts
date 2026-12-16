import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_PRODUCT_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedProducts";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-products-teacher",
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
const difficulty = "심화상";
const format = "객관식";
const [compareDistances, recoverRadical] = M3_ADVANCED_PRODUCT_MCQ;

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

type Radical = readonly [integer: number, coefficient: number];

function difference([a, b]: Radical, [c, e]: Radical): Radical {
  return [a - c, b - e];
}

function radicalSign([integer, coefficient]: Radical, d: number) {
  if (coefficient === 0 || integer === 0 || integer * coefficient > 0)
    return Math.sign(integer || coefficient);
  return Math.sign(integer) * Math.sign(integer ** 2 - d * coefficient ** 2);
}

function independentDistances(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const pairs = [...question.matchAll(/\\sqrt\{(\d+)\}\+(\d+)/g)];
  expect(pairs).toHaveLength(6);
  const d = Number(pairs[0]![1]);
  expect(pairs.every(([, radicand]) => Number(radicand) === d)).toBe(true);
  const factor = (i: number) => Number(pairs[i]![2]);
  const product = (i: number): Radical => [
    factor(i) * factor(i + 1) + d,
    factor(i) + factor(i + 1),
  ];
  const p = product(0);
  const q = product(2);
  const r = product(4);
  const qMinusP = difference(q, p);
  const rMinusP = difference(r, p);
  for (const [a, b] of [qMinusP, rMinusP]) expect(a * b).toBeLessThan(0);
  const qDirection = radicalSign(qMinusP, d);
  const rDirection = radicalSign(rMinusP, d);
  expect(qDirection * rDirection).toBe(-1);

  // (n-P)^2 - (n-Q)^2 = (Q-P)(2n-P-Q). Evaluate the signs exactly.
  const limit = Number(/\$1\$ 이상 \$(\d+)\$ 이하/.exec(question)![1]);
  let both = 0;
  let qOnly = 0;
  let rOnly = 0;
  for (let n = 1; n <= limit; n++) {
    const shifted = difference([2 * n, 0], p);
    const beatsQ = qDirection * radicalSign(difference(shifted, q), d) < 0;
    const beatsR = rDirection * radicalSign(difference(shifted, r), d) < 0;
    if (beatsQ && beatsR) both++;
    if (beatsQ) qOnly++;
    if (beatsR) rOnly++;
  }
  expect(both).toBe(answer);
  expect(qOnly).toBeGreaterThan(both);
  expect(rOnly).toBeGreaterThan(both);
  expect(numbers).toContain(qOnly);
  expect(numbers).toContain(rOnly);
  return qDirection;
}

function independentRecovery(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [
    ,
    plusText,
    minusText,
    constantText,
    coefficientText,
    dText,
    relation,
    boundText,
  ] =
    /\(x\+(\d+)\)\(x-(\d+)\)=(-?\d+)\+(\d+)\\sqrt\{(\d+)\}\$이고 \$x([<>])(-?\d+)\$/.exec(
      question,
    )!;
  const [plus, minus, constant, coefficient, d, bound] = [
    plusText,
    minusText,
    constantText,
    coefficientText,
    dText,
    boundText,
  ].map(Number) as [number, number, number, number, number, number];
  const center = (plus - minus) / 2;
  const sign = relation === ">" ? 1 : -1;
  const target = constant + ((plus + minus) / 2) ** 2;
  expect(bound).toBe(-center);
  const pairs = [];
  const radicalOnly = [];
  for (let p = 1; p <= coefficient / 2; p++) {
    const q = coefficient / (2 * p);
    if (!Number.isInteger(q)) continue;
    if (p ** 2 + d * q ** 2 === target) pairs.push({ p, q });
    else radicalOnly.push(sign * (p + q) - center);
  }
  expect(pairs).toHaveLength(1);
  const { p, q } = pairs[0]!;
  const a = sign * p - center;
  const b = sign * q;
  expect(answer).toBe(a + b);
  expect((a + plus) * (a - minus) + d * b ** 2).toBe(constant);
  expect(b * (2 * a + plus - minus)).toBe(coefficient);

  const otherRoot = -sign * (p + q) - center;
  expect(otherRoot).not.toBe(answer);
  expect(numbers).toContain(otherRoot);
  expect(
    radicalOnly.some(
      (candidate) => candidate !== answer && numbers.includes(candidate),
    ),
  ).toBe(true);
  const constantOnly = [];
  for (let q = 1; d * q ** 2 < target; q++) {
    const p = Math.sqrt(target - d * q ** 2);
    if (Number.isInteger(p) && 2 * p * q !== coefficient)
      constantOnly.push(sign * (p + q) - center);
  }
  expect(
    constantOnly.some(
      (candidate) => candidate !== answer && numbers.includes(candidate),
    ),
  ).toBe(true);
  return sign;
}

describe("J30201 advanced polynomial products", () => {
  it("solves stems independently and exhibits wrong choices when conditions are removed", () => {
    for (const [family, independentlySolve, wanted] of [
      [compareDistances, independentDistances, 74],
      [recoverRadical, independentRecovery, 1440],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const signs = new Set<number>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        signs.add(independentlySolve(item));
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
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
      expect(signs).toEqual(new Set([-1, 1]));
    }
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30201",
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
      "mcq:중3:even-product-three-coefficients",
      compareDistances.id,
      recoverRadical.id,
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
        if (item.familyId === compareDistances.id) independentDistances(item);
        if (item.familyId === recoverRadical.id) independentRecovery(item);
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
