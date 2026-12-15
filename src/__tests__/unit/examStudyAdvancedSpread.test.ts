import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_SPREAD_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedSpread";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-spread-teacher",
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
const section = "대푯값과 산포도";
const difficulty = "심화상";
const format = "객관식";
const [corrections, groups] = M3_ADVANCED_SPREAD_MCQ;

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

function statistics(data: number[]) {
  const mean = data.reduce((sum, value) => sum + value, 0) / data.length;
  const variance =
    data.reduce((sum, value) => sum + (value - mean) ** 2, 0) / data.length;
  return { mean, variance };
}

function checkCorrections(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /원래 평균은 \$(\d+)\$이고 넷째 기록은 \$(\d+)\$.*첫째를 \$(\d+)\$만큼 늘리고 둘째를 \$(\d+)\$만큼 줄였더니 분산이 \$(\d+)\$.*둘째를 \$(\d+)\$만큼 늘리고 셋째를 \$(\d+)\$만큼 줄였더니 분산이 \$(\d+)\$/.exec(
      question,
    )!;
  const [mean, fourth, p, firstRepeat, firstDrop, q, secondRepeat, secondDrop] =
    match.slice(1).map(Number);
  expect(firstRepeat).toBe(p);
  expect(secondRepeat).toBe(q);
  expect(question).toContain("같은 원래 자료");

  const firstTrial = ([x, y, z]: number[]) => [x + p, y - p, z, fourth];
  const secondTrial = ([x, y, z]: number[]) => [x, y + q, z - q, fourth];
  const total = 4 * mean - fourth;
  const matches = [];
  // Search positive natural numbers under the written sum and calculate
  // each variance around its own recomputed mean.
  for (let middle = 1; middle <= total - 2; middle++) {
    for (let third = 1; third < total - middle; third++) {
      const data = [total - middle - third, middle, third, fourth];
      const { variance } = statistics(data);
      if (
        variance - statistics(firstTrial(data)).variance === firstDrop &&
        variance - statistics(secondTrial(data)).variance === secondDrop
      ) {
        matches.push(data);
      }
    }
  }
  expect(matches).toHaveLength(1);
  const data = matches[0]!;
  const [x, y, z] = data;
  expect(y).not.toBe(fourth);
  expect(numbers.filter((option) => option === y)).toEqual([answer]);
  expect(firstTrial(data).every((v) => v > 0)).toBe(true);
  expect(secondTrial(data).every((v) => v > 0)).toBe(true);

  const checkAlternate = (alternative: number[]) => {
    const first = statistics(firstTrial(alternative));
    const second = statistics(secondTrial(alternative));
    const original = statistics(alternative);
    expect(first.mean).toBe(original.mean);
    expect(second.mean).toBe(original.mean);
    expect(alternative.every((v) => v > 0)).toBe(true);
    expect(alternative[1]).not.toBe(y);
    return [
      original.variance - first.variance,
      original.variance - second.variance,
    ];
  };

  const withoutFirst = [x - 2, y + 1, z + 1, fourth];
  expect(statistics(withoutFirst).mean).toBe(mean);
  const [firstA, secondA] = checkAlternate(withoutFirst);
  expect(firstA).not.toBe(firstDrop);
  expect(secondA).toBe(secondDrop);

  const withoutSecond = [x + 1, y + 1, z - 2, fourth];
  expect(statistics(withoutSecond).mean).toBe(mean);
  const [firstB, secondB] = checkAlternate(withoutSecond);
  expect(firstB).toBe(firstDrop);
  expect(secondB).not.toBe(secondDrop);

  const withoutMean = [x + 1, y + 1, z + 1, fourth];
  expect(statistics(withoutMean).mean).not.toBe(mean);
  expect(checkAlternate(withoutMean)).toEqual([firstDrop, secondDrop]);
}

function checkGroups(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /가 모둠에 \$(\d+)\$개, 나 모둠에 \$(\d+)\$개.*분산은 가가 \$(\d+)\$, 나가 \$(\d+)\$.*평균은 \$(\d+)\$이고 분산은 \$(\d+)\$.*나의 평균보다 (크다|작다)/.exec(
      question,
    )!;
  const [a, b, v, w, mean, combined] = match.slice(1, 7).map(Number);
  const higher = match[7] === "크다";
  const sign = higher ? 1 : -1;

  const materialize = (size: number, center: number, variance: number) =>
    Array.from(
      { length: size },
      (_, i) => center + (i % 2 ? 1 : -1) * Math.sqrt(variance),
    );
  const model = (firstMean: number) => {
    // The total of the as-yet-unseen group is fixed by the printed mean.
    const secondMean = mean + ((mean - firstMean) * a) / b;
    const A = materialize(a, firstMean, v);
    const B = materialize(b, secondMean, w);
    return {
      first: statistics(A),
      second: statistics(B),
      all: statistics([...A, ...B]),
    };
  };
  const fits = (firstMean: number) => {
    const out = model(firstMean);
    return (
      (out.first.mean - out.second.mean) * sign > 0 &&
      Math.abs(out.all.variance - combined) < 1e-8
    );
  };
  expect(numbers.filter(fits)).toEqual([answer]);
  const full = model(answer!);
  expect(full.first.variance).toBeCloseTo(v, 8);
  expect(full.second.variance).toBeCloseTo(w, 8);
  expect(full.all.mean).toBeCloseTo(mean, 8);
  expect(full.all.variance).toBeCloseTo(combined, 8);

  // Reversing mean shifts preserves both totals and all three variances.
  const otherOrder = 2 * mean - answer!;
  const reflected = model(otherOrder);
  expect(otherOrder).not.toBe(answer);
  expect(reflected.all.mean).toBeCloseTo(mean, 8);
  expect(reflected.all.variance).toBeCloseTo(combined, 8);
  expect((reflected.first.mean - reflected.second.mean) * sign).toBeLessThan(0);

  const withoutSpread = model(answer! + sign * b);
  expect(withoutSpread.first.variance).toBeCloseTo(v, 8);
  expect(withoutSpread.second.variance).toBeCloseTo(w, 8);
  expect(withoutSpread.all.mean).toBeCloseTo(mean, 8);
  expect(
    (withoutSpread.first.mean - withoutSpread.second.mean) * sign,
  ).toBeGreaterThan(0);
  expect(withoutSpread.all.variance).toBeGreaterThan(combined);
  return higher;
}

describe("J30701 advanced center and spread", () => {
  it("independently verifies all statement combinations, unique choices, and removed conditions", () => {
    const directions = new Set();
    for (const [family, validate, wanted] of [
      [corrections, checkCorrections, 162],
      [groups, checkGroups, 144],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16_384 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        const direction = validate(item);
        if (direction !== undefined) directions.add(direction);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.figureSpec).toBeNull();
        expect(item.solution.split("\n\n")).toHaveLength(4);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
    }
    expect(directions).toEqual(new Set([true, false]));
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30701",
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
    const expected = ["legacy:mid:3-2|산포도|11T", corrections.id, groups.id];

    for (const seed of [1, 18, 79]) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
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
        if (item.familyId === corrections.id) checkCorrections(item);
        if (item.familyId === groups.id) checkGroups(item);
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
