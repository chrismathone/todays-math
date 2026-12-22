import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { labelTexts } from "@/lib/figure/svgLabels";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m2LowerParallelogramProperties } from "@/lib/examStudy/families/reasoning/m2LowerParallelogramProperties";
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
      id: "parallelogram-properties-teacher",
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

const course = "중2";
const section = "평행사변형의 성질";
const difficulty = "심화하";
const format = "서술형";
const [angles, joins] = m2LowerParallelogramProperties.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-lower-diagonal-perimeters";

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
const distance = (a: Position, b: Position) =>
  Math.hypot(b[0] - a[0], b[1] - a[1]);
const dx = (a: Position, b: Position) => b[0] - a[0];
const dy = (a: Position, b: Position) => b[1] - a[1];
const cross = (a: Position, b: Position, c: Position, d: Position) =>
  dx(a, b) * dy(c, d) - dx(c, d) * dy(a, b);
const degAngle = (a: Position, b: Position, c: Position) =>
  (Math.acos(
    (dx(b, a) * dx(b, c) + dy(b, a) * dy(b, c)) /
      (distance(a, b) * distance(b, c)),
  ) *
    180) /
  Math.PI;

function pointsOf(item: ExamStudyDraft) {
  expect(item.figureSpec?.version).toBe(2);
  return item.figureSpec!.points as Record<string, Position>;
}

function checkOppositeSides({ A, B, C, D }: Record<string, Position>) {
  expect(cross(A!, B!, D!, C!)).toBeCloseTo(0, 8);
  expect(cross(A!, D!, B!, C!)).toBeCloseTo(0, 8);
  expect(distance(A!, B!)).toBeCloseTo(distance(D!, C!), 8);
  expect(distance(A!, D!)).toBeCloseTo(distance(B!, C!), 8);
}

function buildFromFaceAngles(full: number, splitDifference: number) {
  // Construct D on the ray making the printed A angle with AB. Choose
  // its length so the vector AC has the diagonal angle determined by
  // the difference of the two angles on the C triangle.
  const rad = Math.PI / 180;
  const diag = ((full + splitDifference) * rad) / 2;
  const sideRay = full * rad;
  const ratio = Math.sin(diag) / Math.sin(sideRay - diag);
  const A: Position = [0, 0],
    B: Position = [1, 0];
  const D: Position = [ratio * Math.cos(sideRay), ratio * Math.sin(sideRay)];
  const C: Position = [1 + D[0], D[1]];
  return { A, B, C, D };
}

function checkAngles(item: ExamStudyDraft) {
  const [, neighbor, relation, cut, side] =
    /크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크며|작으며).*크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크다|작다)/.exec(
      item.content,
    )!;
  const adjacent = Number(neighbor) * (relation === "크며" ? 1 : -1);
  const difference = Number(cut) * (side === "크다" ? 1 : -1);
  // Independently use the fact that diagonal AC is a common side of
  // two congruent triangles (SSS), then solve the angles of triangle ABC.
  // The A and C angles of that triangle differ by the printed split.
  const solutions = [];
  for (let a = 1; a < 180; a++) {
    for (let c = 1; c + a < 180; c++) {
      const b = 180 - a - c;
      if (b - (a + c) === adjacent && a - c === difference)
        solutions.push([a, c]);
    }
  }
  expect(solutions).toHaveLength(1);
  const [a, c] = solutions[0]!;
  expect(item.answer).toBe(
    `$\\angle \\mathrm{BAC}=${a}^{\\circ}$, $\\angle \\mathrm{ACB}=${c}^{\\circ}$`,
  );

  // Check both incidence in the schematic and exact realizability of the
  // printed data. The schematic intentionally uses different angle sizes.
  const { A, B, C, D } = pointsOf(item);
  checkOppositeSides({ A: A!, B: B!, C: C!, D: D! });
  expect(Math.sign(degAngle(A!, B!, C!) - degAngle(D!, A!, B!))).toBe(
    Math.sign(adjacent),
  );
  expect(Math.sign(degAngle(D!, C!, A!) - degAngle(C!, A!, D!))).toBe(
    Math.sign(difference),
  );
  expect(Math.abs(degAngle(D!, A!, B!) - (a! + c!))).toBeGreaterThan(0.25);
  const exact = buildFromFaceAngles(a! + c!, difference);
  expect(
    degAngle(exact.A, exact.B, exact.C) - degAngle(exact.D, exact.A, exact.B),
  ).toBeCloseTo(adjacent, 8);
  expect(
    degAngle(exact.D, exact.C, exact.A) - degAngle(exact.C, exact.A, exact.D),
  ).toBeCloseTo(difference, 8);
  expect(degAngle(exact.B, exact.A, exact.C)).toBeCloseTo(a!, 8);
  expect(degAngle(exact.A, exact.C, exact.B)).toBeCloseTo(c!, 8);

  const removeNeighbor = buildFromFaceAngles(a! + c! + 6, difference);
  expect(
    degAngle(removeNeighbor.D, removeNeighbor.C, removeNeighbor.A) -
      degAngle(removeNeighbor.C, removeNeighbor.A, removeNeighbor.D),
  ).toBeCloseTo(difference, 8);
  expect(
    degAngle(removeNeighbor.B, removeNeighbor.A, removeNeighbor.C),
  ).not.toBeCloseTo(a!, 8);
  const removeCut = buildFromFaceAngles(a! + c!, difference + 4);
  expect(
    degAngle(removeCut.A, removeCut.B, removeCut.C) -
      degAngle(removeCut.D, removeCut.A, removeCut.B),
  ).toBeCloseTo(adjacent, 8);
  expect(degAngle(removeCut.A, removeCut.C, removeCut.B)).not.toBeCloseTo(
    c!,
    8,
  );
  return `${Math.sign(adjacent)}:${Math.sign(difference)}`;
}

function checkLengths(item: ExamStudyDraft) {
  const [width, inset, total] =
    /\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AE\}\}=\\overline\{\\mathrm\{CF\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AF\}\}\+\\overline\{\\mathrm\{CE\}\}=(\d+)/
      .exec(item.content)!
      .slice(1)
      .map(Number) as [number, number, number];
  const schematic = pointsOf(item);
  const { A, B, C, D, E, F } = schematic;
  checkOppositeSides(schematic);
  expect(cross(A!, B!, A!, E!)).toBeCloseTo(0, 8);
  expect(cross(D!, C!, D!, F!)).toBeCloseTo(0, 8);
  expect(distance(A!, E!)).toBeCloseTo(distance(C!, F!), 8);
  expect(distance(A!, E!) + distance(E!, B!)).toBeCloseTo(distance(A!, B!), 8);
  expect(distance(C!, F!) + distance(F!, D!)).toBeCloseTo(distance(C!, D!), 8);
  expect(cross(A!, F!, E!, C!)).toBeCloseTo(0, 8);

  // Form concrete coordinates with different slants while preserving the
  // printed lengths, verifying both answer lengths by Euclidean distance.
  for (const horizontal of [-total / 6, total / 8]) {
    const height = Math.sqrt((total / 2) ** 2 - horizontal ** 2);
    const pA: Position = [0, 0],
      pB: Position = [width, 0];
    const pD: Position = [horizontal + inset - width, height];
    const pC: Position = [pD[0] + width, height];
    const pE: Position = [inset, 0],
      pF: Position = [pC[0] - inset, height];
    checkOppositeSides({ A: pA, B: pB, C: pC, D: pD });
    expect(distance(pA, pE)).toBe(inset);
    expect(distance(pC, pF)).toBe(inset);
    expect(distance(pA, pF) + distance(pC, pE)).toBeCloseTo(total, 8);
    expect(item.answer).toBe(
      `$\\overline{\\mathrm{DF}}=${Math.round(distance(pD, pF))}$, $\\overline{\\mathrm{CE}}=${Math.round(distance(pC, pE))}$`,
    );
  }

  // Remove AE=CF and shift F by one. Choosing D so CE is vertical,
  // h + sqrt(h²+1) = total gives a counterexample with the same sum.
  const newHeight = (total ** 2 - 1) / (2 * total);
  const pC: Position = [inset, newHeight],
    pF: Position = [-1, newHeight];
  const pE: Position = [inset, 0],
    pA: Position = [0, 0];
  expect(distance(pC, pF)).toBe(inset + 1);
  expect(distance(pA, pF) + distance(pC, pE)).toBeCloseTo(total, 8);
  expect(distance(pC, pE)).not.toBeCloseTo(total / 2, 8);
  // Removing the combined length instead allows two vertical joins of any
  // equal positive length, with the same width and offsets.
  const raisedHeight = total / 2 + 1;
  const raisedC: Position = [inset, raisedHeight],
    raisedF: Position = [0, raisedHeight];
  expect(distance(pC, pF) - 1).toBe(distance(raisedC, raisedF));
  expect(distance(raisedC, pE)).toBe(distance(raisedF, pA));
  expect(distance(raisedC, pE) + distance(raisedF, pA)).toBe(total + 2);
  return Math.sign(width - 2 * inset);
}

function checkRendered(item: ExamStudyDraft, svg: string) {
  expect(svg).toMatch(/^<svg\b/);
  expect(svg).toMatch(/<\/svg>\s*$/);
  expect((svg.match(/<line\b/g) ?? []).length).toBe(
    Object.keys(item.figureSpec!.segments as object).length,
  );
  expect(labelTexts(svg).sort()).toEqual(Object.keys(pointsOf(item)).sort());
  expect(item.content).toContain("\\mathrm{ABCD}");
  expect(item.content).toContain("\\overline{\\mathrm{");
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

describe("J20505 advanced-low written parallelogram properties", () => {
  it("re-solves all 80 cases from printed geometry and tests condition removal and partial credit", () => {
    const directions = new Set<string>();
    const offsets = new Set<number>();
    for (const [family, size] of [
      [angles, 48],
      [joins, 32],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === angles) directions.add(checkAngles(draft));
        else offsets.add(checkLengths(draft));
        expectRubric(draft);
        expect(family.verify(draft)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...draft, figureSpec: null }).valid).toBe(false);
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...draft, solution: draft.solution.split("\n")[0]! })
            .valid,
        ).toBe(false);
        for (const [, formula] of (draft.content + draft.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(prompts.size).toBe(size);
    }
    expect(directions).toEqual(new Set(["1:1", "1:-1", "-1:1", "-1:-1"]));
    expect(offsets).toEqual(new Set([1, -1]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20505",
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
    const all = [existing, angles.id, joins.id];
    expect(new Set(familyIds)).toEqual(new Set(all));

    for (const seed of [1, 18, 79, 3, 37, 102]) {
      const request = {
        course,
        difficulty,
        format,
        familyIds,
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
        new Set(result.questions.slice(0, 3).map((item) => item.familyId)),
      ).toEqual(new Set(all));
      expect(
        all
          .map(
            (id) =>
              result.questions.filter((item) => item.familyId === id).length,
          )
          .sort(),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map((item) => item.contentDigest)).size,
      ).toBe(10);
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        if (item.familyId === angles.id) checkAngles(item);
        if (item.familyId === joins.id) checkLengths(item);
        if (item.familyId !== existing) checkRendered(item, item.figureSvg!);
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

    const adoptionRecipe = {
      course,
      difficulty,
      format,
      familyIds: [angles.id, joins.id],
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
          chapter: "5. 도형의 성질",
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
