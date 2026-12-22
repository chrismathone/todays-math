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
import { m3LowerFactorizationApplications } from "@/lib/examStudy/families/reasoning/m3LowerFactorizationApplications";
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
      id: "factorization-applications-teacher",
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
const section = "인수분해의 응용";
const difficulty = "심화하";
const format = "서술형";
const [regroup, rectangle] = m3LowerFactorizationApplications.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-lower-near-square";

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

function checkRegroup(item: ExamStudyDraft) {
  const question = item.content;
  const [a, c, b, otherC, linear, constant, qB, qC] =
    /P=\(x\+(\d+)\)\(x\+(\d+)\+t\)\+\(x\+(\d+)\)\(x\+(\d+)\).*Q=x\^2\+(\d+)x\+(\d+)\+\(x\+(\d+)\)\(x\+(\d+)\+t\)/
      .exec(question)!
      .slice(1)
      .map(Number);
  const [, lower, loSign, hiSign, upper] =
    /\$(\d+)(\\le |<)Q-P(\\le |<)(\d+)\$/.exec(question)!;
  const min = Number(lower);
  const max = Number(upper);

  // Coefficients in descending order. Compare all three after
  // multiplying each displayed pair and summing like terms.
  const coeffs = (t: number) => {
    const p = [2, a! + c! + t + b! + otherC!, a! * (c! + t) + b! * otherC!];
    const q = [2, linear! + qB! + qC! + t, constant! + qB! * (qC! + t)];
    return q.map((v, i) => v - p[i]!);
  };
  const passes = (t: number, includeLow: boolean, includeHigh: boolean) => {
    const [square, linearTerm, diff] = coeffs(t);
    expect([square, linearTerm]).toEqual([0, 0]);
    return (
      (includeLow ? diff! >= min : diff! > min) &&
      (includeHigh ? diff! <= max : diff! < max)
    );
  };
  const values = Array.from({ length: max + 1 }, (_, i) => i + 1);
  const included = values.filter((t) =>
    passes(t, loSign !== "<", hiSign !== "<"),
  );
  expect(included.length).toBeGreaterThan(1);
  expect(item.answer).toBe(`$Q-P=${coeffs(1)[2]}t$, $t=${included.join(",")}$`);
  expect(values.filter((t) => passes(t, true, true))).toHaveLength(
    included.length + 1,
  );
  const below = included[0]! - 1;
  const above = included.at(-1)! + 1;
  expect(below).toBeGreaterThan(0);
  expect(passes(below, loSign !== "<", hiSign !== "<")).toBe(false);
  expect(passes(above, loSign !== "<", hiSign !== "<")).toBe(false);
  // Each adjacent natural number becomes admissible if its violated
  // boundary is removed while the other condition still applies.
  expect(coeffs(below)[2]).toBeLessThan(max);
  expect(coeffs(above)[2]).toBeGreaterThan(min);
  return [loSign, hiSign].join("|");
}

function checkRectangle(item: ExamStudyDraft) {
  const [oldSlope, oldConstant, newSlope, newConstant] =
    /원래 넓이는 \$x\^2\+(\d+)x\+(\d+)\$.*넓이가 \$x\^2\+(\d+)x\+(\d+)\$/
      .exec(item.content)!
      .slice(1)
      .map(Number);
  const old = (x: number) => x * x + oldSlope! * x + oldConstant!;
  const updated = (x: number) => x * x + newSlope! * x + newConstant!;
  const solutions: {
    width: number;
    height: number;
    d: number;
    expandedWidth: boolean;
  }[] = [];
  for (let width = 2; width <= oldConstant!; width++) {
    for (let height = 1; height < width; height++) {
      if (width * height !== old(0) || (width + 3) * (height + 3) !== old(3))
        continue;
      for (let d = 1; d <= newConstant!; d++) {
        for (const expandedWidth of [true, false]) {
          const w = width + (expandedWidth ? d : 0);
          const h = height + (expandedWidth ? 0 : d);
          if (w * h === updated(0) && (w + 4) * (h + 4) === updated(4)) {
            solutions.push({ width, height, d, expandedWidth });
          }
        }
      }
    }
  }
  expect(solutions).toHaveLength(1);
  const { width, height, d, expandedWidth } = solutions[0]!;
  const newWidth = width + (expandedWidth ? d : 0);
  const newHeight = height + (expandedWidth ? 0 : d);
  expect(item.answer).toBe(
    `${expandedWidth ? "가로" : "세로"} $${d}$만큼 증가, 가로 $x+${newWidth}$, 세로 $x+${newHeight}$`,
  );

  // If the new constant is omitted, enlarging the other side by the same
  // amount gives the same quadratic and linear coefficients.
  const altWidth = width + (expandedWidth ? 0 : d);
  const altHeight = height + (expandedWidth ? d : 0);
  expect(altWidth + altHeight).toBe(newSlope);
  expect(altWidth * altHeight).not.toBe(newConstant);
  // Without the initial orientation, swapping width and height preserves
  // both complete area polynomials and changes the answer's direction.
  expect((height + 2) * (width + 2)).toBe(old(2));
  expect((newHeight + 4) * (newWidth + 4)).toBe(updated(4));
  return [expandedWidth, Math.sign(newWidth - newHeight)].join("|");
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

describe("J30203 advanced-low written factorization applications", () => {
  it("solves all 80 printed combinations and verifies mandatory conditions and partial credit", () => {
    const limits = new Set<string>();
    const directions = new Set<string>();
    for (const [family, size, check, edges] of [
      [regroup, 32, checkRegroup, limits],
      [rectangle, 48, checkRectangle, directions],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < size; variant++) {
        const draft = family.generate(0, variant);
        prompts.add(draft.content);
        expect(draft.difficulty).toBe(difficulty);
        expect(draft.questionType).toBe(format);
        expect(draft.figureSpec).toBeNull();
        expect(draft.solution.split("\n")).toHaveLength(5);
        expect(draft.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        edges.add(check(draft));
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
    expect(limits).toEqual(new Set(["\\le |<", "<|\\le "]));
    expect(directions).toEqual(
      new Set(["true|1", "false|1", "false|0", "false|-1"]),
    );
  });

  it("delivers three structures on the real practice and print routes and prepares exact review requests", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30203",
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
    const all = [existing, regroup.id, rectangle.id];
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
        if (item.familyId === regroup.id) checkRegroup(item);
        if (item.familyId === rectangle.id) checkRectangle(item);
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
      familyIds: [regroup.id, rectangle.id],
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
          chapter: "2. 다항식의 곱셈과 인수분해",
          section,
        },
        difficulty,
        questionType: format,
        actualFormat: "descriptive",
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId, item.solution),
          item.rubric!,
        ),
      });
    }
  }, 30_000);
});
