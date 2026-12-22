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
import { m3BasicQuadraticExtrema } from "@/lib/examStudy/families/reasoning/m3BasicQuadraticExtrema";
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
      id: "quadratic-extrema-written-teacher",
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
const section = "이차함수의 최댓값과 최솟값";
const difficulty = "기본";
const format = "서술형";
const [bounded, paired] = m3BasicQuadraticExtrema.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-table-limit";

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

function checkBounded(item: ExamStudyDraft) {
  const [, left, right, coefficient, offset, constant, kind, first, second] =
    /\$(-?\d+)\\le x\\le (-?\d+)\$.*\$y=(-?\d+)\(x([+-]\d+)\)\^2([+-]\d+)\$.*(최댓값|최솟값)의 후보는 \$(-?\d+)\$, \$(-?\d+)\$/.exec(
      item.content,
    )!;
  const [, answerKind, answerValue, answerInput] =
    /(최댓값|최솟값)은 \$(-?\d+)\$.*\$x=(-?\d+)\$/.exec(item.answer)!;
  const a = Number(coefficient);
  const h = -Number(offset);
  const k = Number(constant);
  const l = Number(left);
  const r = Number(right);
  const x = Number(answerInput);
  const y = Number(answerValue);
  const highest = kind === "최댓값";
  expect(answerKind).toBe(kind);
  expect([Number(first), Number(second)]).toContain(y);
  expect(x).toBeGreaterThanOrEqual(l);
  expect(x).toBeLessThanOrEqual(r);

  // Expand the printed function and check all half-integer probes, including both ends.
  const at = (t: number) => a * t * t - 2 * a * h * t + a * h * h + k;
  expect(at(x)).toBe(y);
  for (let t = l; t <= r; t += 0.5) {
    if (t !== x) expect((highest ? 1 : -1) * (y - at(t))).toBeGreaterThan(0);
  }
  // The squared-distance difference factors as (t-x)(t+x-2h), so the
  // endpoint/vertex claim also holds between probes over the whole segment.
  expect(highest ? -a : a).toBeGreaterThan(0);
  const location =
    h < l
      ? "left"
      : h > r
        ? "right"
        : h === l || h === r
          ? "included end"
          : "interior";
  if (location === "left") {
    expect(x).toBe(l);
    expect(x + l - 2 * h).toBeGreaterThan(0);
  } else if (location === "right") {
    expect(x).toBe(r);
    expect(x + r - 2 * h).toBeLessThan(0);
  } else {
    expect(x).toBe(h);
    // An attainable vertex is better than the stated other candidate.
    const competitor = [Number(first), Number(second)].find(
      (value) => value !== y,
    )!;
    expect((highest ? 1 : -1) * (y - competitor)).toBeGreaterThan(0);
  }
  if (h < l || h > r) {
    // Dropping the printed interval admits the vertex and changes the answer.
    expect((highest ? 1 : -1) * (at(h) - y)).toBeGreaterThan(0);
  } else {
    // Excluding the vertex would make the claimed value unattainable.
    expect(at(h - 1)).not.toBe(y);
    expect(at(h + 1)).not.toBe(y);
  }
  const other = x === l ? r : l;
  // A reversed coefficient reverses the preference over an allowed competitor.
  expect((highest ? 1 : -1) * (2 * k - y - (2 * k - at(other)))).toBeLessThan(
    0,
  );
  return location;
}

function checkPaired(item: ExamStudyDraft) {
  const [, aText, offset, kText, first, second] =
    /\$f\(x\)=(-?\d+)\(x([+-]\d+)\)\^2([+-]\d+)\$.*\$g\(x\)=m-f\(x\)\$.*함수 \$f\$의 (최댓값|최솟값)과 함수 \$g\$의 (최댓값|최솟값)/.exec(
      item.content,
    )!;
  const [, shift, input, value] =
    /\$m=(-?\d+)\$.*\$x=(-?\d+)\$.*함숫값 \$(-?\d+)\$/.exec(item.answer)!;
  const a = Number(aText),
    b = 2 * a * Number(offset),
    c = a * Number(offset) ** 2 + Number(kText);
  const f = (t: number) => (a * t + b) * t + c;
  const g = (t: number) => (-a * t - b) * t + Number(shift) - c;
  const x = Number(input);
  expect(first).not.toBe(second);
  expect(f(x)).toBe(Number(value));
  expect(g(x)).toBe(Number(value));
  expect(f(x - 1)).toBe(f(x + 1));
  const direction = first === "최댓값" ? 1 : -1;
  for (const t of [x - 4, x - 1, x + 1, x + 3]) {
    expect(direction * (f(x) - f(t))).toBeGreaterThan(0);
    expect(direction * (g(t) - g(x))).toBeGreaterThan(0);
  }
  // Without equality, shifting g by one preserves its extremizing input but
  // leaves the shift undetermined. Changing subtraction to addition breaks
  // the claimed opposite extremum at either side of x.
  expect(g(x) + 1).not.toBe(f(x));
  const wrong = (t: number) => Number(shift) + f(t);
  expect(direction * (wrong(x + 1) - wrong(x))).toBeLessThan(0);
  return first;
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

describe("J30403 basic written quadratic extrema", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", async () => {
    const locations = new Set<string>();
    const firstExtrema = new Set<string>();
    for (const family of [bounded, paired]) {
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
        if (family === bounded) locations.add(checkBounded(draft));
        else firstExtrema.add(checkPaired(draft));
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
    expect(locations).toEqual(
      new Set(["left", "right", "included end", "interior"]),
    );
    expect(firstExtrema).toEqual(new Set(["최솟값", "최댓값"]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30403",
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
    const all = [existing, bounded.id, paired.id];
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
        if (item.familyId === bounded.id) checkBounded(item);
        if (item.familyId === paired.id) checkPaired(item);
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

    // Already issued recipes from f674d2529 must also resolve on the print route.
    for (const [seed, expectedDigest] of [
      [1, "6a529cbfb62a2d332dd0e20246e81367553236914ce7d4efada3bc61050503c4"],
      [18, "331376d324d78f6dfd1d457876177e214dad811f57f4e7abd18f40f62eabf134"],
      [79, "48b9a30969b97b1ad0fe346c54228d60241398d513eec800c3022e7e96f74e8b"],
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
      familyIds: [bounded.id, paired.id],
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
          chapter: "4. 이차함수",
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
