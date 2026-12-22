import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3BasicBoxplot } from "@/lib/examStudy/families/reasoning/m3BasicBoxplot";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "boxplot-written-teacher",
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
const section = "상자그림";
const difficulty = "기본";
const format = "서술형";
const [observedPositions, compareSpread] = m3BasicBoxplot.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-intervals";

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

type Five = [number, number, number, number, number];

function median(values: number[]) {
  const list = [...values].sort((a, b) => a - b);
  return (
    (list[Math.floor((list.length - 1) / 2)]! +
      list[Math.floor(list.length / 2)]!) /
    2
  );
}

function summarize(sorted: number[]): Five {
  const half = Math.floor(sorted.length / 2);
  return [
    sorted[0]!,
    median(sorted.slice(0, half)),
    median(sorted),
    median(sorted.slice(-half)),
    sorted.at(-1)!,
  ];
}

function checkPositions(item: ExamStudyDraft) {
  expect(item.figureSpec).toBeNull();
  const [count, , , q1, center, q3] = [
    ...item.content.matchAll(/\$(\d+)\$/g),
  ].map(([, n]) => Number(n)) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const gap = Math.min(center - q1, q3 - center) / 4;
  const low = q1 - 3 * gap;
  const high = q3 + 3 * gap;
  const seven = [low, q1, q1 + gap, center, q3 - gap, q3, high];
  const nine = [
    low,
    q1 - gap,
    q1 + gap,
    q1 + 2 * gap,
    center,
    q3 - 2 * gap,
    q3 - gap,
    q3 + gap,
    high,
  ];
  expect(summarize(seven)).toEqual([low, q1, center, q3, high]);
  expect(summarize(nine)).toEqual(summarize(seven));
  expect(seven).toContain(q1);
  expect(seven).toContain(q3);
  expect(nine).not.toContain(q1);
  expect(nine).not.toContain(q3);
  const active = count === seven.length ? seven : nine;
  expect(new Set(active).size).toBe(count);
  expect(item.answer).toContain(`$${active.indexOf(center) + 1}$번째`);
  expect(item.answer).toContain(
    active.includes(q1)
      ? "실제 자료에 들어 있다"
      : "실제 자료에 들어 있지 않다",
  );

  // Dropping the distinctness condition permits both averaged quartiles
  // to be recorded values, with the same nine observations and summary.
  const tied = [low, q1, q1, q1 + gap, center, q3 - gap, q3, q3, high];
  expect(tied).toHaveLength(nine.length);
  expect(summarize(tied)).toEqual(summarize(nine));
  expect(tied).toContain(q1);
  expect(tied).toContain(q3);
  return count;
}

function attributes(tag: string, keys: string[]) {
  return keys.map((key) =>
    Number(new RegExp(` ${key}="([0-9.]+)"`).exec(tag)?.[1]),
  );
}

async function readBoxplot(item: ExamStudyDraft) {
  const spec = item.figureSpec;
  if (!spec) throw Error("Expected two boxplots");
  const rendered = await renderFigureSpec(spec, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const { svg } = rendered;
  const labels = svgLabels(svg);
  const ticks = labels
    .filter(({ text }) => /^\d+$/.test(text))
    .sort((a, b) => a.x - b.x);
  const expectedTicks = Array.from(
    { length: 16 },
    (_, i) => Number(spec.axisMin) + i * Number(spec.axisStep),
  );
  expect(ticks.map(({ text }) => Number(text))).toEqual(expectedTicks);
  expect(ticks.every(({ typeset }) => typeset)).toBe(true);
  const lines = svg.match(/<line\b[^>]*>/g) ?? [];
  const axes = lines.filter(
    (tag) => attributes(tag, ["stroke-width"])[0] === 1,
  );
  expect(axes).toHaveLength(1);
  const [left, baseline, right, endY] = attributes(axes[0]!, [
    "x1",
    "y1",
    "x2",
    "y2",
  ]) as [number, number, number, number];
  expect(right).toBeGreaterThan(left);
  expect(endY).toBe(baseline);
  const labeledValues = [
    Number(ticks[0]?.text),
    Number(ticks.at(-1)?.text),
  ] as const;
  expect(ticks[0]?.x).toBe(left);
  expect(ticks.at(-1)?.x).toBe(right);
  expect(labels.filter(({ text }) => text === "(점)")).toHaveLength(1);
  const axisTicks = lines.filter(
    (tag) => attributes(tag, ["stroke-width"])[0] === 0.9,
  );
  expect(axisTicks).toHaveLength(16);
  for (const tick of ticks) {
    expect(
      axisTicks.some((tag) => {
        const [x1, y1, x2, y2] = attributes(tag, ["x1", "y1", "x2", "y2"]);
        return (
          x1 === tick.x && x2 === tick.x && y1 === baseline && y2! > baseline
        );
      }),
    ).toBe(true);
  }
  function axisValue(pixel: number) {
    const [min, max] = labeledValues;
    const result = min + ((max - min) * (pixel - left)) / (right - left);
    expect(result).toBeCloseTo(Math.round(result), 2);
    return Math.round(result);
  }

  const boxes = svg.match(/<rect\b[^>]*>/g) ?? [];
  expect(boxes).toHaveLength(2);
  const verticals = lines
    .map((tag) => {
      const [x1, y1, x2, y2] = attributes(tag, ["x1", "y1", "x2", "y2"]) as [
        number,
        number,
        number,
        number,
      ];
      return { x1, y1, x2, y2, width: attributes(tag, ["stroke-width"])[0] };
    })
    .filter(({ x1, x2 }) => x1 === x2);
  const rows = boxes.map((tag, i): Five => {
    const [x, y, width, height] = attributes(tag, [
      "x",
      "y",
      "width",
      "height",
    ]) as [number, number, number, number];
    const middleY = y + height / 2;
    const label = i === 0 ? "가" : "나";
    expect(labels.find(({ text }) => text === label)?.y).toBe(middleY);
    expect(height).toBeGreaterThan(0);
    const med = verticals.filter(
      ({ y1, y2, width: stroke }) =>
        y1 === y && y2 === y + height && stroke === 1.4,
    );
    expect(med).toHaveLength(1);
    const caps = verticals
      .filter(
        ({ y1, y2, width: stroke }) =>
          (y1 + y2) / 2 === middleY && stroke === 1.3,
      )
      .sort((a, b) => a.x1 - b.x1);
    expect(caps).toHaveLength(2);
    return [
      axisValue(caps[0]!.x1),
      axisValue(x),
      axisValue(med[0]!.x1),
      axisValue(x + width),
      axisValue(caps[1]!.x1),
    ];
  });
  expect(rows).toEqual([
    spec.values,
    (spec.series2 as { values: Five }).values,
  ]);
  return rows as [Five, Five];
}

function originalScores(five: Five, count: 8 | 12) {
  const [min, q1, middle, q3, max] = five;
  const e = Math.min(q1 - min, middle - q1, q3 - middle, max - q3) / 4;
  const eight = [
    min,
    q1 - e,
    q1 + e,
    middle - e,
    middle + e,
    q3 - e,
    q3 + e,
    max,
  ];
  if (count === 8) return eight;
  return [
    min,
    (min + q1 - e) / 2,
    q1 - e,
    q1 + e,
    (q1 + middle) / 2,
    middle - e,
    middle + e,
    (middle + q3) / 2,
    q3 - e,
    q3 + e,
    (q3 + e + max) / 2,
    max,
  ];
}

async function checkSpread(item: ExamStudyDraft) {
  const [ga, na] = await readBoxplot(item);
  for (const five of [ga, na]) {
    // The same summary can come from different sample sizes. Use strictly
    // ordered scores to rule out any ambiguity from tied records.
    for (const count of [8, 12] as const) {
      const reconstructed = originalScores(five, count);
      expect(new Set(reconstructed).size).toBe(count);
      expect(reconstructed).toEqual([...reconstructed].sort((a, b) => a - b));
      expect(summarize(reconstructed)).toEqual(five);
      expect(
        reconstructed.filter((value) => five[1] < value && value < five[3]),
      ).toHaveLength(count / 2);
    }
  }
  const range = ([min, , , , max]: Five) => max - min;
  const boxWidth = ([, q1, , q3]: Five) => q3 - q1;
  const gaWider = range(ga) > range(na);
  expect(boxWidth(ga) > boxWidth(na)).toBe(!gaWider);
  expect(item.answer).toContain(
    `전체 범위는 가가 $${range(ga)}$점, 나가 $${range(na)}$점`,
  );
  expect(item.answer).toContain(
    `상자의 폭은 가가 $${boxWidth(ga)}$점, 나가 $${boxWidth(na)}$점`,
  );
  expect(item.answer).toContain(
    `전체 범위는 ${gaWider ? "가" : "나"} 자료가 더 크다`,
  );

  // Removing the shorter range's maximum leaves all three quartiles and
  // the minimum available while permitting the opposite range ordering.
  const smaller = gaWider ? na : ga;
  const greater = gaWider ? ga : na;
  const enlarged: Five = [
    smaller[0],
    smaller[1],
    smaller[2],
    smaller[3],
    smaller[0] + range(greater) + 1,
  ];
  expect(summarize(originalScores(enlarged, gaWider ? 12 : 8))).toEqual(
    enlarged,
  );
  expect(boxWidth(enlarged)).toBe(boxWidth(smaller));
  expect(range(enlarged)).toBeGreaterThan(range(greater));
  return gaWider ? "가" : "나";
}

describe("J30703 basic written boxplots", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const observedCounts = new Set<number>();
    const widerGroups = new Set<string>();
    for (const family of [observedPositions, compareSpread]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === observedPositions)
          observedCounts.add(checkPositions(item));
        else widerGroups.add(await checkSpread(item));

        const rubric = item.rubric;
        if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
        expect(rubric.totalPoints).toBe(5);
        expect(
          rubric.criteria.map(({ points, role }) => [points, role]),
        ).toEqual([
          [2, "method"],
          [2, "method"],
          [1, "answer"],
        ]);
        for (const method of rubric.criteria.slice(0, 2)) {
          expect(method.scoring.partial).toHaveLength(1);
          expect(method.scoring.partial[0]?.points).toBe(1);
          expect(method.scoring.partial[0]?.condition).toBeTruthy();
          expect(item.solution).toContain(method.expected);
        }
        expect(rubric.criteria.at(-1)?.expected).toBe(item.answer);
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...item, solution: item.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            content: item.content + " 조건을 바꾸었다.",
          }).valid,
        ).toBe(false);
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(observedCounts).toEqual(new Set([7, 9]));
    expect(widerGroups).toEqual(new Set(["가", "나"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30703",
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
        (row) =>
          row.unitSections.includes(section) &&
          row.formats.includes(format) &&
          row.difficulties.includes(difficulty),
      )
      .map(({ id }) => id);
    expect(new Set(familyIds)).toEqual(
      new Set([existing, observedPositions.id, compareSpread.id]),
    );

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const base = {
        course,
        difficulty,
        format,
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const response = await POST(practiceRequest({ ...base, familyIds }));
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(familyIds));
      expect(
        familyIds
          .map((id) => result.questions.filter((q) => q.familyId === id).length)
          .sort(),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      const printed = await resolve(
        practiceRequest(
          { recipe: result.recipe, expectedDigest: result.digest },
          true,
        ),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: result.digest, deliveredCount: 10 },
      });
    }

    for (const [seed, expectedDigest] of [
      [1, "e5fd5017093d74b552cf8a3eb29bfcc1d66091339f2fad6c62809343249529a3"],
      [18, "939710d210be33643795d1e01fcc4aa2599a8c9ec90884b79a7c8f39bda99075"],
      [79, "8530cd37956a19ddfa071a01c076688ff9b891b2275b0a12f1754aec18c78b7d"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: [existing],
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const printed = await resolve(
        practiceRequest({ recipe, expectedDigest }, true),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: expectedDigest, deliveredCount: 4 },
      });
    }

    const response = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: [observedPositions.id, compareSpread.id],
        seed: 18,
        count: 2,
        maxPerFamily: 1,
      }),
    );
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    const adoption = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map(({ id }) => id),
    });
    const first = prepareReasoningAdoption(adoption, result);
    const { data: rerun }: { data: ExamStudyGeneration } = await (
      await POST(practiceRequest(adoption.recipe))
    ).json();
    expect(rerun).toEqual(result);
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    const item = result.questions.find((q) => q.familyId === compareSpread.id)!;
    const svg = item.figureSvg!;
    for (const altered of [
      svg.replace(/<rect\b[^>]*>/, ""),
      svg.replace(/width="[0-9.]+"/, 'width="160"'),
      svg.replace(/<line\b[^>]*>/, ""),
      svg.replace('data-mj="가">가', 'data-mj="나">나'),
      svg.replace(/data-label="[0-9]+"/, 'data-label="0"'),
    ]) {
      expect(altered).not.toBe(svg);
      const questions = result.questions.map((q) =>
        q.id === item.id ? { ...q, figureSvg: altered } : q,
      );
      expect(() =>
        prepareReasoningAdoption(adoption, { ...result, questions }),
      ).toThrow("그림");
    }
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "7. 통계", section },
        difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
        figureSvg: item.figureSvg,
      });
    }
  }, 60_000);
});
