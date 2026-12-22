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
import { m1LowerCircleSectors } from "@/lib/examStudy/families/reasoning/m1LowerCircleSectors";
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
      id: "circle-sectors-written-teacher",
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
const section = "원과 부채꼴";
const difficulty = "심화하";
const format = "서술형";
const [perimeters, exterior] = m1LowerCircleSectors.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-arc";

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
type FigurePoint = Position | { x: number; y: number };
type Figure = {
  version: 2;
  points: Record<string, FigurePoint>;
  labels: Record<string, { text: string }>;
  segments: Record<string, string[]>;
  circles: Record<string, { center: string; radius: number }>;
};

function coordinates(point: FigurePoint): Position {
  return Array.isArray(point) ? point : [point.x, point.y];
}
const vector = ([a, b]: Position, [x, y]: Position): Position => [x - a, y - b];
const norm = ([x, y]: Position) => Math.hypot(x, y);
const dot = ([x, y]: Position, [u, v]: Position) => x * u + y * v;
const cross = ([x, y]: Position, [u, v]: Position) => x * v - y * u;

function angle(first: Position, second: Position) {
  return (
    (Math.atan2(Math.abs(cross(first, second)), dot(first, second)) * 180) /
    Math.PI
  );
}

function diagram(item: ExamStudyDraft, labels: string) {
  const figure = item.figureSpec as Figure;
  expect(figure.version).toBe(2);
  expect(
    Object.entries(figure.labels)
      .map(([id, { text }]) => {
        expect(id).toBe(text);
        return text;
      })
      .sort()
      .join(""),
  ).toBe(labels);
  expect(item.content).not.toMatch(/\$[A-Z]+\$/);
  const { A, B, C, O } = figure.points;
  const a = vector(coordinates(O), coordinates(A));
  const b = vector(coordinates(O), coordinates(B));
  const c = vector(coordinates(O), coordinates(C));
  const circle = figure.circles.c;
  expect(circle.center).toBe("O");
  for (const point of [a, b, c]) {
    expect(norm(point)).toBeCloseTo(circle.radius, 8);
  }
  expect(figure.segments).toMatchObject({
    OA: ["O", "A"],
    OB: ["O", "B"],
    OC: ["O", "C"],
  });
  return { figure, a, b, c };
}

function checkPerimeters(item: ExamStudyDraft) {
  if (item.parameters.commonRadius) {
    const [, left, right, sum, arcSum, joined, sameArcSum] =
      /중심각의 비는 \$(\d+):(\d+)\$이다.*\$(\d+)\+(\d+)\\pi\$이다.*\$(\d+)\+(\d+)\\pi\$이다/
        .exec(item.content)!
        .map(Number);
    const [, arcAB, arcBC, radius] =
      /길이는 각각 \$(\d+)\\pi\$, \$(\d+)\\pi\$이고, 원의 반지름은 \$(\d+)\$/
        .exec(item.answer)!
        .map(Number);
    const { a, b, c } = diagram(item, "ABCO");
    expect(angle(a, b) + angle(b, c)).toBeCloseTo(angle(a, c), 8);
    expect(angle(a, b) / angle(b, c)).toBeCloseTo(left / right, 8);
    expect(arcSum).toBe(sameArcSum);
    expect(sum - joined).toBe(2 * radius);
    expect(joined).toBe(2 * radius);
    expect(arcAB + arcBC).toBe(arcSum);
    expect((radius * angle(a, b)) / 180).toBeCloseTo(arcAB);
    expect((radius * angle(b, c)) / 180).toBeCloseTo(arcBC);
    return;
  }
  const [, leftText, rightText, offsetText, multipleText, differenceText] =
    /중심각의 비는 \$(\d+):(\d+)\$이다.*둘레는 \$(\d+)\+(\d+)\\pi\$이고.*이보다 \$(\d+)\\pi\$만큼/.exec(
      item.content,
    )!;
  const [left, right, offset, multiple, difference] = [
    leftText,
    rightText,
    offsetText,
    multipleText,
    differenceText,
  ].map(Number);
  const [, arcAB, arcBC, radius] =
    /길이는 각각 \$(\d+)\\pi\$, \$(\d+)\\pi\$이고, 원의 반지름은 \$(\d+)\$/.exec(
      item.answer,
    )!;

  // Recover r by treating each given perimeter as a complete measurement.
  // For either perimeter p, the corresponding arc length is p - 2r.
  // The two resulting arc lengths must be proportional as stated.
  const small = offset + multiple * Math.PI;
  const large = small + difference * Math.PI;
  const r = (right * small - left * large) / (2 * (right - left));
  const first = small - 2 * r;
  const second = large - 2 * r;
  expect(r).toBeCloseTo(Number(radius), 8);
  expect(first).toBeCloseTo(Number(arcAB) * Math.PI, 8);
  expect(second).toBeCloseTo(Number(arcBC) * Math.PI, 8);
  expect(first / second).toBeCloseTo(left / right, 8);

  const { a, b, c } = diagram(item, "ABCO");
  expect(angle(a, b) + angle(b, c)).toBeCloseTo(angle(a, c), 8);
  expect(angle(a, c)).toBeLessThan(180);
  expect((Math.PI * r * angle(a, b)) / 180).toBeCloseTo(first, 8);
  expect((Math.PI * r * angle(b, c)) / 180).toBeCloseTo(second, 8);

  // Removing the central-angle ratio admits a circle with larger radius.
  // Both perimeters are unchanged, and the new arcs still form a short arc.
  const alternateRadius = r + 1;
  const otherFirst = small - 2 * alternateRadius;
  const otherSecond = large - 2 * alternateRadius;
  expect(otherFirst).toBeGreaterThan(0);
  expect(otherSecond).toBeGreaterThan(otherFirst);
  expect(otherFirst + otherSecond).toBeLessThan(Math.PI * alternateRadius);
  expect(otherFirst / otherSecond).not.toBeCloseTo(left / right, 8);
  expect(otherFirst + 2 * alternateRadius).toBeCloseTo(small, 8);
  expect(otherSecond + 2 * alternateRadius).toBeCloseTo(large, 8);

  // Dropping the measured difference also leaves a different positive r.
  // Keep the first perimeter and give the other arc the stated proportion.
  const sameRatioSecond = (right / left) * otherFirst;
  expect(otherFirst + sameRatioSecond).toBeLessThan(Math.PI * alternateRadius);
  expect(sameRatioSecond - otherFirst).not.toBeCloseTo(large - small, 8);
  // Once the first perimeter is removed, the two original arc lengths
  // fit the larger circle with smaller central angles. The angle ratio
  // and the perimeter difference stay the same.
  const alternateAngle = (180 * (first + second)) / (Math.PI * alternateRadius);
  expect(alternateAngle).toBeGreaterThan(0);
  expect(alternateAngle).toBeLessThan(180);
  expect(second - first).toBeCloseTo(large - small, 8);
  expect(first + 2 * alternateRadius).not.toBeCloseTo(small, 8);
  return right - left;
}

function checkExterior(item: ExamStudyDraft) {
  const [, exterior, outer] =
    /\\angle\s*\\mathrm\{PAO\}=(\d+)\^.*\\angle\s*\\mathrm\{AOC\}=(\d+)\^/.exec(
      item.content,
    )!;
  const cInside = /점 \$\\mathrm\{C\}\$는 짧은 호/.test(item.content);
  const [, first, gap, shares] =
    /\\angle\s*\\mathrm\{AOB\}=(\d+)\^.*\\angle\s*\\mathrm\{BOC\}=(\d+)\^.*비는 \$(\d+):1\$/.exec(
      item.answer,
    )!;
  const { a, b, c, figure } = diagram(item, "ABCOP");
  const p = vector(coordinates(figure.points.O), coordinates(figure.points.P));
  const ap = vector(a, p);
  const ab = vector(a, b);
  const ao = vector(a, [0, 0]);

  // Verify the independent construction by measuring vector angles
  // and testing segment incidence and the designated short arc.
  expect(figure.segments.BP).toEqual(["B", "P"]);
  expect(item.content).toContain("\\overline{\\mathrm{BA}}");
  expect(item.solution).toContain("\\overline{\\mathrm{OA}}");
  expect(cross(ab, ap)).toBeCloseTo(0, 8);
  expect(dot(ab, ap)).toBeLessThan(0);
  expect(angle(ap, ao)).toBeCloseTo(Number(exterior), 8);
  expect(angle(a, c)).toBeCloseTo(Number(outer), 8);
  expect(angle(a, b)).toBeCloseTo(Number(first), 8);
  expect(angle(b, c)).toBeCloseTo(Number(gap), 8);
  expect(angle(a, b) / angle(b, c)).toBeCloseTo(Number(shares), 8);
  expect(angle(a, b) < angle(a, c)).toBe(!cInside);
  expect(Math.min(angle(a, b), angle(a, c)) + angle(b, c)).toBeCloseTo(
    Math.max(angle(a, b), angle(a, c)),
    8,
  );

  // With no short-arc order specified, C can also lie on the opposite
  // side of ray OA. Its angle at O is unchanged, but the answer changes.
  const square = dot(a, a);
  const reflection: Position = [
    (2 * dot(c, a) * a[0]) / square - c[0],
    (2 * dot(c, a) * a[1]) / square - c[1],
  ];
  expect(norm(reflection)).toBeCloseTo(norm(c), 8);
  expect(angle(a, reflection)).toBeCloseTo(Number(outer), 8);
  expect(angle(b, reflection)).not.toBeCloseTo(Number(gap), 8);

  // Move B along the circle by one degree without moving A, C, or P.
  // The two given angles and the short-arc order still hold after the
  // restriction that P lies on the line through B and A is removed.
  const rad = Math.PI / 180;
  const movedB: Position = [
    b[0] * Math.cos(rad) - b[1] * Math.sin(rad),
    b[0] * Math.sin(rad) + b[1] * Math.cos(rad),
  ];
  expect(norm(movedB)).toBeCloseTo(norm(b), 8);
  expect(angle(a, movedB) < angle(a, c)).toBe(!cInside);
  expect(
    Math.min(angle(a, movedB), angle(a, c)) + angle(movedB, c),
  ).toBeCloseTo(Math.max(angle(a, movedB), angle(a, c)), 8);
  expect(cross(vector(a, movedB), ap)).not.toBeCloseTo(0, 8);
  expect(angle(movedB, c)).not.toBeCloseTo(Number(gap), 8);
  return cInside;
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

describe("J10604 advanced-low written circle and sectors", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const perimeterBranches = new Set<number>();
    const arcOrders = new Set<boolean>();
    const rendered = new Set<string>();
    for (const family of [perimeters, exterior]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const size = family === perimeters ? 48 : 32;
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === perimeters) {
          const branch = checkPerimeters(draft);
          if (branch !== undefined) perimeterBranches.add(branch);
        } else arcOrders.add(checkExterior(draft));
        const diagramKey = JSON.stringify(draft.figureSpec);
        if (!rendered.has(diagramKey)) {
          const svg = await renderFigureSpec(draft.figureSpec, {
            strict: true,
          });
          expect(svg.ok).toBe(true);
          if (svg.ok) {
            expect(labelTexts(svg.svg).sort().join("")).toBe(
              family === perimeters ? "ABCO" : "ABCOP",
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
      expect(prompts.size).toBe(size);
    }
    expect(perimeterBranches).toEqual(new Set([1, 2, 3]));
    expect(arcOrders).toEqual(new Set([true, false]));
    expect(rendered.size).toBe(36);
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10604",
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
    const all = [existing, perimeters.id, exterior.id];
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
        if (item.familyId === perimeters.id) checkPerimeters(item);
        if (item.familyId === exterior.id) checkExterior(item);
        if (item.familyId !== existing)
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

    // Already issued recipes from bcc25336a must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "219b9ac62c0f98204c96a1e70d568ca18d371b2f525991301f7721f01bb35f5c"],
      [18, "649ff8ab574ee8c710f16baa67fdaf02b7711ab661d4825074d4d6f17d993629"],
      [79, "3235bd6015d9fb12d02f37ca1b62c6ec78a622a38b0b76d1e778834fa053a6af"],
    ] as const) {
      const recipe = {
        course,
        difficulty,
        format,
        familyIds: [existing],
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
        data: { digest: expectedDigest, deliveredCount: 4 },
      });
    }

    const adoptionRecipe = {
      course,
      difficulty,
      format,
      familyIds: [perimeters.id, exterior.id],
      seed: 18,
      count: 2,
      maxPerFamily: 1,
    };
    const adoptionResponse = await POST(practiceRequest(adoptionRecipe));
    expect(adoptionResponse.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await adoptionResponse.json();
    // Reissued after the perimeter family itself grew from 32 to 48 cases (bb6ced3ca).
    expect(result.digest).toBe(
      "0995651773e29523cf163a1d8f20c06bbddce41a46f885ac9bea0f7d8dd5be76",
    );
    expect(result.questions).toEqual([
      expect.objectContaining({
        id: "exam-study:85c6cfccfc6441a1d90448fed274e45f",
        familyVersion: "1-f73f0e3a97f6",
      }),
      expect.objectContaining({
        id: "exam-study:068c912a57d1ca1e3271dd88ee6a389a",
        familyVersion: "1-3c234345d294",
      }),
    ]);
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
          chapter: "6. 평면도형",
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
