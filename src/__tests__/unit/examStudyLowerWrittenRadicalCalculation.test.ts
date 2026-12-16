import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3LowerRadicalCalculation } from "@/lib/examStudy/families/reasoning/m3LowerRadicalCalculation";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "radical-calculation-local-test",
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

const grade = "중3";
const section = "근호를 포함한 식의 계산";
const [signFamily, multiplierFamily] = m3LowerRadicalCalculation.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-lower-cancel-radicals";

function checkRubric(item: ExamStudyDraft) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 1]);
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

it("verifies the two factors, expanded product and exact sign in all four sign combinations", () => {
  const signs = new Set<string>();
  const prompts = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = signFamily.generate(0, index);
    const [, first, b, second, d] =
      /\$u=\\sqrt\{(\d+)\}-(\d+)\$, \$v=\\sqrt\{(\d+)\}-(\d+)\$/
        .exec(item.content)!
        .map(Number);
    const [, rational, radical, core] = /\$uv=(\d+)-(\d+)\\sqrt\{(\d+)\}\$/
      .exec(item.answer)!
      .map(Number);
    prompts.add(item.content);
    const left = first - b * b;
    const right = second - d * d;
    expect(left * right).not.toBe(0);
    signs.add(`${Math.sign(left)},${Math.sign(right)}`);
    expect(Math.sign(rational ** 2 - radical ** 2 * core)).toBe(
      Math.sign(left * right),
    );
    const product = (Math.sqrt(first) - b) * (Math.sqrt(second) - d);
    expect(rational - radical * Math.sqrt(core)).toBeCloseTo(product, 10);
    const [, absolute] = /\$\\sqrt\{\(uv\)\^2\}=([^$]+)\$/.exec(item.answer)!;
    expect(absolute).toBe(
      left * right > 0
        ? String.raw`${rational}-${radical}\sqrt{${core}}`
        : String.raw`${radical}\sqrt{${core}}-${rational}`,
    );
    expect(item.answer.endsWith(left * right > 0 ? "같다." : "다르다.")).toBe(
      true,
    );
    expect(
      (first - (Math.floor(Math.sqrt(first)) * 2 + 1 - b) ** 2) *
        right *
        left *
        right,
    ).toBeLessThan(0);
    expect(signFamily.verify(item).valid).toBe(true);
    expect(
      signFamily.verify({
        ...item,
        content: item.content.replace("어림하지 않는다", "어림한다"),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(signs).toEqual(new Set(["1,1", "1,-1", "-1,1", "-1,-1"]));
});

function oddPrimePowers(n: number) {
  const odd = new Set<number>();
  for (let divisor = 2; divisor <= n; divisor++) {
    while (n % divisor === 0) {
      if (odd.has(divisor)) odd.delete(divisor);
      else odd.add(divisor);
      n /= divisor;
    }
  }
  return odd;
}

it("checks simultaneous squares and the minimum factor by independent prime exponent parity", () => {
  const cases = new Set<boolean>();
  const prompts = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = multiplierFamily.generate(0, index);
    prompts.add(item.content);
    const [first, second] = [
      ...item.content.matchAll(/\\frac\{1\}\{\\sqrt\{(\d+)\}\}/g),
    ].map(([, value]) => Number(value));
    const left = oddPrimePowers(first);
    const right = oddPrimePowers(second);
    // Any n making each product a square must have both parity sets.
    const possible =
      left.size === right.size && [...left].every((prime) => right.has(prime));
    cases.add(possible);
    if (possible) {
      const [, printed, denom1, denom2] =
        /\$n=(\d+)\$이다\..*\\frac\{\\sqrt\{\d+\}\}\{(\d+)\}.*\\frac\{\\sqrt\{\d+\}\}\{(\d+)\}/
          .exec(item.answer)!
          .map(Number);
      expect(printed).toBe(
        [...left].reduce((product, prime) => product * prime, 1),
      );
      expect(denom1 ** 2).toBe(first * printed);
      expect(denom2 ** 2).toBe(second * printed);
      for (let smaller = 1; smaller < printed; smaller++) {
        expect(
          oddPrimePowers(first * smaller).size > 0 ||
            oddPrimePowers(second * smaller).size > 0,
        ).toBe(true);
      }
    } else {
      expect(item.answer).toContain("자연수는 없다.");
      const independentLeft = [...left].reduce(
        (product, prime) => product * prime,
        1,
      );
      const independentRight = [...right].reduce(
        (product, prime) => product * prime,
        1,
      );
      expect(oddPrimePowers(first * independentLeft).size).toBe(0);
      expect(oddPrimePowers(second * independentRight).size).toBe(0);
      expect(oddPrimePowers(second * independentLeft).size).toBeGreaterThan(0);
    }
    expect(multiplierFamily.verify(item).valid).toBe(true);
    expect(
      multiplierFamily.verify({
        ...item,
        content: item.content.replace("같은 자연수", "서로 다른 자연수"),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(cases).toEqual(new Set([false, true]));
});

it("serves ten distinct written questions across three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J30103",
  );
  expect(unit).toMatchObject({ grade, chapter: "1. 실수와 그 계산", section });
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
    new Set([existing, signFamily.id, multiplierFamily.id]),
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
