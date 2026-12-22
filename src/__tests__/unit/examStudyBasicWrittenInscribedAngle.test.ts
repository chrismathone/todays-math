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
import { m3BasicInscribedAngle } from "@/lib/examStudy/families/reasoning/m3BasicInscribedAngle";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "inscribed-angle-written-teacher",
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
const section = "원주각";
const difficulty = "기본";
const format = "서술형";
const [diameter, bisector] = m3BasicInscribedAngle.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-radius-exterior";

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

function subtract([ax, ay]: Point, [bx, by]: Point): Point {
  return [ax - bx, ay - by];
}

function cross([ax, ay]: Point, [bx, by]: Point) {
  return ax * by - ay * bx;
}

function dot([ax, ay]: Point, [bx, by]: Point) {
  return ax * bx + ay * by;
}

function angleAt(vertex: Point, a: Point, b: Point) {
  const u = subtract(a, vertex);
  const v = subtract(b, vertex);
  return (Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180) / Math.PI;
}

function distanceToChord(center: Point, a: Point, b: Point) {
  const chord = subtract(b, a);
  return Math.abs(cross(chord, subtract(center, a))) / Math.hypot(...chord);
}

function unitCirclePoint(degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

async function measureFigure(item: ExamStudyDraft, hasCenterLabel: boolean) {
  const figure = item.figureSpec;
  if (!figure) throw Error("Expected a diagram");
  const rendered = await renderFigureSpec(figure, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const labels = hasCenterLabel
    ? ["A", "B", "C", "O", "P"]
    : ["A", "B", "C", "P"];
  expect(labelTexts(rendered.svg).sort()).toEqual(labels);
  const svgCircles = [
    ...rendered.svg.matchAll(
      /<circle\b[^>]*\bcx="([^"]+)"\s+cy="([^"]+)"\s+r="([^"]+)"/g,
    ),
  ];
  expect(svgCircles).toHaveLength(labels.length + 1);
  const [[centerX, centerY, radius], ...markers] = svgCircles.map((match) =>
    match.slice(1).map(Number),
  );
  const center: Point = [centerX!, centerY!];
  const point = (name: string): Point => {
    const [x, y] = markers[labels.indexOf(name)]!;
    return [x!, y!];
  };
  const a = point("A");
  const b = point("B");
  const c = point("C");
  const p = point("P");
  if (hasCenterLabel) expect(point("O")).toEqual(center);
  for (const vertex of [a, b, c, p])
    expect(Math.hypot(...subtract(vertex, center))).toBeCloseTo(radius!, 2);

  const bearing = ([x, y]: Point) => Math.atan2(-y, x);
  const sweep = (from: Point, to: Point) => {
    const difference =
      bearing(subtract(to, center)) - bearing(subtract(from, center));
    return (difference + 2 * Math.PI) % (2 * Math.PI);
  };
  expect(sweep(a, b)).toBeGreaterThan(0);
  expect(sweep(a, b)).toBeLessThan(sweep(a, c));
  expect(sweep(a, c)).toBeLessThan(sweep(a, p));
  const lines = [
    ...rendered.svg.matchAll(
      /<line\b[^>]*\bx1="([^"]+)"\s+y1="([^"]+)"\s+x2="([^"]+)"\s+y2="([^"]+)"/g,
    ),
  ].map((line) => line.slice(1).map(Number));
  const expected = hasCenterLabel
    ? [
        [a, b],
        [b, c],
      ]
    : [[a, c]];
  expected.push([p, a], [p, b], [p, c]);
  expect(lines.map((line) => line.join(",")).sort()).toEqual(
    expected.map((line) => line.flat().join(",")).sort(),
  );
  return {
    center,
    a,
    b,
    c,
    p,
    onMinorArcs: sweep(a, b) < Math.PI && sweep(b, c) < Math.PI,
  };
}

type Diagram = Awaited<ReturnType<typeof measureFigure>>;

function promptedAngles(content: string) {
  return [...content.matchAll(/=(\d+)\^\{\\circ\}\$/g)].map(([, n]) =>
    Number(n),
  );
}

function checkDiameter(item: ExamStudyDraft, { center, a, b, c, p }: Diagram) {
  const [first, second] = promptedAngles(item.content) as [number, number];
  expect(angleAt(p, a, b)).toBeCloseTo(first, 2);
  expect(angleAt(p, b, c)).toBeCloseTo(second, 2);
  const angle = Math.round(angleAt(p, a, c));
  const isDiameter = distanceToChord(center, a, c) < 0.01;
  expect(item.answer).toContain(
    String.raw`\angle\mathrm{APC}=${angle}^{\circ}`,
  );
  expect(item.answer).toContain(
    isDiameter ? "는 지름이다." : "는 지름이 아니다.",
  );

  // With either measure removed, complete the other arc to a semicircle
  // or to an arc 20 degrees shorter. Both keep the cyclic order.
  for (const keepFirst of [true, false]) {
    for (const remainingSweep of [160, 180]) {
      const start = unitCirclePoint(30);
      const middle = unitCirclePoint(
        30 + (keepFirst ? 2 * first : remainingSweep - 2 * second),
      );
      const end = unitCirclePoint(30 + remainingSweep);
      const viewer = unitCirclePoint(0);
      expect(
        keepFirst
          ? angleAt(viewer, start, middle)
          : angleAt(viewer, middle, end),
      ).toBeCloseTo(keepFirst ? first : second, 9);
      expect(distanceToChord([0, 0], start, end) < 1e-8).toBe(
        remainingSweep === 180,
      );
    }
  }
  // The same measures work with both rays on the same side of PB
  // when cyclic order is dropped.
  const sameSideViewer = unitCirclePoint(0);
  const sameSideA = unitCirclePoint(180 - 2 * first);
  const sameSideB = unitCirclePoint(180);
  const sameSideC = unitCirclePoint(180 - 2 * second);
  expect(angleAt(sameSideViewer, sameSideA, sameSideB)).toBeCloseTo(first, 9);
  expect(angleAt(sameSideViewer, sameSideB, sameSideC)).toBeCloseTo(second, 9);
  expect(angleAt(sameSideViewer, sameSideA, sameSideC)).not.toBeCloseTo(
    angle,
    9,
  );
  return angle;
}

function checkBisector(
  item: ExamStudyDraft,
  { center, a, b, c, p, onMinorArcs }: Diagram,
) {
  const [givenAngle] = promptedAngles(item.content) as [number];
  expect(onMinorArcs).toBe(true);
  const left = angleAt(p, a, b);
  const right = angleAt(p, b, c);
  expect(left).toBeCloseTo(givenAngle, 2);
  expect(angleAt(p, a, c)).toBeCloseTo(left + right, 2);
  const equallyDistant =
    Math.abs(distanceToChord(center, a, b) - distanceToChord(center, b, c)) <
    0.01;
  expect(equallyDistant).toBe(item.content.includes("까지의 거리는 서로 같다"));
  expect(Math.abs(left - right) < 0.01).toBe(equallyDistant);
  expect(item.answer).toContain(
    equallyDistant ? "이등분하고" : "이등분하지 않는다",
  );
  if (equallyDistant)
    expect(item.answer).toContain(
      String.raw`\angle\mathrm{BPC}=${Math.round(right)}^{\circ}`,
    );

  // With the distance condition removed, the same A, B, P and first
  // angle admit both an equal-distance C and an unequal-distance C.
  const start = unitCirclePoint(40);
  const middle = unitCirclePoint(40 + 2 * givenAngle);
  const viewer = unitCirclePoint(0);
  const equalEnd = unitCirclePoint(40 + 4 * givenAngle);
  const unequalEnd = unitCirclePoint(64 + 4 * givenAngle);
  expect(angleAt(viewer, start, middle)).toBeCloseTo(givenAngle, 9);
  expect(angleAt(viewer, middle, equalEnd)).toBeCloseTo(givenAngle, 9);
  expect(angleAt(viewer, middle, unequalEnd)).not.toBeCloseTo(givenAngle, 9);
  expect(distanceToChord([0, 0], start, middle)).toBeCloseTo(
    distanceToChord([0, 0], middle, equalEnd),
    9,
  );
  expect(distanceToChord([0, 0], start, middle)).not.toBeCloseTo(
    distanceToChord([0, 0], middle, unequalEnd),
    9,
  );
  // Without the cyclic order, P can move into the short arc BC. The
  // distances and APB are unchanged, but BPC sees the long arc instead.
  const viewerOnBC = unitCirclePoint(40 + 3 * givenAngle);
  expect(angleAt(viewerOnBC, start, middle)).toBeCloseTo(givenAngle, 9);
  expect(angleAt(viewerOnBC, middle, equalEnd)).toBeCloseTo(
    180 - givenAngle,
    9,
  );
  // The actual angle measure is necessary for the requested numerical
  // answer in the equal-distance branch.
  const alternateMiddle = unitCirclePoint(42 + 2 * givenAngle);
  const alternateEnd = unitCirclePoint(44 + 4 * givenAngle);
  expect(distanceToChord([0, 0], start, alternateMiddle)).toBeCloseTo(
    distanceToChord([0, 0], alternateMiddle, alternateEnd),
    9,
  );
  expect(angleAt(viewer, alternateMiddle, alternateEnd)).not.toBeCloseTo(
    givenAngle,
    9,
  );
  return equallyDistant;
}

describe("J30603 basic written inscribed angles", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const verdicts = new Set<number>();
    const directions = new Set<boolean>();
    for (const family of [diameter, bisector]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        const geometry = await measureFigure(item, family === bisector);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === diameter) verdicts.add(checkDiameter(item, geometry));
        else directions.add(checkBisector(item, geometry));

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
        expect(item.content).toMatch(/\\overline\{\\mathrm\{/);
        expect(
          family.verify({ ...item, solution: item.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...item,
            content: item.content.replace("이 순서로", "어느 순서로든"),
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
    expect(verdicts).toEqual(new Set([80, 90, 100]));
    expect(directions).toEqual(new Set([true, false]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30603",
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
      new Set([existing, diameter.id, bisector.id]),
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
      [1, "feeaf92b1043490229ec1f4b41f4c4b603c7f8c1b3ea9389133138b558c0c0b5"],
      [18, "02443f9d89f5f94c33ac4223095af588d6ae36c9fd636c8cc741e6e2ee93a9b2"],
      [79, "4ce058d69ad1752176a97524c05dfefd54331cb7178e9d8ade86230b4fc978c7"],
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
        familyIds: [diameter.id, bisector.id],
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
        unit: { grade: course, chapter: "6. 원의 성질", section },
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
