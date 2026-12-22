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
import { m3BasicQuadraticGeneral } from "@/lib/examStudy/families/reasoning/m3BasicQuadraticGeneral";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "quadratic-general-written-teacher",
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
const section = "이차함수 y=ax^2+bx+c의 그래프";
const difficulty = "기본";
const format = "서술형";
const [sharedAxis, translatedCrossings] = m3BasicQuadraticGeneral.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-standard";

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

function axisByReflection(a: number, b: number, c: number) {
  const value = (x: number) => a * x * x + b * x + c;
  const matches = integers(-24, 24)
    .map((n) => n / 2)
    .filter((h) =>
      [1, 2, 3].every(
        (distance) => value(h - distance) === value(h + distance),
      ),
    );
  expect(matches).toHaveLength(1);
  return matches[0]!;
}

function checkSharedAxis(item: ExamStudyDraft) {
  const [first, second, firstCandidate, secondCandidate] = [
    ...item.content.matchAll(/\$([^$]+)\$/g),
  ]
    .map(([, math]) => math)
    .filter((math) => math !== "k");
  const [, quadratic, linear] = /y=(-?\d*)x\^2([+-]\d+)x\+3/.exec(first!)!;
  const a = quadratic === "" ? 1 : Number(quadratic);
  const b = Number(linear);
  const [, leading] = /y=(\d+)x\^2\+kx-2/.exec(second!)!;
  const other = Number(leading);
  const choices = [Number(firstCandidate), Number(secondCandidate)];
  const axis = axisByReflection(a, b, 3);
  const hits = choices.filter((k) => axisByReflection(other, k, -2) === axis);
  expect(hits).toHaveLength(1);
  expect(item.answer).toBe(`$k=${hits[0]}$이고 공통 대칭축은 $x=${axis}$이다.`);

  // If the two axes may differ, both nonzero candidates define real graphs.
  expect(
    choices.every((k) => Number.isFinite(axisByReflection(other, k, -2))),
  ).toBe(true);
  // Without the first linear coefficient, either second graph can be matched
  // by a different first graph with the same leading term and intercept.
  for (const k of choices) {
    const alternateAxis = axisByReflection(other, k, -2);
    const alternateB = -2 * a * alternateAxis;
    expect(axisByReflection(a, alternateB, 3)).toBe(alternateAxis);
  }
  // Without the second leading coefficient, scaling it and k together
  // preserves the axis while changing the required k.
  expect(axisByReflection(2 * other, 2 * hits[0]!, -2)).toBe(axis);
  expect(2 * hits[0]!).not.toBe(hits[0]);
  return choices.indexOf(hits[0]!);
}

function checkTranslatedCrossings(item: ExamStudyDraft) {
  const [, cText, yText, leftText, rightText, interceptText] =
    /y=ax\^2\+bx([+-]\d+)\$.*직선 \$y=(-?\d+)\$.*\$(-?\d+),\\ (-?\d+)\$.*값은 \$(-?\d+)\$/.exec(
      item.content,
    )!;
  const [c, y, left, right, nextIntercept] = [
    cText,
    yText,
    leftText,
    rightText,
    interceptText,
  ].map(Number) as [number, number, number, number, number];
  // The printed chord alone is the root pair of f(x)-y. Recover the entire
  // polynomial in factored form from the original y-intercept.
  const scale = (c - y) / (left * right);
  expect(Math.abs(scale)).toBe(1);
  const translated = (x: number) =>
    scale * (x - left) * (x - right) + nextIntercept - scale * left * right;
  expect(translated(0)).toBe(nextIntercept);
  const movedHeight = translated(left);
  expect(translated(right)).toBe(movedHeight);
  const roots = integers(-12, 12).filter((x) => translated(x) === 0);
  expect(roots).toHaveLength(2);
  expect(roots.includes(left) && roots.includes(right)).toBe(movedHeight === 0);
  expect(item.answer).toContain(
    `$(${left},${movedHeight})$, $(${right},${movedHeight})$`,
  );
  expect(item.answer).toContain(
    movedHeight === 0 ? "교점이 된다" : "교점이 되지 않는다",
  );
  expect(item.answer).toContain(`원래 높이는 $${y - movedHeight}$`);

  // Doubling the original parabola's scale from the recorded chord changes
  // the old intercept. With that intercept removed it fits the remaining
  // records, but the new height of the two points is different.
  const otherScale = scale * 2;
  const otherOld = (x: number) => otherScale * (x - left) * (x - right) + y;
  const otherMoved = (x: number) => otherOld(x) - otherOld(0) + nextIntercept;
  expect([otherOld(left), otherOld(right), otherMoved(0)]).toEqual([
    y,
    y,
    nextIntercept,
  ]);
  expect(otherMoved(left)).not.toBe(movedHeight);
  // With no final intercept, either a translation that lands on the x-axis
  // or one that places both points one unit above it fits the old graph.
  expect(translated(left) - movedHeight).toBe(0);
  expect(translated(right) - movedHeight + 1).toBe(1);
  // Without a vertical-only move, preserve the final intercept with a
  // horizontal shift and an adjusted vertical shift. The point x's change.
  const old = (x: number) => scale * (x - left) * (x - right) + y;
  const diagonalShift = nextIntercept - old(-1);
  const movedDiagonally = (x: number) => old(x - 1) + diagonalShift;
  expect(movedDiagonally(0)).toBe(nextIntercept);
  expect(movedDiagonally(left + 1)).toBe(y + diagonalShift);
  expect([left + 1, right + 1]).not.toEqual([left, right]);
  // Without the recorded chord the intercepts stay unchanged for a height
  // check at a different pair. This yields a different image of the pair.
  const anotherX = left - 1;
  const reflectedX = right + 1;
  expect(old(anotherX)).toBe(old(reflectedX));
  expect(translated(anotherX)).not.toBe(movedHeight);
  return movedHeight === 0;
}

describe("J30402 basic written general-form quadratics", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const candidatePositions = new Set<number>();
    const crossingBranches = new Set<boolean>();
    for (const family of [sharedAxis, translatedCrossings]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === sharedAxis)
          candidatePositions.add(checkSharedAxis(item));
        else crossingBranches.add(checkTranslatedCrossings(item));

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
        for (const [, equation] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(candidatePositions).toEqual(new Set([0, 1]));
    expect(crossingBranches).toEqual(new Set([false, true]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30402",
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
      new Set([existing, sharedAxis.id, translatedCrossings.id]),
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
      [1, "6d9d0d9f68a1d1ebf4b39e451622726d2451d5cef1e8e74aefa4cf777b10d288"],
      [18, "808feb9f24ddd64b1db8df451fde20fcdad158840aa07c7456a8b1694fe07f5d"],
      [79, "7832918b2f0cf96fb1fe5d308f400b45bf4b512a3d97486faf919f50a7cd5cb5"],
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
        familyIds: [sharedAxis.id, translatedCrossings.id],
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
    expect(first.every((row) => row.figureSvg === null)).toBe(true);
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
        unit: { grade: course, chapter: "4. 이차함수", section },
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
