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
import { m3BasicQuadraticSolving } from "@/lib/examStudy/families/reasoning/m3BasicQuadraticSolving";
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
      id: "quadratic-solving-written-teacher",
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
const section = "이차방정식의 풀이";
const difficulty = "기본";
const format = "서술형";
const [square, moving] = m3BasicQuadraticSolving.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-access-zero-product";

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

function checkSquare(item: ExamStudyDraft) {
  const [, offset, target] = /x\^2\+(\d+)=(\d+)/
    .exec(item.content)!
    .map(Number);
  if (target < offset) {
    // At x=0 the nonnegative square contributes its smallest possible
    // amount. If that already exceeds the right-hand side, no root exists.
    expect(item.answer).toBe("해가 없다.");
    expect(offset).toBeGreaterThan(target);
    expect(item.solution).toContain("왼쪽은");
    expect(item.solution).toContain("0$ 이상");
    return false;
  }
  const [, small, large] = /\$x=(-?\d+)\$ 또는 \$x=(\d+)\$/
    .exec(item.answer)!
    .map(Number);
  expect(small).toBeLessThan(0);
  expect(large).toBeGreaterThan(0);
  expect(small + large).toBe(0);
  // Substituting each candidate in the original equation proves both signs
  // are needed. A fixed positive square allows no third real root.
  expect(small ** 2 + offset).toBe(target);
  expect(large ** 2 + offset).toBe(target);
  expect(item.solution).toContain("(" + small + ")^2+" + offset);
  expect(item.solution).toContain(large + "^2+" + offset);
  return true;
}

function checkMoving(item: ExamStudyDraft) {
  const newEquation = /x\^2\+(\d+)x=(-?\d+)(x?)\$/.exec(item.content);
  if (item.parameters.negativeRight || item.parameters.zeroConstant) {
    expect(newEquation).not.toBeNull();
    const [, linear, right, hasX] = newEquation!;
    const [coefficient, other] = [Number(linear), Number(right)];
    const net = hasX ? coefficient - other : coefficient;
    const constant = hasX ? 0 : -other;
    const expectedRoots = Array.from(
      { length: 2 * net + 1 },
      (_, i) => i - net,
    ).filter((x) => x ** 2 + coefficient * x === (hasX ? other * x : other));
    const roots = [...item.answer.matchAll(/\$x=(-?\d+)\$/g)].map((match) =>
      Number(match[1]),
    );
    expect(roots).toEqual(expectedRoots);
    expect(roots).toHaveLength(2);
    expect(-(roots[0] + roots[1])).toBe(net);
    expect(roots[0] * roots[1]).toBe(constant === 0 ? -0 : constant);
    expect(item.solution).toContain(`x^2+${net}x`);
    return;
  }
  const [, linear, targetText, shownLinear, shownTarget] =
    /x\^2\+(\d*)x=(\d+).*x\^2\+(\d*)x\+(\d+)=0/.exec(item.content)!;
  const [, correctedLinear, correctedTarget, negativeRoot, positiveRoot] =
    /x\^2\+(\d*)x-(\d+)=0.*\$x=(-?\d+)\$ 또는 \$x=(\d+)\$/.exec(item.answer)!;
  const coefficient = Number(linear || "1");
  const shownCoefficient = Number(shownLinear || "1");
  const correctCoefficient = Number(correctedLinear || "1");
  const [target, shownConstant, correctConstant, small, large] = [
    targetText,
    shownTarget,
    correctedTarget,
    negativeRoot,
    positiveRoot,
  ].map(Number);
  expect(shownCoefficient).toBe(coefficient);
  expect(shownConstant).toBe(target);
  expect(correctCoefficient).toBe(coefficient);
  expect(correctConstant).toBe(target);
  expect(small).toBeLessThan(0);
  expect(large).toBeGreaterThan(0);
  // Using the sum and product of the printed roots reconstructs the
  // corrected monic polynomial independently of the displayed factorization.
  expect(-(small + large)).toBe(coefficient);
  expect(small * large).toBe(-target);
  for (const root of [small, large]) {
    expect(root ** 2 + coefficient * root).toBe(target);
    // Keeping the recorded plus sign leaves a nonzero remainder at each
    // genuine root, so the recorded equation loses both solutions.
    expect(root ** 2 + shownCoefficient * root + shownConstant).toBe(
      2 * target,
    );
  }
  expect(item.solution).toContain("(x-" + large + ")(x+" + -small + ")=0");
  expect(item.solution).toContain("원래 식에");
  return coefficient;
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

describe("J30301 basic written quadratic solving", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const signs = new Set<boolean>();
    const coefficients = new Set<number>();
    for (const family of [square, moving]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const size = family === square ? 32 : 64;
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(draft.figureSpec).toBeNull();
        if (family === square) signs.add(checkSquare(draft));
        else {
          const coefficient = checkMoving(draft);
          if (coefficient !== undefined) coefficients.add(coefficient);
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
    expect(signs).toEqual(new Set([true, false]));
    expect(coefficients).toEqual(new Set([1, 2, 3, 4]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30301",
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
    const all = [existing, square.id, moving.id];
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
        if (item.familyId === square.id) checkSquare(item);
        if (item.familyId === moving.id) checkMoving(item);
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

    // Already issued recipes from 039862263 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "9a719eb9bb5601e2c1beb9e46f87e033798599be132aca3600777317245d456d"],
      [18, "0ee8bcc3b07599f28180771d1e83834e6d81cb79b804b5974abe645296d47aeb"],
      [79, "3e3e7c137c492d718b82c01b571d978ae94d0aa4431f6b3b162b01be43f5c80e"],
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
      familyIds: [square.id, moving.id],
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
          chapter: "3. 이차방정식",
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
