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
import { m3BasicScatterplot } from "@/lib/examStudy/families/reasoning/m3BasicScatterplot";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "scatterplot-written-teacher",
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
const section = "산점도와 상관관계";
const difficulty = "기본";
const format = "서술형";
const [coordinateCounterexample, directionsByGroup] = m3BasicScatterplot.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-trend";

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

type Point = [number, number];

function coordinates(tag: string, names: string[]) {
  return names.map((name) =>
    Number(new RegExp(` ${name}="([0-9.]+)"`).exec(tag)?.[1]),
  );
}

async function readPlottedPoints(item: ExamStudyDraft) {
  const spec = item.figureSpec;
  if (!spec) throw Error("Expected a scatterplot");
  const rendered = await renderFigureSpec(spec, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const { svg } = rendered;
  const lines = svg.match(/<line\b[^>]*>/g) ?? [];
  const frame = lines.filter((tag) => tag.includes('stroke-width="1.3"'));
  expect(frame).toHaveLength(2);
  const [yAxis, xAxis] = frame.map((tag) =>
    coordinates(tag, ["x1", "y1", "x2", "y2"]),
  );
  const [left, top, right, bottom] = [
    xAxis![0]!,
    yAxis![1]!,
    xAxis![2]!,
    xAxis![1]!,
  ];
  expect(yAxis![0]).toBe(left);
  expect(yAxis![2]).toBe(left);
  expect(yAxis![3]).toBe(bottom);
  expect(xAxis![3]).toBe(bottom);

  const labels = svgLabels(svg);
  const namedAxes = labels.filter(({ text }) => /[xy]/.test(text));
  expect(namedAxes.map(({ text }) => text).sort()).toEqual(["x", "y"]);
  expect(namedAxes.find(({ text }) => text === "x")!.x).toBeGreaterThan(right);
  expect(namedAxes.find(({ text }) => text === "y")!.y).toBeLessThan(top);
  expect(labels.every((label) => label.typeset)).toBe(true);

  const xLabels = labels
    .filter(({ anchor, text }) => anchor === "middle" && /^\d+$/.test(text))
    .sort((a, b) => a.x - b.x);
  const yLabels = labels
    .filter(({ anchor, text }) => anchor === "end" && /^\d+$/.test(text))
    .sort((a, b) => b.y - a.y);
  const xMax = Number(xLabels.at(-1)?.text);
  const yMax = Number(yLabels.at(-1)?.text);
  expect([xMax, yMax]).toEqual([spec.xMax, spec.yMax]);
  expect(xLabels.map(({ text }) => Number(text))).toEqual(
    Array.from({ length: 9 }, (_, i) => i * Number(spec.xStep)),
  );
  expect(yLabels.map(({ text }) => Number(text))).toEqual(
    Array.from({ length: 9 }, (_, i) => i * Number(spec.yStep)),
  );
  const tickPositions = lines
    .filter((tag) => tag.includes('stroke-width="0.9"'))
    .map((tag) => coordinates(tag, ["x1", "y1", "x2", "y2"]));
  expect(tickPositions).toHaveLength(18);
  for (const label of xLabels)
    expect(
      tickPositions.some(
        ([x0, y0, x1, y1]) =>
          x0 === label.x && x1 === label.x && y0 === bottom && y1! > bottom,
      ),
    ).toBe(true);
  for (const label of yLabels)
    expect(
      tickPositions.some(
        ([x0, y0, x1, y1]) =>
          y0 === label.y && y1 === label.y && x1 === left && x0! < left,
      ),
    ).toBe(true);

  const plotted = [...svg.matchAll(/<circle\b[^>]*>/g)].map(([tag]): Point => {
    const [px, py, r] = coordinates(tag, ["cx", "cy", "r"]);
    expect(r).toBe(2.6);
    const x = (xMax * (px! - left)) / (right - left);
    const y = (yMax * (bottom - py!)) / (bottom - top);
    expect(x).toBeCloseTo(Math.round(x), 2);
    expect(y).toBeCloseTo(Math.round(y), 2);
    return [Math.round(x), Math.round(y)];
  });
  expect(plotted).toEqual(spec.points);
  return plotted;
}

function checkCounterexample(item: ExamStudyDraft, points: Point[]) {
  expect(points).toHaveLength(6);
  const [, low, high] = /\$(\d+)\\leq x\\leq (\d+)\$/.exec(item.content)!;
  const selected = points.filter(
    ([x]) => Number(low) <= x && x <= Number(high),
  );
  const xs = [...Map.groupBy(selected, ([x]) => x).values()].filter(
    (collection) => collection.length > 1,
  );
  const ys = [...Map.groupBy(selected, ([, y]) => y).values()].filter(
    (collection) => collection.length > 1,
  );
  expect(xs.length + ys.length).toBe(1);
  const axis = xs.length ? 0 : 1;
  const duplicate = (xs[0] ?? ys[0])!;
  expect(duplicate).toHaveLength(2);
  expect(item.answer).toContain(axis === 0 ? "학생 가" : "학생 나");
  expect(item.answer).toContain(axis === 0 ? "가로좌표" : "세로좌표");
  for (const point of duplicate)
    expect(item.answer).toContain(`(${point.join(",")})`);
  const withoutWitness = selected.filter((point) => point !== duplicate[0]);
  expect(new Set(withoutWitness.map(([x]) => x)).size).toBe(
    selected.length - 1,
  );
  expect(new Set(withoutWitness.map(([, y]) => y)).size).toBe(
    selected.length - 1,
  );
  // Interchanging the axes changes which of the two claims is false.
  const transposed = selected.map(([x, y]): Point => [y, x]);
  expect(new Set(transposed.map((point) => point[1 - axis])).size).toBe(
    selected.length - 1,
  );
  expect(new Set(transposed.map((point) => point[axis])).size).toBe(
    selected.length,
  );
  return axis;
}

function increments(points: Point[]) {
  return points.slice(1).map((p, i) => p[1] - points[i]![1]);
}

function checkDirections(item: ExamStudyDraft, points: Point[]) {
  expect(points).toHaveLength(7);
  const [, left, boundaryText] = /([가나]) 모둠은 \$x\\leq (\d+)\$/.exec(
    item.content,
  )!;
  const boundary = Number(boundaryText);
  const right = left === "가" ? "나" : "가";
  const leftPoints = points.filter(([x]) => x <= boundary);
  const rightPoints = points.filter(([x]) => x > boundary);
  const boundaryPoint = points.find(([x]) => x === boundary)!;
  const checkX = Number(
    /인 점과 \$x=(\d+)\$인 점의 좌표/.exec(item.content)![1],
  );
  const checked = rightPoints.find(([x]) => x === checkX)!;
  const boundaryAnswer = item.answer.split(".")[0];
  expect(boundaryAnswer).toContain(`점 $(${boundaryPoint.join(",")})$`);
  expect(boundaryAnswer).toContain(`${left} 모둠,`);
  expect(boundaryAnswer).toContain(`점 $(${checked.join(",")})$`);
  expect(boundaryAnswer).toContain(`${right} 모둠에 속한다`);

  // Every pair in each tagged subset must give the same strict ordering.
  const leftSigns = new Set(
    leftPoints.flatMap((a, i) =>
      leftPoints.slice(i + 1).map((b) => Math.sign(b[1] - a[1])),
    ),
  );
  const rightSigns = new Set(
    rightPoints.flatMap((a, i) =>
      rightPoints.slice(i + 1).map((b) => Math.sign(b[1] - a[1])),
    ),
  );
  const rising = leftSigns.has(1);
  expect(leftSigns).toEqual(new Set([rising ? 1 : -1]));
  expect(rightSigns).toEqual(new Set([rising ? -1 : 1]));
  expect(item.answer).toContain(
    `${left} 모둠은 ${rising ? "양" : "음"}의 상관관계`,
  );
  expect(item.answer).toContain(
    `${right} 모둠은 ${rising ? "음" : "양"}의 상관관계`,
  );
  // Without the inclusive cutoff, the boundary belongs to a different
  // named group and entering it into that sequence breaks its direction.
  expect(
    new Set(increments([boundaryPoint, ...rightPoints]).map(Math.sign)),
  ).toEqual(new Set([-1, 1]));
  // Combining the groups also loses the strict direction in either group.
  expect(new Set(increments(points).map(Math.sign))).toEqual(new Set([-1, 1]));
  expect(item.solution).toContain(
    `$${leftPoints.map(([, y]) => y).join(", ")}$`,
  );
  expect(item.solution).toContain(
    `$${rightPoints.map(([, y]) => y).join(", ")}$`,
  );
  return `${left}:${rising ? "+" : "-"}`;
}

describe("J30702 basic written scatterplots", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const repeatedAxes = new Set<number>();
    const directions = new Set<string>();
    for (const family of [coordinateCounterexample, directionsByGroup]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const dataSets = new Set<string>();
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        dataSets.add(JSON.stringify(item.figureSpec));
        prompts.add(item.content);
        const points = await readPlottedPoints(item);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === coordinateCounterexample)
          repeatedAxes.add(checkCounterexample(item, points));
        else directions.add(checkDirections(item, points));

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
        expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
        expect(
          family.verify({ ...item, solution: item.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            content: item.content.replace("가로축", "세로축"),
          }).valid,
        ).toBe(false);
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(dataSets.size).toBe(caseCount);
      expect(prompts.size).toBe(caseCount);
    }
    expect(repeatedAxes).toEqual(new Set([0, 1]));
    expect(directions).toEqual(new Set(["가:+", "가:-", "나:+", "나:-"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30702",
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
      new Set([existing, coordinateCounterexample.id, directionsByGroup.id]),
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
      [1, "2673660412ffa70afa5ca8e21d47fbdc884e85801feec9b29b0eda9eb642b634"],
      [18, "5e31b1b3a1f90b149fb3ea9f7bd0903f711131c037bfbce3e382444b746e74a0"],
      [79, "99726dc313c26a6fd2e2f1c203abcd8c8b955fce57b875b015a6ead3bf5e7f5d"],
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
        familyIds: [coordinateCounterexample.id, directionsByGroup.id],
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
    for (const item of result.questions) {
      const svg = item.figureSvg!;
      for (const altered of [
        svg.replace(/<circle\b[^>]*>/, ""),
        svg.replace(/cx="[\d.]+"/, 'cx="31"'),
        svg.replace('data-label="x"', 'data-label="z"'),
      ]) {
        expect(altered).not.toBe(svg);
        const questions = result.questions.map((q) =>
          q.id === item.id ? { ...q, figureSvg: altered } : q,
        );
        expect(() =>
          prepareReasoningAdoption(adoption, { ...result, questions }),
        ).toThrow("그림");
      }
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
