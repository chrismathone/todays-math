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
import { m3BasicCircleTangent } from "@/lib/examStudy/families/reasoning/m3BasicCircleTangent";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "circle-tangent-written-teacher",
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
const section = "원의 접선";
const difficulty = "기본";
const format = "서술형";
const [testLine, locateContact] = m3BasicCircleTangent.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-access-tangent-angle";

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

function distance(a: Point, b: Point) {
  return Math.hypot(...subtract(a, b));
}

function lineDistance(o: Point, a: Point, b: Point) {
  return Math.abs(cross(subtract(b, a), subtract(o, a))) / distance(a, b);
}

function projection(o: Point, a: Point, b: Point): Point {
  const direction = subtract(b, a);
  const t = dot(subtract(o, a), direction) / dot(direction, direction);
  return [a[0] + t * direction[0], a[1] + t * direction[1]];
}

async function measureFigure(item: ExamStudyDraft, isLineTest: boolean) {
  if (!item.figureSpec) throw Error("Expected a diagram");
  const rendered = await renderFigureSpec(item.figureSpec, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const labels = isLineTest ? ["O", "P", "T"] : ["A", "B", "C", "O", "P"];
  expect(labelTexts(rendered.svg).sort()).toEqual(labels);

  const [rim, ...markers] = [
    ...rendered.svg.matchAll(
      /<circle\b[^>]*\bcx="([^"]+)"\s+cy="([^"]+)"\s+r="([^"]+)"/g,
    ),
  ].map((match) => match.slice(1).map(Number));
  const [ox, oy, radius] = rim!;
  const point = (name: string): Point => {
    const marker = markers[labels.indexOf(name)];
    if (!marker) throw Error("Expected point " + name);
    return [marker[0]!, marker[1]!];
  };
  expect(markers).toHaveLength(labels.length);
  expect(point("O")).toEqual([ox, oy]);
  const lines = [
    ...rendered.svg.matchAll(
      /<line\b[^>]*\bx1="([^"]+)"\s+y1="([^"]+)"\s+x2="([^"]+)"\s+y2="([^"]+)"/g,
    ),
  ].map((match) => match.slice(1).map(Number).join(","));
  const required = isLineTest ? ["OP", "OT", "TP"] : ["PA", "PC"];
  expect(lines.sort()).toEqual(
    required.map(([a, b]) => [...point(a!), ...point(b!)].join(",")).sort(),
  );
  return { o: point("O"), p: point("P"), point, radius: radius! };
}

type Diagram = Awaited<ReturnType<typeof measureFigure>>;

function printedLengths(content: string) {
  const [first, second, third] = [...content.matchAll(/=(\d+)\$/g)].map(
    ([, n]) => Number(n),
  );
  return [first!, second!, third!] as const;
}

function checkLine(item: ExamStudyDraft, { o, p, point, radius }: Diagram) {
  const t = point("T");
  const [ot, tp, op] = printedLengths(item.content);
  const scale = radius / ot;
  expect(distance(o, t)).toBeCloseTo(radius, 2);
  expect(distance(t, p) / scale).toBeCloseTo(tp, 2);
  expect(distance(o, p) / scale).toBeCloseTo(op, 2);
  expect(distance(o, p)).toBeGreaterThan(radius);

  const centerToLine = lineDistance(o, t, p);
  const tangent = Math.abs(centerToLine - radius) < 0.005;
  expect(item.answer).toContain(tangent ? "원에 접한다" : "원에 접하지 않는다");
  if (tangent) {
    expect(distance(projection(o, t, p), t)).toBeCloseTo(0, 2);
  } else {
    // The other root of the line–circle intersection is strictly within TP.
    const direction = subtract(p, t);
    const parameter =
      (-2 * dot(subtract(t, o), direction)) / dot(direction, direction);
    expect(parameter).toBeGreaterThan(0);
    expect(parameter).toBeLessThan(1);
    const crossing: Point = [
      t[0] + parameter * direction[0],
      t[1] + parameter * direction[1],
    ];
    expect(distance(o, crossing)).toBeCloseTo(radius, 2);
  }

  // Dropping OP allows an alternative P with the same TP and OT.
  const center: Point = [0, 0];
  const fixedContact: Point = [ot, 0];
  const vertical: Point = [ot, tp];
  const slanted: Point = [ot + tp * 0.6, tp * 0.8];
  expect(distance(fixedContact, vertical)).toBeCloseTo(tp, 10);
  expect(distance(fixedContact, slanted)).toBeCloseTo(tp, 10);
  expect(lineDistance(center, fixedContact, vertical)).toBeCloseTo(ot, 10);
  expect(lineDistance(center, fixedContact, slanted)).toBeLessThan(ot);
  // Dropping TP allows an alternative P on the same circle centered at O.
  const rightChoice: Point = [ot, Math.sqrt(op ** 2 - ot ** 2)];
  const obliqueChoice: Point = [0, op];
  expect(distance(center, rightChoice)).toBeCloseTo(op, 10);
  expect(distance(center, obliqueChoice)).toBeCloseTo(op, 10);
  expect(lineDistance(center, fixedContact, rightChoice)).toBeCloseTo(ot, 10);
  expect(lineDistance(center, fixedContact, obliqueChoice)).toBeLessThan(ot);
  // Perpendicularity alone misses contact if T is not on the circle.
  expect(lineDistance(center, fixedContact, vertical)).toBeGreaterThan(ot / 2);
  return tangent;
}

function checkCandidates(
  item: ExamStudyDraft,
  { o, p, point, radius }: Diagram,
) {
  const a = point("A");
  const b = point("B");
  const c = point("C");
  const [pa, pb, bc] = printedLengths(item.content);
  const scale = distance(p, a) / pa;
  expect(distance(o, p)).toBeGreaterThan(radius);
  expect(distance(o, a)).toBeCloseTo(radius, 2);
  expect(lineDistance(o, p, a)).toBeCloseTo(radius, 2);
  expect(lineDistance(o, p, c)).toBeCloseTo(radius, 2);
  expect(lineDistance(b, p, c)).toBeCloseTo(0, 2);
  expect(distance(p, b) / scale).toBeCloseTo(pb, 2);
  expect(distance(b, c) / scale).toBeCloseTo(bc, 2);
  expect(distance(p, c)).toBeCloseTo(distance(p, b) + distance(b, c), 2);

  const actualContact = projection(o, p, c);
  expect(distance(p, actualContact) / scale).toBeCloseTo(pa, 2);
  expect(dot(subtract(actualContact, p), subtract(b, p))).toBeGreaterThan(0);
  const candidates = [
    ["B", b],
    ["C", c],
  ] as const;
  const matches = candidates.filter(
    ([, candidate]) => distance(actualContact, candidate) < 0.005,
  );
  expect(matches.length).toBeLessThanOrEqual(1);
  const name = matches.at(0)?.[0] ?? "none";
  expect(item.answer).toContain(
    name === "none"
      ? "모두 다른 접선의 접점이 아니다"
      : String.raw`접점은 $\mathrm{${name}}$`,
  );
  if (name === "none") {
    expect(distance(p, b)).toBeLessThan(distance(p, actualContact));
    expect(distance(p, actualContact)).toBeLessThan(distance(p, c));
  }

  // With PA unrecorded, the unseen contact is compatible with either
  // marked position on the same ray and the same two ruler readings.
  const start: Point = [0, 0];
  const near: Point = [pb, 0];
  const far: Point = [pb + bc, 0];
  expect(distance(start, near)).toBe(pb);
  expect(distance(near, far)).toBe(bc);
  expect(distance(projection([near[0], 2], start, far), near)).toBeCloseTo(
    0,
    10,
  );
  expect(distance(projection([far[0], 2], start, far), far)).toBeCloseTo(0, 10);
  // Without the ray condition the center can be on the opposite side of
  // the perpendicular through P, preserving the length of each tangent.
  const mirror = (position: Point): Point => {
    const alongRay = subtract(projection(position, p, c), p);
    return [position[0] - 2 * alongRay[0], position[1] - 2 * alongRay[1]];
  };
  const oppositeCenter = mirror(o);
  const oppositeA = mirror(a);
  const oppositeContact = projection(oppositeCenter, p, c);
  expect(distance(p, oppositeA)).toBeCloseTo(distance(p, a), 2);
  expect(lineDistance(oppositeCenter, p, oppositeA)).toBeCloseTo(radius, 2);
  expect(lineDistance(oppositeCenter, p, c)).toBeCloseTo(radius, 2);
  expect(dot(subtract(oppositeContact, p), subtract(b, p))).toBeLessThan(0);
  // Dropping order keeps PB and BC but permits C on the other side of B.
  const movedC: Point = [pb - bc, 0];
  expect(distance(near, movedC)).toBe(bc);
  expect(distance(start, movedC)).not.toBe(distance(start, far));
  if (name === "C") expect(distance(start, movedC)).not.toBe(pa);
  // Without BC, whenever B is short of contact, C can be placed at
  // or beyond contact with no change to P, B, the circle, or PA.
  if (pb < pa) {
    expect(distance(start, [pa, 0])).toBe(pa);
    expect(distance(start, [pa + 1, 0])).not.toBe(pa);
    expect(pb).toBeLessThan(pa);
  }
  return name;
}

describe("J30602 basic written circle tangents", () => {
  it("independently checks 68 cases, condition removal, and marking criteria", async () => {
    const verdicts = new Set<boolean>();
    const contacts = new Set<string>();
    for (const family of [testLine, locateContact]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = family === testLine ? 32 : 36;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        const isLineTest = family === testLine;
        const geometry = await measureFigure(item, isLineTest);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (isLineTest) verdicts.add(checkLine(item, geometry));
        else contacts.add(checkCandidates(item, geometry));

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
            content: item.content.replace(/=(\d+)\$/, "=0$"),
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
    expect(verdicts).toEqual(new Set([true, false]));
    expect(contacts).toEqual(new Set(["B", "C", "none"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30602",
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
      new Set([existing, testLine.id, locateContact.id]),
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
      [1, "03348b7613d0190d8e3d004ea8ae6e390b742a2f14bf148804497424c25a410f"],
      [18, "6d7d303d1eb5292276e360f870d4ef8988cce8d310e4cb5f37bbd79c6291f3c5"],
      [79, "746b18185d30a62ea278b1eab3e81991ad4aeb9776c3be5d482a64ae18a9a28f"],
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
        familyIds: [testLine.id, locateContact.id],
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
