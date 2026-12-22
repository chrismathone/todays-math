import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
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
import { m2BasicVariedSystems } from "@/lib/examStudy/families/reasoning/m2BasicVariedSystems";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "varied-systems-written-teacher",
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
const section = "여러 가지 연립방정식의 풀이";
const difficulty = "기본";
const format = "서술형";
const [repair, collect] = m2BasicVariedSystems.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-access-clear-fractions";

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

type Pair = [number, number];
type Residual = (x: number, y: number) => number;
const grid = Array.from({ length: 121 }, (_, i) => (i - 60) / 2);

function gridSolutions(first: Residual, second: Residual): Pair[] {
  return grid.flatMap((x) =>
    grid
      .filter((y) => first(x, y) === 0 && second(x, y) === 0)
      .map((y): Pair => [x, y]),
  );
}

function checkRepair(item: ExamStudyDraft) {
  const [, p, q, first, sum, wrongP, wrongTerm, wrongFirst] =
    /\$-(\d+)\(x-(\d+)\)\+y=(-?\d+)\$이고, 둘째 식은 \$x\+y=(-?\d+)\$.*\$-(\d+)x-(\d+)\+y=(-?\d+)\$/
      .exec(item.content)!
      .map(Number);
  const [, shownP, positiveTerm, shownFirst] = /\$-(\d+)x\+(\d+)\+y=(-?\d+)\$/
    .exec(item.answer)!
    .map(Number);
  const [, x, y] = /\(x,y\)=\((-?[\d.]+),(-?[\d.]+)\)/
    .exec(item.answer)!
    .map(Number);
  const original: Residual = (x, y) => -p * (x - q) + y - first;
  const second: Residual = (x, y) => x + y - sum;
  expect(gridSolutions(original, second)).toEqual([[x, y]]);

  // Compare all coefficients by evaluating the three affine basis points.
  for (const [trialX, trialY] of [
    [0, 0],
    [1, 0],
    [0, 1],
  ]) {
    expect(-shownP * trialX + positiveTerm + trialY - shownFirst).toBe(
      original(trialX, trialY),
    );
  }
  expect(-wrongP * x - wrongTerm + y - wrongFirst).not.toBe(0);
  // Removing either equation admits a second pair satisfying the surviving one.
  expect(original(x + 1, y + p)).toBe(0);
  expect(second(x + 1, y + p)).not.toBe(0);
  expect(second(x + 1, y - 1)).toBe(0);
  expect(original(x + 1, y - 1)).not.toBe(0);
  return [x < 0, !Number.isInteger(x)];
}

function checkCollect(item: ExamStudyDraft) {
  const [, lx, ly, rx, ry, k, total] =
    /\$(\d+)x\+(\d+)y=(\d+)x\+(\d+)y([+-]\d+)\$이고, 둘째 식은 \$2x\+3y=(-?\d+)\$/
      .exec(item.content)!
      .map(Number);
  const [
    ,
    target,
    amount,
    other,
    offset,
    scale,
    reducedVariable,
    rhs,
    xText,
    yText,
  ] =
    /\$([xy])=(\d+)([xy])([+-]\d+)\$.*\$(\d+)([xy])=(-?\d+)\$.*\(x,y\)=\((-?\d+),(-?\d+)\)/.exec(
      item.answer,
    )!;
  const [x, y] = [Number(xText), Number(yText)];
  const original: Residual = (x, y) => lx * x + ly * y - (rx * x + ry * y + k);
  const second: Residual = (x, y) => 2 * x + 3 * y - total;
  expect(gridSolutions(original, second)).toEqual([[x, y]]);
  expect(other).toBe(reducedVariable);
  expect(target).not.toBe(other);

  const at = (input: number): Pair => {
    const output = Number(amount) * input + Number(offset);
    return target === "x" ? [output, input] : [input, output];
  };
  for (const input of [-2, 0, 3]) {
    expect(original(...at(input))).toBe(0);
    expect(Number(scale) * input - Number(rhs)).toBe(second(...at(input)));
  }

  const stepX = original(0, 1) - original(0, 0);
  const stepY = original(0, 0) - original(1, 0);
  expect(original(x + stepX, y + stepY)).toBe(0);
  expect(second(x + stepX, y + stepY)).not.toBe(0);
  expect(second(x + 3, y - 2)).toBe(0);
  expect(original(x + 3, y - 2)).not.toBe(0);
  // Deleting either unknown term on the first right-hand side rejects the answer.
  expect(original(x, y) + rx * x).not.toBe(0);
  expect(original(x, y) + ry * y).not.toBe(0);
  return target;
}

describe("J20303 basic written varied systems", () => {
  it("independently checks 64 signed and rational cases and their marking criteria", () => {
    const firstSign = new Set<boolean>();
    const rational = new Set<boolean>();
    const target = new Set<string>();
    for (const family of [repair, collect]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(
          family === repair ? 5 : 6,
        );
        if (family === repair) {
          const [negative, fractional] = checkRepair(item);
          firstSign.add(negative);
          rational.add(fractional);
        } else target.add(checkCollect(item));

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
            content: item.content.replace("둘째 식은", "둘째 답은"),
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
    expect(firstSign).toEqual(new Set([true, false]));
    expect(rational).toEqual(new Set([true, false]));
    expect(target).toEqual(new Set(["x", "y"]));
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20303",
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
      new Set([existing, repair.id, collect.id]),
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
      [1, "fd922bdc5ceccf316f438f0a37be756b0bfd7d22f86b62ce83d4764e26586e99"],
      [18, "5c3dfe93ee07fd29fe61f46002a4847bef5126c87abbc92c9707f110137acc06"],
      [79, "42c253ec1a40508105b9c9a02a2722ef1f70a276b7669cb42061ce7962e47065"],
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
        familyIds: [repair.id, collect.id],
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
        unit: { grade: course, chapter: "3. 방정식", section },
        difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
        figureSvg: null,
      });
    }
  }, 60_000);
});
