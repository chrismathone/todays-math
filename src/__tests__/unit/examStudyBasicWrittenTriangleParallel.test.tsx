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
import { m2BasicTriangleParallel } from "@/lib/examStudy/families/reasoning/m2BasicTriangleParallel";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "triangle-parallel-written-teacher",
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
const section = "삼각형에서 평행선 사이의 선분의 길이의 비";
const difficulty = "기본";
const format = "서술형";
const [compareMovesOnBothSides, inferGapsFromRecordedLengths] =
  m2BasicTriangleParallel.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-parallel-angles";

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

type Point = readonly [number, number];
const subtract = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const distance = (u: Point, v: Point) => Math.hypot(...subtract(u, v));
const between = (start: Point, end: Point, portion: number): Point => [
  start[0] + portion * (end[0] - start[0]),
  start[1] + portion * (end[1] - start[1]),
];

function givens(item: ExamStudyDraft) {
  return [
    ...item.content.matchAll(/\\overline\{\\mathrm\{[A-Z]{2}\}\}=(\d+)\$/g),
  ].map(([, value]) => Number(value));
}

function checkMoves(item: ExamStudyDraft) {
  const [left, right, moveLeft, moveRight] = givens(item) as [
    number,
    number,
    number,
    number,
  ];
  const A: Point = [0, 0];
  const B: Point = [left, 0];

  const found = new Set<number>();
  for (const [start, cosine, sine] of [
    [1 / 4, 0, 1],
    [2 / 5, -3 / 5, 4 / 5],
  ] as const) {
    const C: Point = [cosine * right, sine * right];
    const D = between(A, B, start);
    const E = between(A, C, start);
    const F: Point = [D[0] + moveLeft, 0];
    const G: Point = [E[0] + cosine * moveRight, E[1] + sine * moveRight];
    expect(cross(subtract(B, A), subtract(C, A))).toBeGreaterThan(0);
    expect(cross(subtract(E, D), subtract(C, B))).toBeCloseTo(0, 8);
    expect(distance(F, D)).toBeCloseTo(moveLeft, 8);
    expect(distance(G, E)).toBeCloseTo(moveRight, 8);
    expect(distance(A, F)).toBeLessThan(left);
    expect(distance(A, G)).toBeLessThan(right);
    const parallelResidual = cross(subtract(G, F), subtract(C, B));
    const result =
      Math.abs(parallelResidual) < 1e-8 ? 0 : -Math.sign(parallelResidual);
    found.add(result);

    // If the original segment is not known to be parallel, we can
    // keep both journeys and move the two endpoints of the right
    // journey together to alter the final parallel judgment.
    const repairedRatio = start + moveLeft / left - moveRight / right;
    const alternativeRatio =
      result === 0 ? repairedRatio + 1 / 12 : repairedRatio;
    const oldRight = between(A, C, alternativeRatio);
    const newRight: Point = [
      oldRight[0] + cosine * moveRight,
      oldRight[1] + sine * moveRight,
    ];
    expect(alternativeRatio).toBeGreaterThan(0);
    expect(distance(A, newRight)).toBeLessThan(right);
    expect(distance(oldRight, newRight)).toBeCloseTo(moveRight, 8);
    const alternativeResidual = cross(subtract(newRight, F), subtract(C, B));
    expect(Math.abs(alternativeResidual) < 1e-8).toBe(result !== 0);

    // At the later starting position either move can go toward A.
    // Reversing the larger move changes the order while preserving
    // both move lengths and the originally parallel segment.
    if (start === 2 / 5) {
      const reversedF: Point = [D[0] - moveLeft, 0];
      const reversedG: Point = [
        E[0] - cosine * moveRight,
        E[1] - sine * moveRight,
      ];
      expect(reversedF[0]).toBeGreaterThan(0);
      expect(reversedG[1]).toBeGreaterThan(0);
      const reverseOne =
        result >= 0
          ? cross(subtract(G, reversedF), subtract(C, B))
          : cross(subtract(reversedG, F), subtract(C, B));
      expect(-Math.sign(reverseOne)).not.toBe(result);
    }
  }
  expect(found.size).toBe(1);
  const value = [...found][0]!;
  const sign = value === 0 ? "=" : value < 0 ? "<" : ">";
  expect(item.answer).toContain(
    String.raw`{\overline{\mathrm{AB}}}${sign}\frac{\overline{\mathrm{AG}}}`,
  );
  expect(item.answer).toContain(value === 0 ? "평행하다." : "평행하지 않다.");
  expect(item.figureSpec).toBeNull();
  return value;
}

function checkRecordedBars(item: ExamStudyDraft) {
  const [, writtenTop, writtenMid, writtenBase] =
    /차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\./
      .exec(item.content)!
      .map(Number);
  const { A, B, C, D, E, F, G } = item.figureSpec!.points as Record<
    "A" | "B" | "C" | "D" | "E" | "F" | "G",
    Point
  >;
  const alongBase = subtract(C, B);
  expect(cross(subtract(B, A), subtract(C, A))).not.toBe(0);
  expect(cross(subtract(D, A), subtract(B, A))).toBe(0);
  expect(cross(subtract(F, A), subtract(B, A))).toBe(0);
  expect(cross(subtract(E, A), subtract(C, A))).toBe(0);
  expect(cross(subtract(G, A), subtract(C, A))).toBe(0);
  expect(A[1]).toBeLessThan(D[1]);
  expect(D[1]).toBeLessThan(F[1]);
  expect(F[1]).toBeLessThan(B[1]);
  expect(cross(subtract(E, D), alongBase)).toBe(0);
  expect(cross(subtract(G, F), alongBase)).toBe(0);
  const ratio = distance(D, F) / distance(F, B);
  const figureScale = distance(B, C) / (writtenBase! - 3);
  const shownWidths = [distance(D, E), distance(F, G), distance(B, C)];
  expect(shownWidths.map((length) => length / figureScale + 3)).toEqual([
    writtenTop,
    writtenMid,
    writtenBase,
  ]);
  expect(item.answer).toContain(
    ratio < 1
      ? String.raw`\overline{\mathrm{DF}}:\overline{\mathrm{FB}}=1:2`
      : String.raw`\overline{\mathrm{DF}}:\overline{\mathrm{FB}}=2:1`,
  );
  expect(Math.min(ratio, 1 / ratio)).toBeCloseTo(0.5, 10);

  // A different excess for the middle reading allows moving the whole
  // parallel segment without changing any of the three recorded values.
  const shiftedF = between(F, D, 1 / 8);
  const shiftedG = between(G, E, 1 / 8);
  const changedExcess =
    writtenMid! - distance(shiftedF, shiftedG) / figureScale;
  expect(changedExcess).toBeGreaterThan(3);
  expect(cross(subtract(shiftedG, shiftedF), alongBase)).toBe(0);
  expect(distance(D, shiftedF) / distance(shiftedF, B)).not.toBeCloseTo(
    ratio,
    8,
  );

  // Keep the recorded correction and all three lengths, but let the
  // middle segment tilt. Its right endpoint is found on EC by distance
  // from the new left endpoint, independently of any ratio formula.
  const target = distance(F, G);
  expect(distance(shiftedF, E)).toBeLessThan(target);
  expect(distance(shiftedF, C)).toBeGreaterThan(target);
  let lo = 0;
  let hi = 1;
  for (let iteration = 0; iteration < 42; iteration += 1) {
    const mid = (lo + hi) / 2;
    if (distance(shiftedF, between(E, C, mid)) < target) lo = mid;
    else hi = mid;
  }
  const tiltedG = between(E, C, (lo + hi) / 2);
  expect(distance(shiftedF, tiltedG)).toBeCloseTo(target, 7);
  expect(cross(subtract(tiltedG, shiftedF), alongBase)).not.toBeCloseTo(0, 6);
  return ratio < 1 ? "1:2" : "2:1";
}

function checkSvg(svg: SVGSVGElement) {
  expect(svg.querySelectorAll("line")).toHaveLength(5);
  const points = new Map<string, Point>();
  for (const name of "ABCDEFG") {
    const label = svg.querySelector(`g[data-label="${name}"]`)!;
    expect(
      label.querySelector(
        `path[data-c="${name.charCodeAt(0).toString(16).toUpperCase()}"]`,
      ),
    ).toBeTruthy();
    points.set(name, [
      Number(label.getAttribute("data-px")),
      Number(label.getAttribute("data-py")),
    ]);
  }
  const vertex = (name: string) => points.get(name)!;
  for (const [left, right] of ["BC", "DE", "FG"])
    expect(vertex(left!)[1]).toBeCloseTo(vertex(right!)[1], 8);
  expect(vertex("D")[1]).toBeLessThan(vertex("F")[1]);
  expect(vertex("F")[1]).toBeLessThan(vertex("B")[1]);
}

describe("J20701 basic written triangle parallel ratios", () => {
  it("independently checks 68 variants, condition removal, and marking criteria", async () => {
    const moveBranches = new Set<number>();
    const barBranches = new Set<string>();
    for (const family of [
      compareMovesOnBothSides,
      inferGapsFromRecordedLengths,
    ]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const choose = family === compareMovesOnBothSides;
      const caseCount = choose ? 36 : 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (choose) moveBranches.add(checkMoves(item));
        else {
          barBranches.add(checkRecordedBars(item));
          const figure = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!figure.ok) throw Error(figure.error);
          expect(figure.droppedDimensions).toBeUndefined();
          const doc = new DOMParser().parseFromString(
            figure.svg,
            "image/svg+xml",
          );
          checkSvg(doc.documentElement as unknown as SVGSVGElement);
        }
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
        const printableMath = [
          item.content,
          item.answer,
          item.solution,
          ...rubric.criteria.flatMap((criterion) => [
            criterion.expected,
            ...criterion.scoring.partial.map(({ condition }) => condition),
          ]),
        ].join("\n");
        expect(printableMath).toContain(
          String.raw`\overline{\mathrm{${choose ? "AF" : "FG"}}}`,
        );
        for (const [, equation] of printableMath.matchAll(/\$([^$]+)\$/g))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(moveBranches).toEqual(new Set([-1, 0, 1]));
    expect(barBranches).toEqual(new Set(["1:2", "2:1"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20701",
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
        compareMovesOnBothSides.id,
        inferGapsFromRecordedLengths.id,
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
      [1, "f498ccb50d225e3ac6a8cb122f39a348e4fb1f0afa97fd480af4357428b22ca6"],
      [18, "3e892f96766cd03aad37b6fb946c067912406e9f58621ce22ad6d6c694878925"],
      [79, "0f47536ff065f543f5564177c33df72d0078b003cb2832f3585043f9802401dc"],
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
        familyIds: [
          compareMovesOnBothSides.id,
          inferGapsFromRecordedLengths.id,
        ],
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
      const figure = card.querySelector<SVGSVGElement>("[data-figure-svg] svg");
      if (item.familyId === inferGapsFromRecordedLengths.id) {
        expect(figure).toBeTruthy();
        checkSvg(figure!);
      } else expect(figure).toBeNull();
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
        questions: result.questions.map((item) =>
          item.figureSvg ? { ...item, figureSvg: "<svg/>" } : item,
        ),
      }),
    ).toThrow("그림");
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "7. 닮음의 활용", section },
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
