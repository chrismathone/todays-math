import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts } from "@/lib/figure/svgLabels";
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
import { m1BasicGraphReading } from "@/lib/examStudy/families/reasoning/m1BasicGraphReading";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "graph-reading-written-teacher",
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

const course = "중1";
const section = "그래프의 이해";
const difficulty = "기본";
const format = "서술형";
const [flat, span] = m1BasicGraphReading.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-flat-water";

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

async function actualReadings(item: ExamStudyDraft, yUnit: string) {
  const rendered = await renderFigureSpec(item.figureSpec, { strict: true });
  if (!rendered.ok) throw new Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const svg = rendered.svg;
  const labels = labelTexts(svg);
  for (const label of ["시간(분)", yUnit, "P", "Q", "R", "S", "0"])
    expect(labels.filter((text) => label === text)).toHaveLength(1);

  const lines = [
    ...svg.matchAll(
      /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"[^>]*>/g,
    ),
  ];
  const grid = lines.filter(([tag]) => tag.includes('stroke-dasharray="1 4"'));
  const xGuides = grid
    .filter(([, x1, , x2]) => x1 === x2)
    .map(([, x]) => Number(x));
  const yGuides = grid
    .filter(([, , y1, , y2]) => y1 === y2)
    .map(([, , y]) => Number(y));
  expect(xGuides.length).toBeGreaterThanOrEqual(5);
  expect(yGuides.length).toBeGreaterThanOrEqual(3);
  expect(
    new Set(xGuides.slice(1).map((x, i) => Math.round(x - xGuides[i]!))).size,
  ).toBe(1);
  expect(
    new Set(yGuides.slice(1).map((y, i) => Math.round(yGuides[i]! - y))).size,
  ).toBe(1);
  for (
    let digit = 1;
    digit <= Math.max(xGuides.length, yGuides.length);
    digit++
  )
    expect(labels.filter((label) => label === String(digit))).toHaveLength(
      Number(digit <= xGuides.length) + Number(digit <= yGuides.length),
    );

  const dots = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)]
    .map(([, x, y]): Point => [Number(x), Number(y)])
    .sort(([a], [b]) => a - b);
  expect(dots).toHaveLength(4);
  // Decode from the SVG edges and tick indices rather than the generator's
  // parameters or coordinates from its spec.
  const path = lines.filter(([tag]) => tag.includes('stroke-width="2.4"'));
  expect(
    path.map(([, x1, y1, x2, y2]) => [
      [Number(x1), Number(y1)],
      [Number(x2), Number(y2)],
    ]),
  ).toEqual(dots.slice(1).map((to, i) => [dots[i], to]));
  const readings = dots.map(([x, y]): Point => [
    xGuides.indexOf(x) + 1,
    yGuides.indexOf(y) + 1,
  ]);
  expect(readings.every(([x, y]) => x > 0 && y > 0)).toBe(true);
  return readings;
}

function checkFlatHeight(item: ExamStudyDraft, points: Point[]) {
  const [p, q, r, s] = points as [Point, Point, Point, Point];
  expect([r[1], s[1]]).toEqual([p[1], p[1]]);
  expect(q[1]).not.toBe(p[1]);
  const interval = /\$(\d+)\$분부터 \$(\d+)\$분까지/.exec(item.answer)!;
  expect(interval.slice(1).map(Number)).toEqual([r[0], s[0]]);
  const counterexample = [
    ...item.answer.matchAll(/\$(\d+)\$분에 \$(\d+)\\,\\mathrm\{m\}\$/g),
  ].map(([, x, y]) => [Number(x), Number(y)]);
  expect(counterexample).toEqual([p, q]);
  // Hiding Q leaves the first interval compatible with either a horizontal
  // join or the plotted excursion. Equal endpoints alone tell neither apart.
  const horizontalJoin = p[1] + ((q[0] - p[0]) * (r[1] - p[1])) / (r[0] - p[0]);
  expect(horizontalJoin).toBe(p[1]);
  expect(horizontalJoin).not.toBe(q[1]);
  // Keeping both endpoints of the second interval but removing the straight
  // connection also admits an intermediate height different from theirs.
  const offLevel = (x: number) => r[1] + (x - r[0]) * (s[0] - x);
  expect([offLevel(r[0]), offLevel(s[0])]).toEqual([r[1], s[1]]);
  expect(offLevel((r[0] + s[0]) / 2)).toBeGreaterThan(r[1]);
  return q[1] > p[1];
}

function checkReportedSpan(item: ExamStudyDraft, points: Point[]) {
  const [, minutes, direction] =
    /간격이 \$(\d+)\$분이고, 그 두 기록을 비교하면 온도가 (높아졌다|낮아졌다)/.exec(
      item.content,
    )!;
  const gap = Number(minutes);
  const sign = direction === "높아졌다" ? 1 : -1;
  const candidates = points.slice(1).map(([x, y], index) => {
    const [t, value] = points[index]!;
    return { t, x, dt: x - t, change: y - value };
  });
  const timeMatches = candidates.filter(({ dt }) => dt === gap);
  const directionMatches = candidates.filter(
    ({ change }) => Math.sign(change) === sign,
  );
  expect(timeMatches).toHaveLength(2);
  expect(directionMatches).toHaveLength(2);
  const both = timeMatches.filter((candidate) =>
    directionMatches.includes(candidate),
  );
  expect(both).toHaveLength(1);
  const [{ t, x, change }] = both;
  const [, start, end, amount, answerDirection] =
    /시각은 \$(\d+)\$분과 \$(\d+)\$분이며 온도가 섭씨 \$(\d+)\$도 (높아졌다|낮아졌다)/.exec(
      item.answer,
    )!;
  expect([start, end, amount].map(Number)).toEqual([t, x, Math.abs(change)]);
  expect(answerDirection).toBe(direction);
  return [sign, candidates.indexOf(both[0]!)].join(",");
}

describe("J10403 basic written graph reading", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const verdicts = new Set<boolean>();
    const directions = new Set<string>();
    for (const family of [flat, span]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        const points = await actualReadings(
          item,
          family === flat ? "높이(m)" : "온도(℃)",
        );
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === flat) verdicts.add(checkFlatHeight(item, points));
        else directions.add(checkReportedSpan(item, points));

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
            content: item.content.replace("그래프", "변화"),
          }).valid,
        ).toBe(false);
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(32);
    }
    expect(verdicts).toEqual(new Set([true, false]));
    expect(directions).toEqual(new Set(["1,0", "-1,0", "1,1", "-1,1"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10403",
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
    expect(new Set(familyIds)).toEqual(new Set([existing, flat.id, span.id]));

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
      [1, "73abd894194d76bd6823c5bd8f1fac1fade984d1942925fd5b98c6f6c0c8e2c0"],
      [18, "55f5828d9ede432b92fbd63f083e633967332ff4fdb0347dc7d60da284482de8"],
      [79, "5b5c05d3ca22f44314aeb57df582ad19c269d80e1764e5ee8fd3d7bd588a61be"],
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
        familyIds: [flat.id, span.id],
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
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "4. 그래프와 비례", section },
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
