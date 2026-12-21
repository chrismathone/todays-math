import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerRationalAddSub } from "@/lib/examStudy/families/reasoning/m1LowerRationalAddSub";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "rational-add-sub-local-test",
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
const section = "유리수의 덧셈과 뺄셈";
const [riseFamily, controlFamily] = m1LowerRationalAddSub.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-change-sign";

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
    ([, sign, numerator, denominator]) => ({
      ticks: (sign ? -1 : 1) * Number(numerator),
      denominator: Number(denominator),
    }),
  );
}

it("independently finds all chronological rises from the signed readings and checks the extreme-pair claim", () => {
  const prompts = new Set<string>();
  const kinds = new Set<string>();
  const days = ["월", "화", "수", "목", "금"];
  for (let index = 0; index < 24; index++) {
    const item = riseFamily.generate(0, index);
    const readings = readFractions(item.content);
    expect(readings).toHaveLength(5);
    const base = readings[0].denominator;
    expect(readings.every((reading) => reading.denominator === base)).toBe(
      true,
    );
    const scores = readings.map(({ ticks }) => ticks);
    const chronological = scores.slice(1).map((score, i) => ({
      end: i + 1,
      increase: score - Math.min(...scores.slice(0, i + 1)),
    }));
    const maximum = Math.max(...chronological.map(({ increase }) => increase));
    const best = chronological
      .filter(({ increase }) => increase === maximum)
      .flatMap(({ end }) =>
        scores
          .slice(0, end)
          .flatMap((earlier, start) =>
            scores[end] - earlier === maximum ? [[days[start], days[end]]] : [],
          ),
      );
    expect(readFractions(item.answer)).toEqual([
      { ticks: maximum, denominator: base },
    ]);
    const reported = [
      ...item.answer.matchAll(/([월화수목금])요일부터 ([월화수목금])요일까지/g),
    ].map(([, start, end]) => [start, end]);
    expect(reported).toEqual(best);
    const unrestricted = Math.max(...scores) - Math.min(...scores);
    expect(
      item.answer.endsWith(maximum === unrestricted ? "맞다." : "틀리다."),
    ).toBe(true);
    expect(maximum).toBeLessThanOrEqual(unrestricted);
    if (maximum !== unrestricted) {
      expect(scores.indexOf(Math.max(...scores))).toBeLessThan(
        scores.indexOf(Math.min(...scores)),
      );
    }
    kinds.add(
      `${maximum === unrestricted}:${best.map((pair) => pair.join("")).join(",")}`,
    );
    prompts.add(item.content);
    expect(riseFamily.verify(item).valid).toBe(true);
    expect(
      riseFamily.verify({
        ...item,
        content: item.content.replace(
          "나중 날의 점수에서",
          "먼저 기록한 날의 점수에서",
        ),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(24);
  expect(kinds.size).toBe(4);
});

it("finds stopping moves and both ordered states of a cycle from quotient and remainder", () => {
  const prompts = new Set<string>();
  const kinds = new Set<string>();
  for (let index = 0; index < 40; index++) {
    const item = controlFamily.generate(0, index);
    if (item.parameters.tolerance) {
      const [step, threshold, start] = readFractions(item.content);
      expect(threshold.denominator).toBe(step.denominator);
      expect(start.denominator).toBe(step.denominator);
      let reading = start.ticks;
      let turns = 0;
      while (Math.abs(reading) > threshold.ticks && turns < 100) {
        reading -= Math.sign(reading) * step.ticks;
        turns++;
      }
      expect(Math.abs(reading)).toBeLessThanOrEqual(threshold.ticks);
      expect(item.answer).toContain(`조정 $${turns}$번`);
      expect(readFractions(item.answer)).toEqual([
        { ticks: reading, denominator: start.denominator },
      ]);
      expect(controlFamily.verify(item).valid).toBe(true);
      expect(
        controlFamily.verify({
          ...item,
          content: item.content.replace("이하이면", "미만이면"),
        }).valid,
      ).toBe(false);
      prompts.add(item.content);
      checkRubric(item);
      continue;
    }
    const [{ ticks: step, denominator }, { ticks: start, denominator: base }] =
      readFractions(item.content);
    expect(denominator).toBe(base);
    const direction = Math.sign(start);
    const magnitude = Math.abs(start);
    const moves = Math.floor(magnitude / step);
    const remainder = magnitude % step;
    expect(
      Array.from({ length: moves }, (_, i) => magnitude - i * step).every(
        (n) => n > 0,
      ),
    ).toBe(true);
    if (remainder === 0) {
      expect(item.answer).toBe(`장치는 조정 $${moves}$번 만에 멈춘다.`);
    } else {
      const first = direction * remainder;
      const second = direction * (remainder - step);
      expect(readFractions(item.answer)).toEqual([
        { ticks: first, denominator },
        { ticks: second, denominator },
      ]);
      expect(Math.sign(first)).toBe(-Math.sign(second));
      expect(second - Math.sign(second) * step).toBe(first);
      expect(Math.abs(first) + Math.abs(second)).toBe(step);
    }
    expect(controlFamily.verify(item).valid).toBe(true);
    expect(
      controlFamily.verify({
        ...item,
        content: item.content.replace(
          "음수이면 같은 양만큼 올린다",
          "음수이면 같은 양만큼 내린다",
        ),
      }).valid,
    ).toBe(false);
    kinds.add(`${direction}:${remainder === 0 ? moves : "repeat"}`);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(prompts.size).toBe(40);
  expect(kinds.size).toBe(6);
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10203",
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
      "reasoning-m1-lesson-c-balance",
      "reasoning-m1-lesson-high-small-running-sums",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, riseFamily.id, controlFamily.id]),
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
