import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerCommonDivisors } from "@/lib/examStudy/families/reasoning/m1LowerCommonDivisors";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "common-divisors-local-test",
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
const section = "공약수와 최대공약수";
const [changeFamily, inclusionFamily] = m1LowerCommonDivisors.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-last-shared";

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

function commonDivisors(a: number, b: number) {
  return Array.from({ length: Math.min(a, b) }, (_, i) => i + 1).filter(
    (d) => a % d === 0 && b % d === 0,
  );
}

it("checks all possible common divisors before and after the sum and difference", () => {
  const branches = new Set<boolean>();
  const prompts = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = changeFamily.generate(0, index);
    const [a, b] = [...item.content.matchAll(/\$[ab]=(\d+)\$/g)].map(([, n]) =>
      Number(n),
    );
    const [g, changed] = [...item.answer.matchAll(/\$(\d+)\$/g)].map(([, n]) =>
      Number(n),
    );
    const before = commonDivisors(a, b);
    const after = commonDivisors(a + b, a - b);
    expect(before.at(-1)).toBe(g);
    expect(after.at(-1)).toBe(changed);
    expect(
      after.every((value) => (2 * a) % value === 0 && (2 * b) % value === 0),
    ).toBe(true);
    expect(after.includes(g)).toBe(true);
    expect((a / g) % 2 === 1 && (b / g) % 2 === 1).toBe(changed === 2 * g);
    expect(item.answer.endsWith(g === changed ? "맞다." : "틀리다.")).toBe(
      true,
    );
    expect(changeFamily.verify(item).valid).toBe(true);
    expect(
      changeFamily.verify({
        ...item,
        content: item.content.replace("양의 차 $a-b$", "곱 $ab$"),
      }).valid,
    ).toBe(false);
    branches.add(changed === g);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(branches).toEqual(new Set([true, false]));
  // The initial GCD alone cannot distinguish odd reduced pairs from
  // reduced pairs of opposite parity.
  expect(commonDivisors(30, 18).at(-1)).toBe(commonDivisors(42, 12).at(-1));
  expect(commonDivisors(48, 12).at(-1)).not.toBe(commonDivisors(54, 30).at(-1));
});

it("enumerates the exact lists and checks the least missing divisor in both directions", () => {
  const modes = new Set<number>();
  const prompts = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = inclusionFamily.generate(0, index);
    const [a, b, c] = [...item.content.matchAll(/\$[abc]=(\d+)\$/g)].map(
      ([, n]) => Number(n),
    );
    const [first, second, claimed] = [
      ...item.answer.matchAll(/\$(\d+)\$/g),
    ].map(([, n]) => Number(n));
    const left = commonDivisors(a, b);
    const right = commonDivisors(a, c);
    expect(left.at(-1)).toBe(first);
    expect(right.at(-1)).toBe(second);
    expect(first).toBeLessThan(second);
    const least = left.find((d) => !right.includes(d));
    expect(claimed).toBe(least);
    if (least !== undefined) {
      expect(
        left.filter((d) => d < least).every((d) => right.includes(d)),
      ).toBe(true);
      const witnessIsPrime = commonDivisors(least, least).length === 2;
      modes.add(witnessIsPrime ? 1 : 2);
      expect(item.answer).toContain("주장은 틀리며");
    } else {
      modes.add(0);
      expect(right).toContain(first);
      expect(item.answer).toContain("주장은 맞다");
    }
    prompts.add(item.content);
    expect(inclusionFamily.verify(item).valid).toBe(true);
    expect(
      inclusionFamily.verify({
        ...item,
        content: item.content.replace(
          "가에만 적힌 가장 작은",
          "나에만 적힌 가장 작은",
        ),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(modes).toEqual(new Set([0, 1, 2]));
});

it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10103",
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
      "reasoning-m1-reach-hidden-greatest",
      "reasoning-m1-reach-common-choices",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, changeFamily.id, inclusionFamily.id]),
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
