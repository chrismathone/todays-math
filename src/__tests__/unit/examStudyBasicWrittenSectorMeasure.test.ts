import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import { m1BasicSectorMeasure } from "@/lib/examStudy/families/reasoning/m1BasicSectorMeasure";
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
      id: "sector-measure-written-teacher",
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
const section = "부채꼴의 호의 길이와 넓이";
const difficulty = "기본";
const format = "서술형";
const [share, scaled] = m1BasicSectorMeasure.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-equal-arc";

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

function checkShare(item: ExamStudyDraft) {
  const [, radiusText, printedArea] =
    /\\overline\{\\mathrm\{OB\}\}=(\d+)\$센티미터.*넓이는 \$(\d+)\\pi\$제곱센티미터/.exec(
      item.content,
    )!;
  const [, countText, degreesText, arcText] =
    /\\frac\{1\}\{(\d+)\}.*\$(\d+)\^\\circ\$.*의 길이는 \$(\d+)\\pi\$센티미터/.exec(
      item.answer,
    )!;
  const [radius, area, parts, degrees, arc] = [
    radiusText,
    printedArea,
    countText,
    degreesText,
    arcText,
  ].map(Number);
  const whole = radius ** 2;

  // Validate the printed answer via the area of a sector expressed using
  // its arc, then use circumference to reconstruct the central angle.
  expect(arc * radius).toBe(2 * area);
  expect(arc * 360).toBe(2 * radius * degrees);
  expect(degrees).toBeGreaterThan(0);
  expect(degrees).toBeLessThan(180);
  expect(area * parts).toBe(whole);
  expect(item.content).toContain("\\overline{\\mathrm{OA}}");
  expect(item.content).toContain("\\angle \\mathrm{AOB}");
  expect(item.content).toContain("\\overset{\\frown}{\\mathrm{AB}}");
  expect(item.answer).toContain("\\overset{\\frown}{\\mathrm{AB}}");

  // Keep the given area and replace the radius by twice its printed value.
  // This produces another valid minor sector whose arc and angle both differ.
  const otherRadius = radius * 2;
  const otherArc = (2 * area) / otherRadius;
  const otherAngle = (360 * otherArc) / (2 * otherRadius);
  expect(otherArc).not.toBe(arc);
  expect(otherAngle).toBe(degrees / 4);
  expect(otherAngle).toBeGreaterThan(0);
  // Omitting the printed sector area leaves at least the sector of half its
  // size in the same circle. Treating a half turn as the whole instead
  // also gives this smaller sector, so it cannot reproduce the printed area.
  const halfArc = (2 * radius * (degrees / 2)) / 360;
  expect((halfArc * radius) / 2).toBe(area / 2);
  return parts;
}

function checkScale(item: ExamStudyDraft) {
  const [, oldText, areaText, nextText] =
    /호의 길이는 \$(\d+)\\pi\$센티미터이고 넓이는 \$(\d+)\\pi\$제곱센티미터이다.*새 부채꼴의 호의 길이는 \$(\d+)\\pi\$/.exec(
      item.content,
    )!;
  const [, multiplierText, newAreaText] =
    /처음의 \$(\d+)\$배이고, 새 부채꼴의 넓이는 \$(\d+)\\pi\$/.exec(
      item.answer,
    )!;
  const [oldArc, oldArea, newArc, scale, newArea] = [
    oldText,
    areaText,
    nextText,
    multiplierText,
    newAreaText,
  ].map(Number);
  const oldRadius = (2 * oldArea) / oldArc;
  const newRadius = (2 * newArea) / newArc;
  const angleShare = oldArc / (2 * oldRadius);

  // Recover both radii from the area–arc identity. Dividing their arc
  // lengths by the corresponding circumferences must give the same share.
  expect(newRadius).toBe(oldRadius * scale);
  expect(newArc * oldRadius).toBe(oldArc * newRadius);
  expect(angleShare).toBeGreaterThan(0);
  expect(angleShare).toBeLessThan(0.5);
  expect(newArea).not.toBe(oldArea * scale);

  // Without the equal-angle condition, halving the new angle and doubling
  // the new radius preserve the printed new arc but alter the answer.
  const differentRadius = newRadius * 2;
  expect(2 * differentRadius * (angleShare / 2)).toBeCloseTo(newArc);
  expect((differentRadius * newArc) / 2).not.toBe(newArea);
  // Without the new arc value, a larger radius with the original angle
  // meets the remaining conditions and has a different area.
  expect((newRadius + oldRadius) ** 2 * angleShare).not.toBe(newArea);
  // Without the old area, a different common angle and two larger radii
  // still fit both printed arcs and give a different new area.
  expect(2 * (2 * oldRadius) * (angleShare / 2)).toBeCloseTo(oldArc);
  expect((2 * newRadius * newArc) / 2).not.toBe(newArea);
  // Without the old arc, a quarter of the angle and twice the initial
  // radius preserve the original area. At that angle the printed new arc
  // instead requires four times the radius found above.
  const smallerShare = angleShare / 4;
  expect((2 * oldRadius) ** 2 * smallerShare).toBeCloseTo(oldArea);
  expect(2 * (4 * newRadius) * smallerShare).toBeCloseTo(newArc);
  expect((4 * newRadius) / (2 * oldRadius)).not.toBe(scale);
  return scale;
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

describe("J10605 basic written sector measure", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const shares = new Set<number>();
    const scales = new Set<number>();
    for (const family of [share, scaled]) {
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
        expect(draft.figureSpec).toBeNull();
        if (family === share) shares.add(checkShare(draft));
        else scales.add(checkScale(draft));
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
    expect(shares).toEqual(new Set([3, 4, 8, 12]));
    expect(scales).toEqual(new Set([2, 3]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10605",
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
    const all = [existing, share.id, scaled.id];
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
        if (item.familyId === share.id) checkShare(item);
        if (item.familyId === scaled.id) checkScale(item);
        if (item.familyId !== existing) expect(item.figureSvg).toBeNull();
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

    // Already issued recipes from 887844b3e must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "40e5b756b148bb8b04fb7537ce1f2e18f17cb55cfe4c9767598e5651f9aeca35"],
      [18, "a3b090ea1149520fa54a0080333cc9405c7780d6cbb1cbdbdbc8c53336af6605"],
      [79, "3e0a41922dea108953c8eb376e1eef0b620e0c65fdebad28edf39cccfd7b67ca"],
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
      familyIds: [share.id, scaled.id],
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
