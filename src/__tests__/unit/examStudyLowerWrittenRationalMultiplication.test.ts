import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerRationalMultiplication } from "@/lib/examStudy/families/reasoning/m1LowerRationalMultiplication";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "rational-multiplication-local-test",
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
const section = "유리수의 곱셈";
const [betweenFamily, scoreFamily] = m1LowerRationalMultiplication.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-omit-sign";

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

function readFractions(text: string) {
  return [...text.matchAll(/(-?)\\frac\{(\d+)\}\{(\d+)\}/g)].map(
    ([, sign, numerator, denominator]) =>
      ((sign ? -1 : 1) * Number(numerator)) / Number(denominator),
  );
}

it("checks all four sign assignments of both factors and the strict endpoint condition", () => {
  const epsilon = 1e-10;
  const prompts = new Set<string>();
  const counts = new Set<number>();
  let strictExcludesTie = false;
  for (let index = 0; index < 32; index++) {
    const item = betweenFamily.generate(0, index);
    const [a, b] = readFractions(item.content);
    const possibilities = [-a, a].flatMap((left) =>
      [-b, b].map((right) => ({ left, right, product: left * right })),
    );
    const between = possibilities
      .filter(
        ({ left, right, product }) =>
          product > Math.min(left, right) + epsilon &&
          product < Math.max(left, right) - epsilon,
      )
      .flatMap(({ left, right }) => [left, right]);
    expect(readFractions(item.answer)).toEqual(between);
    expect(
      item.answer.startsWith("곱이 두 수 사이에 놓이는 부호 배치는 없다."),
    ).toBe(between.length === 0);
    if (a === 1 || b === 1) {
      const inclusive = possibilities.filter(
        ({ left, right, product }) =>
          product >= Math.min(left, right) - epsilon &&
          product <= Math.max(left, right) + epsilon,
      );
      expect(inclusive.length * 2).toBeGreaterThan(between.length);
      strictExcludesTie = true;
    }
    expect(betweenFamily.verify(item).valid).toBe(true);
    expect(
      betweenFamily.verify({
        ...item,
        content: item.content.replace("작은 수보다 크고", "작은 수 이상이고"),
      }).valid,
    ).toBe(false);
    prompts.add(item.content);
    counts.add(between.length / 2);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(counts).toEqual(new Set([0, 1, 2]));
  expect(strictExcludesTie).toBe(true);
});

it("independently compares both operations on positive, zero, negative, and fractional starting scores", () => {
  const prompts = new Set<string>();
  const winners = new Set<string>();
  const multiplierModes = new Set<string>();
  for (let index = 0; index < 24; index++) {
    const item = scoreFamily.generate(0, index);
    const [scale, offset] = readFractions(item.content);
    const [difference] = readFractions(item.answer);
    const larger = item.answer.match(/^[가나]/)![0];
    for (const start of [-3, 0, 2, -1 / 3, 5 / 8]) {
      const a = start * scale + offset;
      const b = (start + offset) * scale;
      expect(Math.abs(a - b)).toBeCloseTo(difference, 12);
      expect(a > b ? "가" : "나").toBe(larger);
      const oppositeA = start * scale - offset;
      const oppositeB = (start - offset) * scale;
      expect(oppositeA > oppositeB ? "가" : "나").not.toBe(larger);
    }
    expect(scoreFamily.verify(item).valid).toBe(true);
    expect(
      scoreFamily.verify({
        ...item,
        content: item.content.replace("같은 처음 점수", "서로 다른 처음 점수"),
      }).valid,
    ).toBe(false);
    prompts.add(item.content);
    winners.add(larger);
    multiplierModes.add(
      scale < 0 ? "negative" : scale < 1 ? "shrinks" : "expands",
    );
    checkRubric(item);
  }
  expect(prompts.size).toBe(24);
  expect(winners).toEqual(new Set(["가", "나"]));
  expect(multiplierModes).toEqual(new Set(["negative", "shrinks", "expands"]));
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10204",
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
      "reasoning-m1-lesson-c-product",
      "reasoning-m1-omitted-products",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, betweenFamily.id, scoreFamily.id]),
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
