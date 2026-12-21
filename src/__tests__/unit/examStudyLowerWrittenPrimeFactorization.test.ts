import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerPrimeFactorization } from "@/lib/examStudy/families/reasoning/m1LowerPrimeFactorization";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "prime-factorization-local-test",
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

const grade = "중1";
const section = "소인수분해";
const [missingFamily, productFamily] = m1LowerPrimeFactorization.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-square-completion";

function checkRubric(item: ExamStudyDraft) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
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

function readPowerProduct(expression: string) {
  return expression.split(String.raw`\times`).reduce((value, factor) => {
    const [prime, exponent = "1"] = factor.replace(/[{}]/g, "").split("^");
    return value * BigInt(prime) ** BigInt(exponent);
  }, BigInt(1));
}

function originalValue(item: ExamStudyDraft) {
  return readPowerProduct(item.content.match(/\$N=([^$]+)\$/)![1]);
}

it("enumerates every proper divisor to check the missing set, both list conditions, and its maximum", () => {
  const prompts = new Set<string>();
  const counts = new Set<number>();
  for (let index = 0; index < 24; index++) {
    const item = missingFamily.generate(0, index);
    const n = Number(originalValue(item));
    const [p, q] = [...item.content.matchAll(/\$N\\div(\d+)\$/g)].map(([, d]) =>
      Number(d),
    );
    const [count, largest] = [...item.answer.matchAll(/\$(\d+)\$/g)].map(
      ([, d]) => Number(d),
    );
    const absent: number[] = [];
    let absentFromFirstOnly = false;
    let absentFromSecondOnly = false;
    for (let d = 1; d < n; d++) {
      if (n % d !== 0) continue;
      const a = (n / p) % d !== 0;
      const b = (n / q) % d !== 0;
      if (a && b) absent.push(d);
      absentFromFirstOnly ||= a && !b;
      absentFromSecondOnly ||= b && !a;
    }
    expect(absent).toHaveLength(count);
    expect(absent.at(-1)).toBe(largest);
    expect(absentFromFirstOnly && absentFromSecondOnly).toBe(true);
    expect((n / p) % n !== 0 && (n / q) % n !== 0).toBe(true);
    prompts.add(item.content);
    counts.add(count);
    expect(missingFamily.verify(item).valid).toBe(true);
    expect(
      missingFamily.verify({
        ...item,
        content: item.content.replace("$N$ 자신을 제외하고, ", ""),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(24);
  expect(counts.size).toBeGreaterThan(2);
});

it("multiplies the actual prime powers and tests successive divisibility and equality", () => {
  const prompts = new Set<string>();
  const exponents = new Set<number>();
  const equality = new Set<boolean>();
  for (let index = 0; index < 48; index++) {
    const item = productFamily.generate(0, index);
    const n = originalValue(item);
    let product = BigInt(1);
    const primes = [BigInt(2), BigInt(3), BigInt(5), BigInt(7)];
    for (const prime of primes) {
      const stride = item.parameters.oddPowers ? prime ** BigInt(2) : prime;
      for (let power = prime; n % power === BigInt(0); power *= stride) {
        product *= power;
      }
    }
    if (item.parameters.oddPowers) {
      const [, shown, smallest] =
        /소인수분해는 \$([^$]+)\$이고, 곱해야 할 가장 작은 자연수는 \$(\d+)\$/.exec(
          item.answer,
        )!;
      expect(readPowerProduct(shown)).toBe(product);
      const isSquare = (candidate: bigint) => {
        let rest = candidate;
        for (const p of primes)
          while (rest % (p * p) === BigInt(0)) rest /= p * p;
        return rest === BigInt(1);
      };
      const multiplier = Number(smallest);
      expect(isSquare(product * BigInt(multiplier))).toBe(true);
      for (let m = 1; m < multiplier; m++)
        expect(isSquare(product * BigInt(m))).toBe(false);
      prompts.add(item.content);
      expect(productFamily.verify(item).valid).toBe(true);
      expect(
        productFamily.verify({
          ...item,
          content: item.content.replace("홀수인 약수", "짝수인 약수"),
        }).valid,
      ).toBe(false);
      checkRubric(item);
      continue;
    }
    const read = /\$P=([^$]+)\$이고 가장 큰 \$k\$는 \$(\d+)\$이다/.exec(
      item.answer,
    )!;
    const k = Number(read[2]);
    expect(readPowerProduct(read[1])).toBe(product);
    expect(product % n ** BigInt(k)).toBe(BigInt(0));
    expect(product % n ** BigInt(k + 1)).not.toBe(BigInt(0));
    const equal = product === n ** BigInt(k);
    expect(item.answer.endsWith(equal ? "같다." : "다르다.")).toBe(true);
    const otherFactor = n * product;
    expect(otherFactor % n ** BigInt(k + 1)).toBe(BigInt(0));
    equality.add(equal);
    exponents.add(k);
    prompts.add(item.content);
    expect(productFamily.verify(item).valid).toBe(true);
    expect(
      productFamily.verify({
        ...item,
        content: item.content.replace("한 종류인", "두 종류인"),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(48);
  expect(exponents).toEqual(new Set([1, 2]));
  expect(equality).toEqual(new Set([true, false]));
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10102",
  );
  expect(unit).toMatchObject({ grade, chapter: "1. 소인수분해", section });
  const url = "http://localhost/api/exam/practice";
  const catalog = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const lesson = data.families.filter(
    (row) =>
      row.unitSections.includes(section) && row.formats.includes("서술형"),
  );
  expect(lesson.map(({ id }) => id)).toEqual(
    expect.arrayContaining([
      "reasoning-m1-reach-divisor-rows",
      "reasoning-m1-reach-square-leaders",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, missingFamily.id, productFamily.id]),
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
