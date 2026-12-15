import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_BOX_PLOTS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedBoxPlots";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-box-plots-teacher",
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
const difficulty = "심화상";
const format = "객관식";
const [dispersion, correction] = M3_ADVANCED_BOX_PLOTS_MCQ;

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

type Plot = {
  values: number[];
  axisMin: number;
  axisMax: number;
  axisStep: number;
  label: string;
  xLabel: string;
  series2?: { values: number[]; label: string };
};

function view(item: ExamStudyDraft) {
  expect(item.figureSpec).toMatchObject({ version: "elem-1", kind: "boxPlot" });
  return item.figureSpec as Plot;
}

const total = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0);
const sorted = (values: number[]) => [...values].sort((a, b) => a - b);
function middle(values: number[]) {
  const half = values.length / 2;
  return values.length % 2
    ? values[Math.floor(half)]!
    : (values[half - 1]! + values[half]!) / 2;
}

function summarize(values: number[]) {
  const ordered = sorted(values);
  const center = Math.floor(ordered.length / 2);
  return [
    ordered[0],
    middle(ordered.slice(0, center)),
    middle(ordered),
    middle(ordered.slice(center + 1)),
    ordered.at(-1),
  ];
}

function same(
  a: readonly (number | undefined)[],
  b: readonly (number | undefined)[],
) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function halfRecords(
  fixed: number,
  edge: number,
  quartile: number,
  lower: boolean,
) {
  const rows: number[][] = [];
  const min = Math.min(fixed, edge);
  const max = Math.max(fixed, edge);
  for (let a = min; a <= max; a++) {
    for (let b = a; b <= max; b++) {
      for (let c = b; c <= max; c++) {
        const row = lower ? [fixed, a, b, c] : [a, b, c, fixed];
        if (middle(row) === quartile) rows.push(row);
      }
    }
  }
  return rows;
}

function checkDispersion(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  expect(question).toContain("중앙값 한 자리");
  const [leftSum, rightSum] = [...question.matchAll(/합은 \$(\d+)\$/g)].map(
    (match) => Number(match[1]),
  );
  const plot = view(item);
  const [low, q1, median, q3, high] = plot.values;
  const left = halfRecords(low!, median!, q1!, true);
  const right = halfRecords(high!, median!, q3!, false);
  const givenLeft = left.filter((row) => total(row) === leftSum);
  const givenRight = right.filter((row) => total(row) === rightSum);
  const datasets = givenLeft.flatMap((lo) =>
    givenRight.map((hi) => [...lo, median!, ...hi]),
  );
  const varianceNumerator = (row: number[]) =>
    row.length * total(row.map((value) => value * value)) - total(row) ** 2;
  const variances = datasets.map(varianceNumerator);
  const greatest = Math.max(...variances);
  const best = datasets.filter((_, index) => variances[index] === greatest);
  expect(best).toHaveLength(1);
  const winner = best[0]!;
  expect(summarize(winner)).toEqual(plot.values);
  const requested = (row: number[]) => row[2]! + row[6]!;
  expect(requested(winner)).toBe(answer);
  expect(
    numbers.filter((candidate) =>
      best.some((row) => requested(row) === candidate),
    ),
  ).toEqual([answer]);
  expect(answer).toBeGreaterThan(plot.axisMax);

  // The same box and sums can yield a different answer without the variance condition.
  expect(
    datasets.some(
      (row) =>
        varianceNumerator(row) < greatest &&
        requested(row) !== answer &&
        same(summarize(row), plot.values),
    ),
  ).toBe(true);

  // Allowing either sum to be unknown changes the actual maximizing result,
  // even while keeping the entire displayed box and the other sum.
  for (const [lower, upper] of [
    [left, givenRight],
    [givenLeft, right],
  ] as const) {
    const relaxed = lower.flatMap((lo) =>
      upper.map((hi) => [...lo, median!, ...hi]),
    );
    const scores = relaxed.map(varianceNumerator);
    const max = Math.max(...scores);
    expect(
      relaxed.some(
        (row, index) =>
          scores[index] === max &&
          requested(row) !== answer &&
          same(summarize(row), plot.values),
      ),
    ).toBe(true);
  }
  return {
    atMin: winner[0] === winner[1],
    atFourth: winner[2] === winner[3],
    atMedian: winner[3] === winner[4],
  };
}

function checkCorrection(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  expect(question).toContain("중앙값인 네 번째 자리만 제외");
  const increase = Number(/합은 \$(\d+)\$만큼/.exec(question)![1]);
  const plot = view(item);
  const before = plot.values;
  const after = plot.series2!.values;
  const [low, q1, median, q3, high] = before as [
    number,
    number,
    number,
    number,
    number,
  ];
  const revisedMedian = after[2]!;
  const possible = new Set<number>();
  let originalTie = false;
  for (let candidate = low; candidate <= high; candidate++) {
    const removed = candidate - increase;
    if (removed <= low || removed >= median) continue;
    for (let unknown = q1; unknown <= median; unknown++) {
      for (let above = median; above <= q3; above++) {
        for (const [second, third] of [
          [removed, unknown],
          [unknown, removed],
        ]) {
          const row = [low, second!, third!, median, above, q3, high];
          if (!same(summarize(row), before)) continue;
          const revised = [low, unknown, median, above, q3, high, candidate];
          if (!same(summarize(revised), after)) continue;
          expect(total(revised) - total(row)).toBe(increase);
          possible.add(candidate);
          originalTie ||= unknown === removed;
        }
      }
    }
  }
  expect(numbers.filter((candidate) => possible.size === candidate)).toEqual([
    answer,
  ]);
  const feasible = [...possible];
  expect(feasible.length).toBe(feasible.at(-1)! - feasible[0]! + 1);

  // Keep both printed summaries and the valid original score; dropping the
  // increase admits a different replacement.
  const different = Array.from(
    { length: q3 - revisedMedian + 1 },
    (_, i) => revisedMedian + i,
  ).find((candidate) => !possible.has(candidate))!;
  expect(different).toBeDefined();
  expect(summarize([low, q1, q1, median, revisedMedian, q3, high])).toEqual(
    before,
  );
  expect(
    summarize([low, q1, median, revisedMedian, different, q3, high]),
  ).toEqual(after);
  expect(different - q1).not.toBe(increase);

  if (feasible[0] === revisedMedian && revisedMedian > q1 + increase) {
    const replacement = revisedMedian - 1;
    expect(
      summarize([
        low,
        q1,
        replacement - increase,
        median,
        revisedMedian,
        q3,
        high,
      ]),
    ).toEqual(before);
    expect(
      summarize([low, q1, median, revisedMedian, replacement, q3, high]),
    ).toEqual(after.map((value, i) => (i === 2 ? replacement : value)));
    expect(possible.has(replacement)).toBe(false);
  }
  if (feasible.at(-1) === q3 && q3 < median - 1 + increase) {
    const replacement = q3 + 1;
    expect(
      summarize([
        low,
        q1,
        replacement - increase,
        median,
        revisedMedian,
        q3,
        high,
      ]),
    ).toEqual(before);
    expect(
      summarize([low, q1, median, revisedMedian, replacement, q3, high]),
    ).toEqual(after.map((value, i) => (i === 3 ? replacement : value)));
    expect(possible.has(replacement)).toBe(false);
  }
  return {
    originalTie,
    atMedian: possible.has(revisedMedian),
    atQ3: possible.has(q3),
  };
}

function checkSvg(item: ExamStudyDraft, svg: string) {
  const plot = view(item);
  const charts = [plot.values, ...(plot.series2 ? [plot.series2.values] : [])];
  expect(svg).toMatch(/^<svg viewBox=/);
  expect(svg).toContain(`>${plot.label}</text>`);
  if (plot.series2) expect(svg).toContain(`>${plot.series2.label}</text>`);
  expect(svg).toContain(`>${plot.xLabel}</text>`);
  expect(svg).not.toContain("<circle");
  const ticks = [
    ...svg.matchAll(/<g data-label="(\d+)"[^>]*data-x="([\d.]+)"/g),
  ].map(([, value, x]) => [Number(value), Number(x)]);
  const expected = Array.from(
    { length: 1 + (plot.axisMax - plot.axisMin) / plot.axisStep },
    (_, index) => plot.axisMin + index * plot.axisStep,
  );
  expect(ticks.map(([label]) => label)).toEqual(expected);
  const xOf = new Map(ticks.map(([label, x]) => [label, x]));
  const lines = [
    ...svg.matchAll(
      /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g,
    ),
  ].map((match) => match.slice(1).map(Number));
  expect(lines).toHaveLength(
    6 * charts.length - charts.length + 1 + ticks.length,
  );
  const axis = lines[5 * charts.length]!;
  expect(axis[1]).toBe(axis[3]);
  expect(axis[0]).toBeCloseTo(xOf.get(plot.axisMin)!, 2);
  expect(axis[2]).toBeCloseTo(xOf.get(plot.axisMax)!, 2);
  for (const [i, [, x]] of ticks.entries()) {
    const tick = lines[5 * charts.length + 1 + i]!;
    expect(tick[0]).toBeCloseTo(x!, 2);
    expect(tick[2]).toBeCloseTo(x!, 2);
    expect(tick[1]).toBe(axis[1]);
    expect(tick[3]).toBeGreaterThan(tick[1]!);
  }
  const boxes = [
    ...svg.matchAll(
      /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g,
    ),
  ].map((match) => match.slice(1).map(Number));
  expect(boxes).toHaveLength(charts.length);
  for (const [i, [low, q1, median, q3, high]] of charts.entries()) {
    const [x, y, width, height] = boxes[i]!;
    expect(x).toBeCloseTo(xOf.get(q1!)!, 2);
    expect(x! + width!).toBeCloseTo(xOf.get(q3!)!, 1);
    const [left, right, lowCap, highCap, center] = lines.slice(
      5 * i,
      5 * i + 5,
    );
    expect([
      left![0],
      left![2],
      right![0],
      right![2],
      lowCap![0],
      highCap![0],
    ]).toEqual([low, q1, q3, high, low, high].map((value) => xOf.get(value!)));
    expect(center).toEqual([
      xOf.get(median!),
      y,
      xOf.get(median!),
      y! + height!,
    ]);
  }
}

describe("J30703 advanced box plots", () => {
  it("checks all 88 parameter combinations from printed evidence, including ties and removed conditions", () => {
    const dispersionTies = new Set();
    const correctionEdges = new Set();
    for (const [family, count] of [
      [dispersion, 32],
      [correction, 56],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 8192 && seen.size < count; seed++) {
        const item = family.generate(seed, 0);
        const key = JSON.stringify([readItem(item).question, item.figureSpec]);
        if (seen.has(key)) continue;
        seen.add(key);
        if (family === dispersion) {
          for (const entry of Object.entries(checkDispersion(item)))
            dispersionTies.add(entry.join(":"));
        } else {
          const edges = checkCorrection(item);
          for (const entry of Object.entries(edges))
            correctionEdges.add(entry.join(":"));
        }
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
        expect(
          family.verify({
            ...item,
            figureSpec: { ...item.figureSpec, axisStep: 7 },
          }).valid,
        ).toBe(false);
        if (family === correction) {
          const plot = view(item);
          const tampered = {
            ...item.figureSpec,
            series2: { ...plot.series2, values: plot.values },
          };
          expect(family.verify({ ...item, figureSpec: tampered }).valid).toBe(
            false,
          );
        }
        expect(item.solution.split("\n\n").length).toBeGreaterThanOrEqual(3);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(count);
    }
    expect(dispersionTies).toEqual(
      new Set([
        "atMin:true",
        "atMin:false",
        "atFourth:true",
        "atFourth:false",
        "atMedian:true",
        "atMedian:false",
      ]),
    );
    expect(correctionEdges).toEqual(
      new Set([
        "originalTie:true",
        "originalTie:false",
        "atMedian:true",
        "atMedian:false",
        "atQ3:true",
        "atQ3:false",
      ]),
    );
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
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
        (entry) =>
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          (!entry.difficulties.length ||
            entry.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const expected = [
      "legacy:mid:3-2|상자그림과 산점도|57W",
      dispersion.id,
      correction.id,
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
        if (item.familyId === dispersion.id) checkDispersion(item);
        if (item.familyId === correction.id) checkCorrection(item);
        if (
          item.familyId === dispersion.id ||
          item.familyId === correction.id
        ) {
          checkSvg(item, item.figureSvg!);
        }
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
  }, 60_000);
});
