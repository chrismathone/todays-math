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
import { m2BasicIsoscelesProperties } from "@/lib/examStudy/families/reasoning/m2BasicIsoscelesProperties";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "isosceles-properties-written-teacher",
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
const section = "이등변삼각형의 성질";
const difficulty = "기본";
const format = "서술형";
const [exterior, bisector] = m2BasicIsoscelesProperties.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-c-isosceles";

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

function checkExterior(item: ExamStudyDraft) {
  const [outer, atC] = [...item.content.matchAll(/=(\d+)\^\{\\circ\}\$/g)].map(
    ([, value]) => Number(value),
  );
  const [, given] = /=(\d+)\\,\\mathrm\{cm\}\$/.exec(item.content)!;
  const ab = Number(given);
  const atB = 180 - outer!;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const length = (b: number, c: number, side: number) => {
    const height = side * Math.sin(radians(b));
    return Math.hypot(height, height / Math.tan(radians(c)));
  };
  expect(item.content).toContain("이 순서로 한 직선 위에 있다");
  expect(atB + atC!).toBeLessThan(180);
  const actualAC = length(atB, atC!, ab);
  const equal = Math.abs(actualAC - ab) < 1e-8;
  expect(item.solution).toContain(
    "180^{\\circ}-" + outer + "^{\\circ}=" + atB + "^{\\circ}",
  );
  if (equal) expect(item.answer).toContain("=" + ab + "\\,\\mathrm{cm}$");
  else expect(item.answer).toContain("길이는 서로 다르다");

  // Each angle is necessary to decide. Keeping either angle permits an
  // isosceles triangle and a triangle with unequal sides opposite the angles.
  expect(length(atB, atB, ab)).toBeCloseTo(ab);
  expect(length(atB, atB + 4, ab)).not.toBeCloseTo(ab);
  expect(length(atC!, atC!, ab)).toBeCloseTo(ab);
  expect(length(atC! + 4, atC!, ab)).not.toBeCloseTo(ab);
  if (equal) expect(length(atB, atC!, 2 * ab)).toBeCloseTo(2 * actualAC);
  // For records with room for an obtuse interior angle, placing D on
  // the same ray as C instead changes the recovered inner angle at B.
  if (outer! + atC! < 180) {
    expect(Math.cos(radians(outer!))).toBeLessThan(0);
    expect(Math.cos(radians(atB))).toBeGreaterThan(0);
  }
  return equal;
}

type Dot = { x: number; y: number; dot: boolean };

function angleScore(a: Dot, end: Dot, ray: Dot) {
  const vx = end.x - a.x;
  const vy = end.y - a.y;
  return (vx * (ray.x - a.x) + vy * (ray.y - a.y)) / Math.hypot(vx, vy);
}

async function checkBisector(item: ExamStudyDraft) {
  const [base, bd, ce] = [
    ...item.content.matchAll(/=(\d+)\\,\\mathrm\{cm\}\$/g),
  ].map(([, value]) => Number(value));
  const figure = item.figureSpec!;
  const { A, B, C, D, E } = figure.points as Record<string, Dot>;
  const [a, b, c, d, e] = [A!, B!, C!, D!, E!];
  const step = (c.x - b.x) / base!;
  expect([b.y, d.y, e.y, c.y]).toEqual([0, 0, 0, 0]);
  expect(b.x).toBeLessThan(d.x);
  expect(d.x).toBeLessThan(e.x);
  expect(e.x).toBeLessThan(c.x);
  expect(a.y).toBeLessThan(0);
  expect([d.x - b.x, c.x - e.x]).toEqual([step * bd!, step * ce!]);
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(
    Math.hypot(a.x - c.x, a.y - c.y),
  );

  // The two cosines are equal precisely when the ray bisects the angle.
  // Dividing by the norm of the candidate ray would affect both equally.
  const isBisector = (apex: Dot, ray: Dot) =>
    Math.abs(angleScore(apex, b, ray) - angleScore(apex, c, ray)) < 1e-8;
  const matching = (
    [
      ["D", d],
      ["E", e],
    ] as const
  ).filter(([, ray]) => isBisector(a, ray));
  expect(matching).toHaveLength(1);
  const [name, ray] = matching[0]!;
  expect(item.answer).toContain("\\overline{\\mathrm{A" + name + "}}");
  expect(item.solution).toContain("\\mathrm{SSS}");
  // Moving the apex without changing the base markings removes the equal
  // side condition. Moving the chosen mark removes its recorded distance.
  expect(isBisector({ ...a, x: a.x + step }, ray)).toBe(false);
  expect(
    isBisector(a, { ...ray, x: ray.x + (name === "D" ? -step : step) }),
  ).toBe(false);

  const rendered = await renderFigureSpec(figure, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  expect(labelTexts(rendered.svg).sort()).toEqual(["A", "B", "C", "D", "E"]);
  const dots = [
    ...rendered.svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g),
  ].map(([, x, y]) => [Number(x), Number(y)]);
  expect(dots).toHaveLength(5);
  const origin = dots.reduce((left, pt) => (pt[0]! < left[0]! ? pt : left));
  const visible = dots.map(([x, y]) => [
    Math.round(x! - origin[0]!),
    Math.round(y! - origin[1]!),
  ]);
  expect(visible).toEqual(
    expect.arrayContaining(
      [a, b, c, d, e].map(({ x, y }) => [x - b.x, y - b.y]),
    ),
  );
  return name;
}

describe("J20501 basic written isosceles properties", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const verdicts = new Set<boolean>();
    const directions = new Set<string>();
    for (const family of [exterior, bisector]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        if (family === exterior) expect(item.figureSpec).toBeNull();
        else expect(item.figureSpec).not.toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === exterior) verdicts.add(checkExterior(item));
        else directions.add(await checkBisector(item));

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
            content: item.content.replace("이다", "였다"),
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
    expect(directions).toEqual(new Set(["D", "E"]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20501",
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
      new Set([existing, exterior.id, bisector.id]),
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
      [1, "d02ffd3c8cb7a3caf290d7c6f91d8dfac28e2a5d5bc3224b1108944b708518db"],
      [18, "8b304d6830269ea3c6ae47a254cd9048ff11308d8e2904b99e6e8509c3854bbd"],
      [79, "1dfc73dc6856c5a85c3eb69faffbd0df3218a980af400c728c418d8544cc9ea6"],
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
        familyIds: [exterior.id, bisector.id],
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
  }, 60_000);
});
