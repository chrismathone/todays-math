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
import { m2BasicSpecialSystems } from "@/lib/examStudy/families/reasoning/m2BasicSpecialSystems";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "special-systems-written-teacher",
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
const section = "해가 특수한 연립방정식";
const difficulty = "기본";
const format = "서술형";
const [replace, shared] = m2BasicSpecialSystems.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-access-zero-sentence";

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
const grid = Array.from({ length: 121 }, (_, i) => (i - 60) / 2);

function checkZeroReplacement(item: ExamStudyDraft) {
  const [, ax, ay, c, bx, by, d] =
    /첫째 식은 \$(\d+)x\+(\d+)y=(-?\d+)\$이고, 둘째 식은 \$(\d+)x\+(\d+)y=(-?\d+)\$/
      .exec(item.content)!
      .map(Number);
  const [, variable, fixedText] = /해 중 \$([xy])=(-?\d+)\$/.exec(
    item.content,
  )!;
  const [, x, y] = /\(x,y\)=\((-?[\d.]+),(-?[\d.]+)\)/
    .exec(item.answer)!
    .map(Number);
  const fixed = Number(fixedText);
  const first = (x: number, y: number) => ax * x + ay * y - c;
  const second = (x: number, y: number) => bx * x + by * y - d;
  const fixedPair = (value: number): Pair =>
    variable === "x" ? [fixed, value] : [value, fixed];

  expect(grid.filter((value) => first(...fixedPair(value)) === 0)).toEqual([
    variable === "x" ? y : x,
  ]);
  expect(first(x, y)).toBe(0);
  expect(second(x, y)).not.toBe(0);

  // The two residuals differ by a nonzero constant for every input.
  // Evaluate at affine basis points to establish this independently of
  // the author's selected pair.
  const offset = second(0, 0) - first(0, 0);
  expect(offset).not.toBe(0);
  expect(second(0, 1) - first(0, 1)).toBe(offset);
  expect(second(1, 0) - first(1, 0)).toBe(offset);

  // A nonzero multiplication preserves the original second condition.
  for (const multiplier of [-3, 1, 2]) {
    expect(multiplier * second(x, y)).not.toBe(0);
  }
  // Without the fixed coordinate or the unchanged first row, the required
  // witness pair is no longer unique.
  expect(first(x + ay, y - ax)).toBe(0);
  expect(first(...fixedPair((variable === "x" ? y : x) + 1))).not.toBe(0);
  expect(
    Math.abs(0 * second(...fixedPair((variable === "x" ? y : x) + 1))),
  ).toBe(0);
  expect(Math.abs(0 * second(x, y))).toBe(0);
  return variable;
}

function checkShared(item: ExamStudyDraft) {
  const [, mText, fixedKey, variable, nText] =
    /\$(-?\d+)([xy])\+a([xy])=c\$이고, 둘째 식은 \$(-?\d+)/.exec(item.content)!;
  const [, x1, y1, x2, y2] =
    /순서쌍은 \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$/
      .exec(item.content)!
      .map(Number);
  const m = Number(mText);
  const n = Number(nText);
  const witnesses: Pair[] = [
    [x1, y1],
    [x2, y2],
  ];
  const fixed = fixedKey === "x" ? x1 : y1;
  const row = (weight: number, coefficient: number, [x, y]: Pair) =>
    fixedKey === "x"
      ? weight * x + coefficient * y
      : coefficient * x + weight * y;

  // Derive each unknown coefficient by independently retaining only candidates
  // that give the same right-hand side for the two observed solutions.
  for (const weight of [m, n]) {
    expect(
      grid.filter(
        (candidate) =>
          row(weight, candidate, witnesses[0]) ===
          row(weight, candidate, witnesses[1]),
      ),
    ).toEqual([0]);
  }

  expect(item.answer).toContain("$a=b=0$");
  expect(item.answer).toContain(
    fixedKey === "x" ? "(x,y)=(" + fixed + ",t)" : "(x,y)=(t," + fixed + ")",
  );
  for (const t of [-10, 0, 11]) {
    const pair: Pair = fixedKey === "x" ? [fixed, t] : [t, fixed];
    expect(row(m, 0, pair)).toBe(row(m, 0, witnesses[0]));
    expect(row(n, 0, pair)).toBe(row(n, 0, witnesses[0]));
  }
  const wrongFixed: Pair = fixedKey === "x" ? [fixed + 1, 0] : [0, fixed + 1];
  expect(row(m, 0, wrongFixed)).not.toBe(row(m, 0, witnesses[0]));

  // With either witness removed, nonzero coefficients are possible:
  // choose both right-hand sides by substitution of the one retained pair.
  for (const [index, kept] of witnesses.entries()) {
    const missing = witnesses[1 - index];
    const c = row(m, 1, kept);
    const d = row(n, -2, kept);
    expect(row(m, 1, missing)).not.toBe(c);
    expect(row(n, -2, missing)).not.toBe(d);
  }
  return variable;
}

describe("J20305 basic written special systems", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const fixedReplacement = new Set<string>();
    const freeWitness = new Set<string>();
    for (const family of [replace, shared]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === replace)
          fixedReplacement.add(checkZeroReplacement(item));
        else freeWitness.add(checkShared(item));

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
    expect(fixedReplacement).toEqual(new Set(["x", "y"]));
    expect(freeWitness).toEqual(new Set(["x", "y"]));
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20305",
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
      new Set([existing, replace.id, shared.id]),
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
      [1, "5e5773e7b628917e4ba13dff96b1d311ae5dc4910f79677691db740d7aa8aa3d"],
      [18, "1d575164e34ab8603565a36bd4d46d1a25efd52cce3c198bf59a37d73be3937b"],
      [79, "c2cd70e0e915ba982080f94372f31356d42a2904cdbd240f902c63c1e921704c"],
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
        familyIds: [replace.id, shared.id],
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
