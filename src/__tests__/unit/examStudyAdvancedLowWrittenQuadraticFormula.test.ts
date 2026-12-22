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
import { m3LowerQuadraticFormula } from "@/lib/examStudy/families/reasoning/m3LowerQuadraticFormula";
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
      id: "quadratic-formula-written-teacher",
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
const section = "이차방정식의 근의 공식과 응용";
const difficulty = "심화하";
const format = "서술형";
const [location, division] = m3LowerQuadraticFormula.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-formula";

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

function realRoots(b: number, c: number) {
  const discriminant = b * b - 4 * c;
  if (discriminant < 0) return [];
  const root = Math.sqrt(discriminant);
  return [...new Set([(-b - root) / 2, (-b + root) / 2])];
}

function valueOf(expression: string) {
  if (/^-?\d+$/.test(expression)) return Number(expression);
  const [, integer, sign, scale, radicand] =
    /^(-?\d+)([+-])(\d*)\\sqrt\{(\d+)\}$/.exec(expression)!;
  return (
    Number(integer) +
    (sign === "-" ? -1 : 1) * (Number(scale) || 1) * Math.sqrt(Number(radicand))
  );
}

function matchValues(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  const sorted = [...actual].sort((a, b) => a - b);
  const ordered = [...expected].sort((a, b) => a - b);
  sorted.forEach((value, i) => expect(value).toBeCloseTo(ordered[i]!, 10));
}

function checkLocation(item: ExamStudyDraft) {
  const [center, b, negativeC, near, other] =
    /\$x\$와 \$(\d+)\$ 사이의 거리를.*y\^2\+(\d+)y-(\d+)=0.*\$x\$는 \$(\d+)\$에 \$(\d+)\$보다/
      .exec(item.content)!
      .slice(1)
      .map(Number) as [number, number, number, number, number];
  const printed = [...item.answer.matchAll(/\$([xy])=([^$]+)\$/g)];
  const ys = printed
    .find(([, variable]) => variable === "y")![2]!
    .split(",")
    .map(valueOf);
  const xs = printed
    .filter(([, variable]) => variable === "x")
    .map(([, , x]) => valueOf(x!));
  const expected = realRoots(b, -negativeC);
  matchValues(ys, expected);
  const validDistances = expected.filter((value) => value >= 0);
  expect(validDistances).toHaveLength(1);
  const distance = validDistances[0]!;
  const positions = [center - distance, center + distance];
  const midpoint = (near + other) / 2;
  const allowed = positions.filter((x) =>
    near < other ? x < midpoint : x > midpoint,
  );
  matchValues(xs, allowed);
  expect(xs).toHaveLength(1);
  expect(Math.abs(xs[0]! - center)).toBeCloseTo(distance, 9);
  expect(Math.abs(xs[0]! - near)).toBeLessThan(Math.abs(xs[0]! - other));
  // Dropping the last condition admits the other location at the same distance.
  const otherPosition = positions.find((x) => Math.abs(x - xs[0]!) > 1e-9)!;
  expect(Math.abs(otherPosition - center)).toBeCloseTo(distance, 9);
  expect(Math.abs(otherPosition - near)).toBeGreaterThan(
    Math.abs(otherPosition - other),
  );
  return [near < other, midpoint < center].join(":");
}

function checkDivision(item: ExamStudyDraft) {
  const [second, p, q] = /\$k=0\$과 \$k=(-?\d+)\$.*\(x-(\d+)\)\(x-(\d+)\)=k/
    .exec(item.content)!
    .slice(1)
    .map(Number) as [number, number, number];
  const [firstText, secondText] = [
    ...item.answer.matchAll(/\$x=([^$]+)\$/g),
  ].map(([, values]) => values!.split(",").map(valueOf));
  const before = realRoots(-p - q, p * q);
  const after = realRoots(-p - q, p * q - second);
  matchValues(firstText!, before);
  matchValues(secondText ?? [], after);
  expect(before.filter((x) => x === p)).toEqual([p]);
  expect(before.filter((x) => x !== p)).toEqual([q]);
  expect(after.every((x) => x !== p)).toBe(true);
  for (const x of after) expect((x - p) * (x - q)).toBeCloseTo(second, 10);
  // Ignoring the zero-divisor exception discards a genuine root for k=0.
  expect((p - p) * (p - q)).toBeCloseTo(0);
  expect((p - p) * (p - q)).not.toBe(second);
  expect(item.answer).toMatch(new RegExp(`\\$${p}\\$(?:을|를) 놓친다`));
  expect(item.answer).toContain(
    after.length > 0 ? "빠지는 근이 없다" : "실근이 없다",
  );
  return after.length;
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

describe("J30302 advanced-low written quadratic formula", () => {
  it("independently re-solves every case, verifies removed conditions and validates partial-credit evidence", () => {
    const locations = new Set<string>();
    const counts = new Set<number>();
    for (const family of [location, division]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const size = family === division ? 48 : 32;
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.figureSpec).toBeNull();
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        if (family === location) locations.add(checkLocation(draft));
        else counts.add(checkDivision(draft));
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
    expect(locations).toEqual(
      new Set(["true:true", "true:false", "false:true", "false:false"]),
    );
    expect(counts).toEqual(new Set([0, 1, 2]));
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30302",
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
    const all = [existing, location.id, division.id];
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
        if (item.familyId === location.id) checkLocation(item);
        if (item.familyId === division.id) checkDivision(item);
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
      familyIds: [location.id, division.id],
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
