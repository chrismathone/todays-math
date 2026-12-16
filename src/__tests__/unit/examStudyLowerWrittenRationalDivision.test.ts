import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerRationalDivision } from "@/lib/examStudy/families/reasoning/m1LowerRationalDivision";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "rational-division-local-test",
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
const section = "유리수의 나눗셈";
const [divisionFamily] = m1LowerRationalDivision.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-lower-signed-reciprocal";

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

const priorStock = "reasoning-m1-stock-division-swapped-or-doubled";

function readFractions(text: string) {
  return [...text.matchAll(/(-?)\\frac\{(\d+)\}\{(\d+)\}/g)].map(
    ([, sign, numerator, denominator]) =>
      ((sign ? -1 : 1) * Number(numerator)) / Number(denominator),
  );
}

it("independently computes signed multipliers and compares distances to one", () => {
  const prompts = new Set<string>();
  const outcomes = new Set<boolean>();
  const reversedOutputSigns = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = divisionFamily.generate(0, index);
    const [a, b, c, e] = readFractions(item.content);
    const [first, second] = readFractions(item.answer);
    expect(a).toBeLessThan(0);
    expect(c).toBeGreaterThan(0);
    expect(first * a).toBeCloseTo(b, 12);
    expect(second * c).toBeCloseTo(e, 12);
    expect(first).toBeCloseTo(b / a, 12);
    expect(second).toBeCloseTo(e / c, 12);
    const actualA = Math.abs(b - a);
    const actualB = Math.abs(e - c);
    const normalizedA = Math.abs(b / a - 1);
    const normalizedB = Math.abs(e / c - 1);
    expect(actualA).not.toBeCloseTo(actualB, 12);
    expect(normalizedA).not.toBeCloseTo(normalizedB, 12);
    const byReading = actualA < actualB ? "가" : "나";
    const byMultiplier = normalizedA < normalizedB ? "가" : "나";
    const agrees = byReading === byMultiplier;
    expect(item.answer).toContain(`절댓값이 더 작은 장치는 ${byReading}이고`);
    expect(item.answer).toContain(
      `$1$에 더 가까운 장치는 ${byMultiplier}이다.`,
    );
    expect(item.answer.endsWith(agrees ? "맞다." : "틀리다.")).toBe(true);
    if (first < 0 || second < 0) {
      const signChanged = first < 0 ? first : second;
      expect(Math.abs(signChanged - 1)).toBeGreaterThan(
        Math.abs(Math.abs(signChanged) - 1),
      );
      reversedOutputSigns.add(first < 0 ? "가" : "나");
    }
    expect(divisionFamily.verify(item).valid).toBe(true);
    expect(
      divisionFamily.verify({
        ...item,
        content: item.content.replace(
          "입력과 출력의 차의 절댓값이 더 작은",
          "입력과 출력의 차가 더 큰",
        ),
      }).valid,
    ).toBe(false);
    outcomes.add(agrees);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(outcomes).toEqual(new Set([true, false]));
  expect(reversedOutputSigns).toEqual(new Set(["가", "나"]));
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10205",
  );
  expect(unit).toMatchObject({ grade, chapter: "2. 정수와 유리수", section });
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
      "reasoning-m1-lesson-c-reciprocal",
      "reasoning-m1-quotient-loop",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, priorStock, divisionFamily.id]),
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
  for (const [seed, balanced] of [1, 3, 18, 37, 79, 102].flatMap(
    (seed) =>
      [
        [seed, false],
        [seed, true],
      ] as const,
  )) {
    const body = {
      course: grade,
      format: "서술형",
      difficulty: "심화하",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      ...(balanced && { preferDistinctFamilies: true }),
    };
    const response = await POST(request("", body));
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    expect(result.deliveredCount).toBe(10);
    if (balanced) {
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(familyIds));
    }
    const totals = familyIds
      .map(
        (id) =>
          result.questions.filter(({ familyId }) => id === familyId).length,
      )
      .sort();
    expect(
      balanced
        ? [[3, 3, 4]]
        : [
            [2, 4, 4],
            [3, 3, 4],
          ],
    ).toContainEqual(totals);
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
