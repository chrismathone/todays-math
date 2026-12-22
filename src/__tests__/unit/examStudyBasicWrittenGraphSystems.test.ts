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
import { m2BasicGraphSystems } from "@/lib/examStudy/families/reasoning/m2BasicGraphSystems";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "line-graph-systems-written-teacher",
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
const section = "일차함수의 그래프와 연립방정식의 해";
const difficulty = "기본";
const format = "서술형";
const [points, axis] = m2BasicGraphSystems.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-c-intersection";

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

function checkRecords(item: ExamStudyDraft) {
  const [, m, u, n, v] =
    /첫째 직선의 방정식은 \$(\d+)x\+y=(-?\d+)\$이고, 둘째 직선의 방정식은 \$(\d+)x-y=(-?\d+)\$/
      .exec(item.content)!
      .map(Number);
  const candidates = [
    ...item.content.matchAll(/\\mathrm\{([PQR])\}\((-?\d+),(-?\d+)\)/g),
  ].map(([, label, x, y]) => ({ label, x: Number(x), y: Number(y) }));
  const [, label, xText, yText] =
    /교점은 점 \$\\mathrm\{([PQR])\}\$이고, 공통해는 \$\(x,y\)=\((-?\d+),(-?\d+)\)/.exec(
      item.answer,
    )!;
  const x = Number(xText);
  const y = Number(yText);
  // Eliminate y from the two original equations independently of the
  // author's candidate-membership rule.
  expect(x).toBe((u + v) / (m + n));
  expect(y).toBe(n * x - v);
  expect(candidates.find((candidate) => candidate.label === label)).toEqual({
    label,
    x,
    y,
  });
  const onFirst = candidates.filter((point) => point.y === u - m * point.x);
  const onSecond = candidates.filter((point) => point.y === n * point.x - v);
  // Each equation alone would admit another record.
  expect(onFirst).toHaveLength(2);
  expect(onSecond).toHaveLength(2);
  expect(onFirst.filter((point) => onSecond.includes(point))).toEqual([
    { label, x, y },
  ]);
  return label;
}

function checkAxis(item: ExamStudyDraft) {
  const [, m, p, n, q, sum] =
    /\$(\d+)x\+(\d+)y=a\$와 \$-(\d+)x\+(\d+)y=b\$.*\$a\+b=(-?\d+)\$/
      .exec(item.content)!
      .map(Number);
  const [, y, a, b] = /\(x,y\)=\(0,(-?\d+)\).*a=(-?\d+)\$, \$b=(-?\d+)/
    .exec(item.answer)!
    .map(Number);
  const left = (x: number, y: number) => m * x + p * y;
  const right = (x: number, y: number) => -n * x + q * y;
  expect(p).not.toBe(q);
  const candidates = Array.from({ length: 41 }, (_, i) => i - 20).filter(
    (candidate) => left(0, candidate) + right(0, candidate) === sum,
  );
  expect(candidates).toEqual([y]);
  expect(left(0, y)).toBe(a);
  expect(right(0, y)).toBe(b);
  expect(m * q + n * p).toBeGreaterThan(0);
  // Dropping the axis condition leaves a different point and two new
  // constants with the same total. Dropping the total frees the height.
  const xOffAxis = p + q;
  const yOffAxis = y - (m - n);
  expect(left(xOffAxis, yOffAxis) + right(xOffAxis, yOffAxis)).toBe(sum);
  expect(left(0, y + 1) + right(0, y + 1)).not.toBe(sum);
  expect(
    left(xOffAxis, yOffAxis) !== a || right(xOffAxis, yOffAxis) !== b,
  ).toBe(true);
  return y < 0;
}

describe("J20409 basic written line graphs and systems", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const selected = new Set<string>();
    const negativeHeight = new Set<boolean>();
    for (const family of [points, axis]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === points) selected.add(checkRecords(item));
        else negativeHeight.add(checkAxis(item));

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
            content: item.content.replace("공통해", "공통점"),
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
    expect(selected).toEqual(new Set(["P", "Q", "R"]));
    expect(negativeHeight).toEqual(new Set([true, false]));
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20409",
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
    expect(new Set(familyIds)).toEqual(new Set([existing, points.id, axis.id]));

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
      [1, "c424c4fe76f5bea8c0a9b05877496ac868db46c76c5ac67994ea6c4ffdd033eb"],
      [18, "fd0af399974fe1211aedd3131a4ff6a22a0af54e23e329fb217dfb07f291c7f2"],
      [79, "59cdb9526069980481f61f432e37e0b8647f547d123a2bb13a64c72e0232cc48"],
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
        familyIds: [points.id, axis.id],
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
        unit: { grade: course, chapter: "4. 함수", section },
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
