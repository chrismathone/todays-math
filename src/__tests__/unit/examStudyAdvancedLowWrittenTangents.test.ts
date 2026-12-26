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
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m3LowerTangents } from "@/lib/examStudy/families/reasoning/m3LowerTangents";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "tangents-written-teacher",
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
const difficulty = "심화하";
const format = "서술형";
const [chord, bisector] = m3LowerTangents.map(createReasoningFamily);
const existing = [
  "reasoning-m3-lesson-incircle",
  "reasoning-m3-stock-tangent-radius-and-contact-chord",
];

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

type Position = [number, number];
type FigurePoint = Position | { x: number; y: number; dot: boolean };
type Figure = {
  version: number;
  points: Record<string, FigurePoint>;
  labels: Record<string, { text: string }>;
  circles: { c: { center: string; radius: number } };
  segments: Record<string, unknown>;
  angles: Record<
    string,
    { vertex: string; points: [string, string]; right: boolean }
  >;
};
const vector = ([a, b]: Position, [x, y]: Position): Position => [x - a, y - b];
const add = ([a, b]: Position, [x, y]: Position): Position => [a + x, b + y];
const scale = ([a, b]: Position, k: number): Position => [a * k, b * k];
const norm = ([x, y]: Position) => Math.hypot(x, y);
const dot = ([x, y]: Position, [u, v]: Position) => x * u + y * v;
const orientation = ([x, y]: Position) => Math.atan2(y, x);
const pointOf = (point: FigurePoint): Position =>
  Array.isArray(point) ? point : [point.x, point.y];
function angleBetween(a: Position, b: Position) {
  return (
    (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b))))) *
      180) /
    Math.PI
  );
}
function rotate([x, y]: Position, theta: number): Position {
  return [
    x * Math.cos(theta) - y * Math.sin(theta),
    x * Math.sin(theta) + y * Math.cos(theta),
  ];
}

function diagram(item: ExamStudyDraft, labels: string) {
  const figure = item.figureSpec as Figure;
  expect(figure.version).toBe(2);
  expect(figure.circles.c.center).toBe("O");
  expect(
    Object.values(figure.labels)
      .map(({ text }) => text)
      .sort()
      .join(""),
  ).toBe(labels);
  for (const { vertex, points, right } of Object.values(figure.angles)) {
    expect(right).toBe(true);
    const p = pointOf(figure.points[vertex]);
    const [leg1, leg2] = points.map((name) =>
      vector(p, pointOf(figure.points[name])),
    );
    expect(dot(leg1, leg2)).toBeCloseTo(0, 8);
  }
  expect(item.content).not.toMatch(/\$[A-Z]+\$/);
  expect(item.solution).toMatch(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/);
  return figure;
}

function checkChord(item: ExamStudyDraft) {
  const observed = Number(
    /\\angle\s*\\mathrm\{PAB\}=(\d+)\^/.exec(item.content)![1],
  );
  const [, base, center] =
    /\\angle\s*\\mathrm\{ABO\}=(\d+)\^\{\\circ\}\$, \$\\angle\s*\\mathrm\{AOB\}=(\d+)/.exec(
      item.answer,
    )!;
  const figure = diagram(item, "ABOP");
  const { A, B, O, P } = Object.fromEntries(
    Object.entries(figure.points).map(([name, p]) => [name, pointOf(p)]),
  );
  const oa = vector(O, A);
  const ob = vector(O, B);
  const ab = vector(A, B);
  const ap = vector(A, P);
  expect(norm(oa)).toBeCloseTo(figure.circles.c.radius, 8);
  expect(norm(ob)).toBeCloseTo(figure.circles.c.radius, 8);
  expect(dot(oa, ap)).toBeCloseTo(0, 8);
  expect(angleBetween(ap, ab)).toBeCloseTo(observed, 8);
  expect(angleBetween(oa, ob)).toBeCloseTo(Number(center), 8);
  expect(angleBetween(vector(B, A), vector(B, O))).toBeCloseTo(Number(base), 8);
  expect(Object.keys(figure.angles)).toEqual(["rightA"]);

  // With tangency removed, keep both points on the same circle but rotate
  // its second radius. Rotate the measurement ray by the change in chord
  // direction, preserving the given measured angle but changing the answer.
  const alternate = rotate(ob, Math.PI / 36);
  const alternateChord = vector(A, add(O, alternate));
  const rotatedRay = rotate(ap, orientation(alternateChord) - orientation(ab));
  expect(angleBetween(rotatedRay, alternateChord)).toBeCloseTo(observed, 8);
  expect(dot(oa, rotatedRay)).not.toBeCloseTo(0, 8);
  expect(angleBetween(oa, alternate)).not.toBeCloseTo(Number(center), 8);
  return observed < 90;
}

function checkBisector(item: ExamStudyDraft) {
  const [, first, second] =
    /\\overline\{\\mathrm\{PA\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PC\}\}=(\d+)/.exec(
      item.content,
    )!;
  const [pa, pc] = [Number(first), Number(second)];
  const printed = Number(
    /\\overline\{\\mathrm\{BC\}\}=(\d+)/.exec(item.answer)![1],
  );
  expect(item.answer).toContain("에서 접하고");
  const { points, angles, circles } = diagram(item, "ABCOP");
  const { A, B, C, O, P } = Object.fromEntries(
    Object.entries(points).map(([name, p]) => [name, pointOf(p)]),
  );
  const up = scale(vector(P, A), 1 / norm(vector(P, A)));
  const down = scale(vector(P, C), 1 / norm(vector(P, C)));
  expect(angleBetween(vector(P, O), up)).toBeCloseTo(
    angleBetween(vector(P, O), down),
    8,
  );
  expect(norm(vector(O, A))).toBeCloseTo(circles.c.radius, 8);
  expect(norm(vector(O, B))).toBeCloseTo(circles.c.radius, 8);
  expect(Object.keys(angles).sort()).toEqual(["rightA", "rightB"]);
  expect(norm(vector(P, C)) < norm(vector(P, B))).toBe(pc < pa);

  // Do not rely on the diagram's unscaled lengths. Set PA and PC from the
  // stem, find O on the bisector, and project independently onto ray PC.
  const mid: Position = [1, 0];
  const a = scale(up, pa);
  const o = scale(mid, pa / dot(mid, up));
  const c = scale(down, pc);
  const b = scale(down, dot(o, down));
  expect(norm(vector(o, b))).toBeCloseTo(norm(vector(o, a)), 8);
  expect(norm(vector(c, b))).toBeCloseTo(printed, 8);

  // Without the angle-bisector condition, move O along the same normal at
  // A; the new circle stays tangent there but the other foot moves off it.
  const normal: Position = [-up[1], up[0]];
  const shifted = add(o, normal);
  const shiftedB = scale(down, dot(shifted, down));
  expect(dot(vector(a, shifted), up)).toBeCloseTo(0, 8);
  expect(norm(vector(shifted, shiftedB))).not.toBeCloseTo(
    norm(vector(shifted, a)),
    8,
  );
  expect(norm(vector(c, shiftedB))).not.toBeCloseTo(printed, 8);
  return pc < pa;
}

function expectRubric(item: ExamStudyDraft) {
  const rubric = item.rubric;
  if (rubric?.revision !== 2) throw new Error("Expected a revision 2 rubric");
  expect(rubric.totalPoints).toBe(5);
  expect(rubric.criteria.map(({ points, role }) => [points, role])).toEqual([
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
}

describe("J30602 advanced-low written tangents", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const chordBranches = new Set<boolean>();
    const bisectorBranches = new Set<boolean>();
    const rendered = new Set<string>();
    for (const family of [chord, bisector]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === chord) chordBranches.add(checkChord(draft));
        else bisectorBranches.add(checkBisector(draft));
        const diagramKey = JSON.stringify(draft.figureSpec);
        if (!rendered.has(diagramKey)) {
          const svg = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(svg.ok).toBe(true);
          if (svg.ok) {
            expect(labelTexts(svg.svg).sort().join("")).toBe(
              family === chord ? "ABOP" : "ABCOP",
            );
          }
          rendered.add(diagramKey);
        }
        expectRubric(draft);
        expect(family.verify(draft)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...draft, solution: draft.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        expect(
          family.verify({
            ...draft,
            rubric: { ...draft.rubric!, totalPoints: 4 },
          }).valid,
        ).toBe(false);
        for (const [, formula] of (draft.content + draft.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(prompts.size).toBe(32);
    }
    expect(chordBranches).toEqual(new Set([true, false]));
    expect(bisectorBranches).toEqual(new Set([true, false]));
    expect(rendered.size).toBe(34);
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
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
        (entry) =>
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          entry.difficulties.includes(difficulty),
      )
      .map(({ id }) => id);
    const all = [...existing, chord.id, bisector.id];
    // 같은 차시에 유형이 더 들어와도(2026-12-26 gap4) 여기서 보는 유형은 모두 목록에 있어야 한다.
    expect(familyIds).toEqual(expect.arrayContaining(all));

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const request = {
        course,
        difficulty,
        format,
        familyIds: all,
        seed,
        count: 10,
        maxPerFamily: 4,
        preferDistinctFamilies: true,
      };
      const response = await POST(practiceRequest(request));
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 4).map((item) => item.familyId)),
      ).toEqual(new Set(all));
      expect(
        all
          .map(
            (id) =>
              result.questions.filter((item) => item.familyId === id).length,
          )
          .sort(),
      ).toEqual([2, 2, 3, 3]);
      expect(
        new Set(result.questions.map((item) => item.contentDigest)).size,
      ).toBe(10);
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        if (item.familyId === chord.id) checkChord(item);
        if (item.familyId === bisector.id) checkBisector(item);
        if (!existing.includes(item.familyId))
          expect(item.figureSvg).toMatch(/^<svg /);
      }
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

    // Already issued recipes from 758204aba must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "76852462783ae10a181077373d9c5a851a50311544f469363d294ade2d28a1dd"],
      [18, "e10f2a65fea7b0449a79047c85e018ebda357a441a1da1ad7fa1221121be9243"],
      [79, "776c75c3012a6466bb46eb38992557d1ac25b6b234450d37974a31a0c8592dbb"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: existing,
        count: 10,
        maxPerFamily: 4,
        seed,
        ...(seed === 18 ? { preferDistinctFamilies: true } : {}),
      };
      const printed = await resolve(
        practiceRequest({ recipe, expectedDigest }, true),
      );
      expect(printed.status).toBe(200);
      expect(await printed.json()).toEqual({
        data: { digest: expectedDigest, deliveredCount: 8 },
      });
    }

    const adoptionRecipe = {
      course,
      difficulty,
      format,
      familyIds: [chord.id, bisector.id],
      seed: 18,
      count: 2,
      maxPerFamily: 1,
    };
    const adoptionResponse = await POST(practiceRequest(adoptionRecipe));
    expect(adoptionResponse.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await adoptionResponse.json();
    const adoption = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: result.questions.map(({ id }) => id),
    });
    const first = prepareReasoningAdoption(adoption, result);
    const retry = await POST(practiceRequest(adoption.recipe));
    expect(retry.status).toBe(200);
    const { data: rerun }: { data: ExamStudyGeneration } = await retry.json();
    expect(prepareReasoningAdoption(adoption, rerun)).toEqual(first);
    expect(new Set(first.map(({ externalId }) => externalId)).size).toBe(2);
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: {
          grade: course,
          chapter: "6. 원의 성질",
          section,
        },
        difficulty,
        questionType: format,
        actualFormat: "descriptive",
        figureSvg: item.figureSvg,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
      });
    }
  }, 60_000);
});
