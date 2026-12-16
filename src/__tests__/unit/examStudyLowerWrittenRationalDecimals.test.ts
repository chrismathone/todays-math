import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2LowerRationalDecimals } from "@/lib/examStudy/families/reasoning/m2LowerRationalDecimals";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "rational-decimals-local-test",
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
        throw Error("Practice must stay local");
      },
    },
  ),
}));

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => vi.unstubAllEnvs());

const grade = "중2";
const section = "유리수와 소수";
const [exponentFamily, differenceFamily] = m2LowerRationalDecimals.map(
  createReasoningFamily,
);
const original = "reasoning-m2-lesson-lower-two-terminations";

function reducedDenominator(numerator: number, denominator: number) {
  let a = numerator;
  let b = denominator;
  while (b !== 0) [a, b] = [b, a % b];
  return denominator / a;
}

function terminates(numerator: number, denominator: number) {
  let reduced = reducedDenominator(numerator, denominator);
  while (reduced % 2 === 0) reduced /= 2;
  while (reduced % 5 === 0) reduced /= 5;
  return reduced === 1;
}

function largestPrimePower(n: number, prime: number) {
  let factor = 1;
  while (n % prime === 0) {
    n /= prime;
    factor *= prime;
  }
  return factor;
}

function checkPrint(item: ExamStudyDraft, expectedPoints: number[]) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map(({ points }) => points)).toEqual(expectedPoints);
  for (const criterion of rubric.criteria.filter(
    ({ role }) => role === "method",
  )) {
    expect(criterion.scoring.partial.map(({ points }) => points)).toEqual([1]);
  }
  expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③])/m);
  const printed = [
    item.content,
    item.solution,
    item.answer,
    ...rubric.criteria.map(({ expected }) => expected),
  ].join("\n");
  for (const [, math] of printed.matchAll(/\$([^$]+)\$/g)) {
    expect(() => katex.renderToString(math, { strict: "error" })).not.toThrow();
  }
}

it("exhausts the permitted numerators after reducing both fractions", () => {
  const choices = new Set<number>();
  const seen = new Set<string>();
  for (let variant = 0; variant < 32; variant++) {
    const item = exponentFamily.generate(0, variant);
    const [, smoothText, primeText, exponentText, otherText, multiplierText] =
      item.content.match(
        /d=(\d+)\\times(\d+)(?:\^\{(\d+)\})?\\times(\d+)\$.*\\frac\{n\}\{(\d+)d\}/,
      )!;
    const [smooth, prime, other, multiplier] = [
      smoothText,
      primeText,
      otherText,
      multiplierText,
    ].map(Number);
    const d = smooth * prime ** Number(exponentText ?? 1) * other;
    const expected = new Set<number>();
    const withoutSecondCondition = new Set<number>();
    for (let n = 1; n < d; n++) {
      if (!terminates(n, d)) continue;
      const power = largestPrimePower(n, prime);
      withoutSecondCondition.add(power);
      if (!terminates(n, d * multiplier)) expected.add(power);
    }
    const printed = item.answer
      .match(/\$([\d, ]+)\$/)![1]
      .split(/,\s*/)
      .map(Number);
    expect(printed).toEqual([...expected].sort((a, b) => a - b));
    expect(withoutSecondCondition.size).toBeGreaterThan(expected.size);
    expect(terminates(1, d)).toBe(false);
    expect(terminates(1, d * multiplier)).toBe(false);
    expect(expected.has(largestPrimePower(1, prime))).toBe(false);
    const witnesses = [
      ...item.solution.matchAll(/\$n=\d+\\times\d+=(\d+)\$/g),
    ].map(([, n]) => Number(n));
    expect(witnesses.map((n) => largestPrimePower(n, prime))).toEqual(printed);
    for (const n of witnesses) {
      expect(
        n > 0 && n < d && terminates(n, d) && !terminates(n, d * multiplier),
      ).toBe(true);
      expect(terminates(n / other, d)).toBe(false);
    }
    choices.add(printed.length);
    seen.add(item.content);
    expect(exponentFamily.verify(item).valid).toBe(true);
    expect(
      exponentFamily.verify({
        ...item,
        content: item.content.replace("수 없다", "수 있다"),
      }).valid,
    ).toBe(false);
    checkPrint(item, [2, 2, 2, 1]);
  }
  expect(seen.size).toBe(32);
  expect(choices).toEqual(new Set([1, 2]));
});

it("checks both feasibility branches and verifies the stated endpoint witnesses exactly", () => {
  const conclusions = new Set<boolean>();
  const seen = new Set<string>();
  for (let variant = 0; variant < 32; variant++) {
    const item = differenceFamily.generate(0, variant);
    const [, numeratorText, denominatorText] = item.content.match(
      /b-a=\\frac\{(\d+)\}\{(\d+)\}/,
    )!;
    const [numerator, denominator] = [numeratorText, denominatorText].map(
      Number,
    );
    const possible = terminates(numerator, denominator);
    conclusions.add(possible);
    seen.add(item.content);
    const fromThousandths = (value: string) =>
      Number(value.split(".")[1].padEnd(3, "0"));
    expect(item.answer).toBe(
      possible ? "이 기록은 성립할 수 있다." : "이 기록은 성립할 수 없다.",
    );
    if (possible) {
      const [, first, second] = item.solution.match(
        /\$a=(0\.\d+)\$, \$b=(0\.\d+)\$/,
      )!;
      const a = fromThousandths(first);
      const b = fromThousandths(second);
      expect(0 < a && a < b && b < 1000).toBe(true);
      expect((b - a) * denominator).toBe(1000 * numerator);
    } else {
      const den = reducedDenominator(numerator, denominator);
      expect([10, 100, 1000, 10000].every((base) => base % den !== 0)).toBe(
        true,
      );
      expect(item.solution).toContain("어떤 유한소수를 골라도");
      // If only one endpoint must terminate, a = 1/10 is allowed and
      // b = a + numerator/denominator gives the exact stated gap.
      const bNumerator = denominator + 10 * numerator;
      const bDenominator = 10 * denominator;
      expect(denominator < bNumerator && bNumerator < bDenominator).toBe(true);
      expect(terminates(bNumerator, bDenominator)).toBe(false);
    }
    expect(differenceFamily.verify(item).valid).toBe(true);
    expect(
      differenceFamily.verify({
        ...item,
        content: item.content.replace("모두 유한소수", "하나만 유한소수"),
      }).valid,
    ).toBe(false);
    checkPrint(item, [2, 2, 1]);
  }
  expect(seen.size).toBe(32);
  expect(conclusions).toEqual(new Set([true, false]));
});

it("serves ten distinct questions across the three strategies and resolves them for print", async () => {
  const units = buildUnitCodePrefixes(CURRICULUM_UNITS);
  expect(units.find(({ prefix }) => prefix === "J20101")).toMatchObject({
    grade,
    chapter: "1. 수와 식",
    section,
  });
  expect(units.find(({ prefix }) => prefix === "J20102")).toMatchObject({
    grade,
    section: "순환소수",
  });
  const url = "http://localhost/api/exam/practice";
  const catalog = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const familyIds = data.families
    .filter(
      (row) =>
        row.unitSections.includes(section) &&
        row.difficulties.includes("심화하") &&
        row.formats.includes("서술형"),
    )
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([original, exponentFamily.id, differenceFamily.id]),
  );
  const request = (path: string, body: unknown) =>
    new Request(url + path, {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  for (const seed of [1, 3, 18, 37, 79, 102]) {
    const body = {
      course: grade,
      format: "서술형",
      difficulty: "심화하",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      preferDistinctFamilies: true,
    };
    const response = await POST(request("", body));
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    expect(result.deliveredCount).toBe(10);
    expect(
      new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
    ).toEqual(new Set(familyIds));
    expect(
      familyIds
        .map(
          (id) =>
            result.questions.filter(({ familyId }) => id === familyId).length,
        )
        .sort(),
    ).toEqual([3, 3, 4]);
    expect(
      new Set(result.questions.map(({ contentDigest }) => contentDigest)).size,
    ).toBe(10);
    const replay = await resolvePrint(
      request("/resolve", {
        recipe: result.recipe,
        expectedDigest: result.digest,
      }),
    );
    expect(await replay.json()).toEqual({
      data: { digest: result.digest, deliveredCount: 10 },
    });
  }
}, 60_000);
