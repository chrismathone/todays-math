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
import { m1BasicDirectProportionGraph } from "@/lib/examStudy/families/reasoning/m1BasicDirectProportionGraph";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "direct-proportion-graph-written-teacher",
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
const section = "정비례 관계 y=ax의 그래프";
const difficulty = "기본";
const format = "서술형";
const [table, span] = m1BasicDirectProportionGraph.map(createReasoningFamily);
const existing = "reasoning-m1-lesson-access-which-quadrants";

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

function checkTable(item: ExamStudyDraft) {
  const [, xRow, yRow] =
    /\\begin\{array\}\{c\|rrr\}x&([^\\]+)\\\\ \\hline y&([^\\]+)\\end\{array\}/.exec(
      item.content,
    )!;
  const xs = xRow.split("&").map(Number);
  const ys = yRow.split("&").map(Number);
  const points = xs.map((x, index) => ({ x, y: ys[index] }));
  expect(xs[1]).toBe(0);
  expect(xs[0]).toBeLessThan(0);
  expect(xs[2]).toBeGreaterThan(0);
  const slopes = Array.from({ length: 19 }, (_, i) => i - 9).filter(
    (a) => a !== 0,
  );
  const passing = (points: { x: number; y: number }[], values = slopes) =>
    values.filter((a) => points.every(({ x, y }) => a * x === y));
  const candidates = passing(points);
  const [, written] = /식은 \$y=(-?\d+)x\$/.exec(item.answer) ?? [];

  if (candidates.length === 1) {
    expect(Number(written)).toBe(candidates[0]);
    for (const index of [0, 1, 2]) {
      expect(
        passing(
          points.map((point, i) =>
            i === index ? { ...point, y: point.y + 1 } : point,
          ),
        ),
      ).toEqual([]);
    }
    return "valid";
  }

  expect(candidates).toEqual([]);
  expect(written).toBeUndefined();
  expect(item.answer).toContain("세 점을 모두 지나는 정비례 그래프는 없다");
  if (ys[1] !== 0) {
    expect(passing(points.filter((point) => point.x !== 0))).toHaveLength(1);
    expect(item.answer).toContain("세로 좌표도 영");
    return "origin";
  }
  if (ys.every((y) => y === 0)) {
    expect(passing(points, [...slopes, 0])).toEqual([0]);
    expect(item.answer).toContain("일정한 비율이 영");
    return "zero";
  }
  // Without either one of the two nonzero coordinates, the other point
  // and the origin can be extended to a proportional graph.
  const afterFirst = passing(points.slice(1));
  const afterLast = passing(points.slice(0, 2));
  expect(afterFirst).toHaveLength(1);
  expect(afterLast).toHaveLength(1);
  expect(afterFirst).not.toEqual(afterLast);
  expect(item.answer).toContain("나눈 값이 서로 다르다");
  return "ratio";
}

function checkSpan(item: ExamStudyDraft) {
  const [, x, y] = /\\mathrm\{P\}\$의 좌표는 \$\((-?\d+),(-?\d+)\)\$/
    .exec(item.content)!
    .map(Number);
  const [, span] = /가로 좌표의 차의 절댓값은 \$(\d+)\$/
    .exec(item.content)!
    .map(Number);
  const [, qx, qy] = /\\mathrm\{Q\}\$의 좌표는 \$\((-?\d+),(-?\d+)\)\$/
    .exec(item.answer)!
    .map(Number);
  expect(item.content).toContain("서로 반대쪽");
  const allPossibleX = Array.from({ length: 61 }, (_, i) => i - 30).filter(
    (n) => Math.abs(n - x) === span,
  );
  expect(allPossibleX).toHaveLength(2);
  expect(allPossibleX.filter((n) => x * n < 0)).toEqual([qx]);
  const commonRay = (a: number, b: number) => x * b === y * a;
  const actualY = Array.from({ length: 201 }, (_, i) => i - 100).filter((n) =>
    commonRay(qx, n),
  );
  expect(actualY).toEqual([qy]);
  // Removing the opposite-side condition admits a different point on the
  // same graph. Without the horizontal distance a reflected point fits.
  const otherX = allPossibleX.find((n) => n !== qx)!;
  expect(Number.isInteger((y * otherX) / x)).toBe(true);
  expect(commonRay(otherX, (y * otherX) / x)).toBe(true);
  expect(commonRay(-x, -y)).toBe(true);
  expect(Math.abs(-x - x)).not.toBe(span);
  expect(qx).not.toBe(-x);
  return [x < 0, y * x > 0];
}

describe("J10404 basic written direct proportion graphs", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const verdicts = new Set<string>();
    const directions = new Set<string>();
    for (const family of [table, span]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === table) verdicts.add(checkTable(item));
        else directions.add(checkSpan(item).join(","));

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
            content: item.content.replace("그래프", "변화"),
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
    expect(verdicts).toEqual(new Set(["valid", "origin", "ratio", "zero"]));
    expect(directions).toEqual(
      new Set(["true,true", "false,true", "true,false", "false,false"]),
    );
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10404",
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
    expect(new Set(familyIds)).toEqual(new Set([existing, table.id, span.id]));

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
      [1, "e2172c4b40afa7903a4c375a528d3fba97476c03b828be99095a9a56550ed74b"],
      [18, "aa271f4c28d8f457230169a19378a57d9991bc3cca146d0772fd7ebac76c3fdf"],
      [79, "168c37786af0a87f4283c1533b7a77ab8a9fc74c8f6f8085e26f9ee7b17c12e8"],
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
        familyIds: [table.id, span.id],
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
        unit: { grade: course, chapter: "4. 그래프와 비례", section },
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
