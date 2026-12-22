import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { ExamStudyResults } from "@/components/exam-practice/ExamStudyResults";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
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
import { m2BasicParallelogramCriteria } from "@/lib/examStudy/families/reasoning/m2BasicParallelogramCriteria";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "parallelogram-criteria-written-teacher",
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
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const course = "중2";
const section = "평행사변형이 되는 조건";
const difficulty = "기본";
const format = "서술형";
const [centerMovedRod, equalOppositeSidesFromPerimeters] =
  m2BasicParallelogramCriteria.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-c-sufficient";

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

const integers = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

type Point = readonly [number, number];
type Quad = readonly [Point, Point, Point, Point];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const subtract = (u: Point, v: Point): Point => [u[0] - v[0], u[1] - v[1]];
const length = (u: Point, v: Point) => Math.hypot(u[0] - v[0], u[1] - v[1]);
const epsilon = 1e-8;

function sides(quad: Quad) {
  return quad.map((point, i) => subtract(quad[(i + 1) % 4]!, point));
}

function isConvex(quad: Quad) {
  const edges = sides(quad);
  const turns = edges.map((edge, i) => cross(edge, edges[(i + 1) % 4]!));
  return (
    turns.every((turn) => turn > epsilon) ||
    turns.every((turn) => turn < -epsilon)
  );
}

function isParallelogram(quad: Quad) {
  const [ab, bc, cd, da] = sides(quad) as [Point, Point, Point, Point];
  return (
    isConvex(quad) &&
    Math.abs(cross(ab, cd)) < epsilon &&
    Math.abs(cross(bc, da)) < epsilon
  );
}

function checkRods(item: ExamStudyDraft) {
  const [, totalText, leftText] =
    /길이는 차례로 \$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$/.exec(
      item.content,
    )!;
  const total = Number(totalText);
  const left = Number(leftText);
  const right = total - left;
  const translate = (delta: number, c: Point = [2, 4]): Quad => [
    [-2, -4],
    [-left + delta, 0],
    c,
    [right + delta, 0],
  ];
  expect(isConvex(translate(0))).toBe(true);
  expect(isParallelogram(translate(0))).toBe(false);
  // Check the two defining parallelisms directly, rather than reapplying the
  // midpoint test used in the student's explanation.
  const shifts = integers(-total, total).filter((delta) =>
    isParallelogram(translate(delta)),
  );
  expect(shifts).toHaveLength(1);
  const delta = shifts[0]!;
  const [, e, , f] = translate(delta);
  expect(length(e, f)).toBe(total);
  const toward = delta > 0 ? "D" : "B";
  expect(item.answer).toContain(
    `처음 $\\mathrm{${toward}}$ 쪽으로 $${Math.abs(delta)}\\,\\mathrm{cm}$`,
  );
  expect(item.solution).toContain(`\\overline{\\mathrm{EO}}`);
  expect(item.solution).toContain(`\\overline{\\mathrm{OF}}`);

  // If the non-sliding rod is not bisected, centering the moving rod fails
  // even when both rods still cross in their interiors and the shape stays convex.
  const otherCenters = integers(-total, total).filter((move) =>
    isParallelogram(translate(move, [4, 8])),
  );
  expect(isConvex(translate(delta, [4, 8]))).toBe(true);
  expect(otherCenters).toEqual([]);
  // Without the freedom to choose direction, taking the same step the
  // other way does not fix the opposite-side directions.
  expect(isConvex(translate(-Math.sign(delta)))).toBe(true);
  expect(isParallelogram(translate(-delta))).toBe(false);

  const points = item.figureSpec?.points as unknown as {
    A: Point;
    B: Point;
    C: Point;
    D: Point;
    O: { x: number; y: number; dot: boolean };
  };
  expect(item.figureSpec?.version).toBe(2);
  expect(points.O).toEqual({ x: 0, y: 0, dot: true });
  expect(isConvex([points.A, points.B, points.C, points.D])).toBe(true);
  expect(points.A.map((value, i) => value + points.C[i]!)).toEqual([0, 0]);
  expect(points.B[1]).toBe(0);
  expect(points.D[1]).toBe(0);
  expect(points.B[0]).toBeLessThan(0);
  expect(points.D[0]).toBeGreaterThan(0);
  expect(-points.B[0] > points.D[0]).toBe(left > right);
  return Math.sign(delta);
}

function belowOrAboveBase(
  toA: number,
  toC: number,
  base: number,
  sign: number,
): Point {
  const along = (toA * toA + base * base - toC * toC) / (2 * base);
  return [along, sign * Math.sqrt(toA * toA - along * along)];
}

function checkPerimeters(item: ExamStudyDraft) {
  const [perimeter, a, diagonal] = [
    ...item.content.matchAll(/(\d+)\\,\\mathrm\{cm\}/g),
  ].map(([, value]) => Number(value)) as [number, number, number];
  const possibilities = integers(1, perimeter).filter(
    (b) =>
      a + b + diagonal === perimeter &&
      a + b > diagonal &&
      a + diagonal > b &&
      b + diagonal > a,
  );
  expect(possibilities).toHaveLength(1);
  const b = possibilities[0]!;
  const A: Point = [0, 0];
  const C: Point = [diagonal, 0];
  const B = belowOrAboveBase(a, b, diagonal, 1);
  const D = belowOrAboveBase(b, a, diagonal, -1);
  // Reconstruct the two triangles from their possible side lengths and
  // validate the cyclic polygon by independent cross products.
  expect(length(A, B)).toBeCloseTo(a, 8);
  expect(length(B, C)).toBeCloseTo(b, 8);
  expect(length(A, D)).toBeCloseTo(b, 8);
  expect(length(D, C)).toBeCloseTo(a, 8);
  expect(isParallelogram([A, B, C, D])).toBe(true);
  expect(item.answer).toContain(
    `\\overline{\\mathrm{BC}}=\\overline{\\mathrm{DA}}=${b}\\,\\mathrm{cm}`,
  );

  // Without equal perimeters, hold the known opposite sides and diagonal
  // fixed and increase the unknown side of the second triangle alone.
  const differentPerimeter = belowOrAboveBase(b + 0.5, a, diagonal, -1);
  expect(isConvex([A, B, C, differentPerimeter])).toBe(true);
  expect(length(C, differentPerimeter)).toBeCloseTo(a, 8);
  expect(isParallelogram([A, B, C, differentPerimeter])).toBe(false);
  // Without the given pair, reflect B in AC. The perimeters stay equal,
  // but the equal sides are adjacent, not opposite.
  const kiteD: Point = [B[0], -B[1]];
  expect(isConvex([A, B, C, kiteD])).toBe(true);
  expect(length(A, kiteD) + length(kiteD, C) + diagonal).toBeCloseTo(
    perimeter,
    8,
  );
  expect(length(kiteD, C)).not.toBeCloseTo(a, 8);
  expect(isParallelogram([A, B, C, kiteD])).toBe(false);
  expect(item.figureSpec).toBeNull();
}

function checkRodSvg(svg: SVGSVGElement) {
  const lines = [...svg.querySelectorAll("line")];
  expect(lines).toHaveLength(6);
  expect(
    lines.filter((line) => line.hasAttribute("stroke-dasharray")),
  ).toHaveLength(4);
  const [ac, bd] = lines.filter(
    (line) => !line.hasAttribute("stroke-dasharray"),
  );
  const dot = svg.querySelector("circle")!;
  const position = (node: Element, x: string, y: string): Point => [
    Number(node.getAttribute(x)),
    Number(node.getAttribute(y)),
  ];
  const center = position(dot, "cx", "cy");
  const pointA = position(ac!, "x1", "y1");
  const pointC = position(ac!, "x2", "y2");
  const pointB = position(bd!, "x1", "y1");
  const pointD = position(bd!, "x2", "y2");
  expect(pointA[0] + pointC[0]).toBeCloseTo(center[0] * 2, 3);
  expect(pointA[1] + pointC[1]).toBeCloseTo(center[1] * 2, 3);
  expect(pointB[1]).toBe(center[1]);
  expect(pointD[1]).toBe(center[1]);
  expect(pointB[0]).toBeLessThan(center[0]);
  expect(pointD[0]).toBeGreaterThan(center[0]);
  for (const [name, point] of Object.entries({
    A: pointA,
    B: pointB,
    C: pointC,
    D: pointD,
    O: center,
  })) {
    const label = svg.querySelector(`g[data-label="${name}"]`)!;
    expect(position(label, "data-px", "data-py")).toEqual(point);
    const glyphCode = name.charCodeAt(0).toString(16).toUpperCase();
    expect(label.querySelector(`path[data-c="${glyphCode}"]`)).toBeTruthy();
  }
}

describe("J20506 basic written parallelogram criteria", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const moveDirections = new Set<number>();
    for (const family of [centerMovedRod, equalOppositeSidesFromPerimeters]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === centerMovedRod) moveDirections.add(checkRods(item));
        else checkPerimeters(item);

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
        for (const name of ["AC", "BD", "BO", "EF", "AB", "BC", "CD", "DA"]) {
          for (const [, notation] of (
            item.content +
            item.solution +
            item.answer
          ).matchAll(/\$([^$]+)\$/g)) {
            if (notation!.includes(`{${name}}`)) {
              expect(notation).toContain(
                String.raw`\overline{\mathrm{${name}}}`,
              );
            }
          }
        }
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(moveDirections).toEqual(new Set([-1, 1]));
  }, 60_000);

  it("strictly renders both schematic branches with the original point order", async () => {
    for (const variant of [0, 2]) {
      const item = centerMovedRod.generate(0, variant);
      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw Error(rendered.error);
      const doc = new DOMParser().parseFromString(
        rendered.svg,
        "image/svg+xml",
      );
      checkRodSvg(doc.documentElement as unknown as SVGSVGElement);
      expect(rendered.droppedDimensions).toBeUndefined();
    }
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20506",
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
      new Set([
        existing,
        centerMovedRod.id,
        equalOppositeSidesFromPerimeters.id,
      ]),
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
      [1, "2b233a1fd9a52702c110c0c730f527c35cbb1f6ea194aae01cecc25497f405fb"],
      [18, "dc5e06f5cdf6b9c9f70f47e518689eca9fa7450e662f3430cb2ba8c7f4bacc4d"],
      [79, "62344c7f1979a50d29bf4fc3a02a1a3e05d3927f88d65a0fd174d8eedeb29c2c"],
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
        familyIds: [centerMovedRod.id, equalOppositeSidesFromPerimeters.id],
        seed: 18,
        count: 2,
        maxPerFamily: 1,
      }),
    );
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    const { container, getByRole } = render(
      <ExamStudyResults
        result={result}
        busy={false}
        onRegenerate={() => {}}
        onOutput={() => {}}
      />,
    );
    expect(getByRole("heading", { name: "만든 연습 2문항" })).toBeTruthy();
    for (const item of result.questions) {
      const card = getByRole("heading", { name: item.title }).closest("li")!;
      const answerPanel = within(card)
        .getByText("정답·풀이 보기")
        .closest("details")!;
      expect(answerPanel.open).toBe(false);
      expect(card.querySelector("math")).toBeTruthy();
      expect(card.querySelector("math mover")).toBeTruthy();
      const diagram = card.querySelector<SVGSVGElement>(
        "[data-figure-svg] svg",
      );
      if (item.familyId === centerMovedRod.id) {
        expect(diagram).toBeTruthy();
        checkRodSvg(diagram!);
      } else expect(diagram).toBeNull();
      fireEvent.click(within(card).getByText("정답·풀이 보기"));
      expect(answerPanel.open).toBe(true);
      expect(within(card).getByText("채점 기준 · 총 5점")).toBeTruthy();
      expect(answerPanel.querySelectorAll("math").length).toBeGreaterThan(4);
      const printable = studyProblem(item);
      expect(printable.nativeDescriptive?.modelAnswer).toBe(item.solution);
      expect(printable.nativeDescriptive?.requirements[0]?.text).toBe(
        item.content,
      );
      expect(printable.nativeDescriptive?.rubric).toEqual(item.rubric);
    }
    expect(container.querySelector(".katex-error")).toBeNull();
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
    expect(first.filter((row) => row.figureSvg)).toHaveLength(1);
    expect(() =>
      prepareReasoningAdoption(adoption, {
        ...result,
        questions: result.questions.map((item) => ({
          ...item,
          figureSvg: "<svg/>",
        })),
      }),
    ).toThrow("그림");
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "5. 도형의 성질", section },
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
  }, 100_000);
});
