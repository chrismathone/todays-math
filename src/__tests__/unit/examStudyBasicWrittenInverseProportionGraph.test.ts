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
import { m1BasicInverseProportionGraph } from "@/lib/examStudy/families/reasoning/m1BasicInverseProportionGraph";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "inverse-proportion-graph-written-teacher",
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
const section = "반비례 관계 y=a/x의 그래프";
const difficulty = "기본";
const format = "서술형";
const [survey, window] = m1BasicInverseProportionGraph.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-c-inverse";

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

function checkSurvey(item: ExamStudyDraft) {
  const [anchor, ...candidates] = [
    ...item.content.matchAll(/\$\\mathrm\{([PQRS])\}\((-?\d+),(-?\d+)\)\$/g),
  ].map(([, label, x, y]) => ({ label, x: Number(x), y: Number(y) }));
  expect(anchor?.label).toBe("P");
  expect(candidates).toHaveLength(3);
  const a = anchor!.x * anchor!.y;
  expect(a).not.toBe(0);
  const admissible = candidates.filter(({ x, y }) => x !== 0 && a / x === y);
  const axis = candidates.filter(({ x }) => x === 0);
  const magnitudeOnly = candidates.filter(
    ({ x, y }) => x !== 0 && Math.abs(a / x) === Math.abs(y),
  );
  expect(admissible).toHaveLength(1);
  expect(axis).toHaveLength(1);
  expect(magnitudeOnly).toHaveLength(2);
  const opposite = magnitudeOnly.find((point) => point !== admissible[0])!;
  expect(a / opposite.x).toBe(-opposite.y);
  expect(item.answer).toContain(
    "후보는 점 $\\mathrm{" + admissible[0]!.label + "}$",
  );
  expect(item.solution).toContain(
    "점 $\\mathrm{" + axis[0]!.label + "}$의 가로 좌표는 $x=0$",
  );
  expect(item.solution).toContain(
    "점 $\\mathrm{" + opposite.label + "}$에서 두 좌표의 곱",
  );

  // Dropping the anchor admits the opposite-sign record on another valid graph.
  const otherConstant = opposite.x * opposite.y;
  expect(otherConstant / opposite.x).toBe(opposite.y);
  expect(otherConstant / anchor!.x).not.toBe(anchor!.y);
  // Dropping the sign check admits a second record even with the anchor.
  expect(magnitudeOnly).toContain(opposite);
  // The excluded axis cannot acquire a finite ordinate by evaluating a / 0.
  expect(Number.isFinite(a / axis[0]!.x)).toBe(false);
  return [admissible[0]!.label, a > 0].join(",");
}

function checkWindow(item: ExamStudyDraft) {
  const [, px, py] = /\$\\mathrm\{P\}\((-?\d+),(-?\d+)\)\$/.exec(item.content)!;
  const [, y1, y2, lower, left, right, upper] =
    /세로 좌표 후보는 \$(\d+)\$, \$(\d+)\$이며, 가로 좌표의 범위는 \$(-?\d+)(<|\\le )x(<|\\le)(-?\d+)\$/.exec(
      item.content,
    )!;
  const [, resultX, resultY] =
    /점 \$\\mathrm\{Q\}\$의 좌표는 \$\((-?\d+),(-?\d+)\)\$/.exec(item.answer)!;
  const a = Number(px) * Number(py);
  const lowerX = Number(lower);
  const upperX = Number(upper);
  const ys = [Number(y1), Number(y2)];
  const lowClosed = left === "\\le ";
  expect(right === "\\le").toBe(!lowClosed);

  // Enumerate the full range of generated integer x-coordinates and check
  // against the original equation, then compare with the algebraic roots.
  const positions = Array.from({ length: 121 }, (_, index) => index - 60)
    .filter((x) => x !== 0 && ys.includes(a / x))
    .map((x) => [x, a / x]);
  expect(positions).toEqual(
    ys.map((y) => [a / y, y]).sort(([u], [v]) => u! - v!),
  );
  expect(positions.map(([x]) => x)).toEqual([lowerX, upperX]);
  const selected = lowClosed ? positions[0] : positions[1];
  expect(selected).toEqual([Number(resultX), Number(resultY)]);
  expect(selected).not.toEqual([Number(px), Number(py)]);

  // Closing the other end admits both points. Keeping the interval but
  // dropping the list of ordinates admits an extra point at the midpoint.
  expect(positions.filter(([x]) => lowerX <= x! && x! <= upperX)).toHaveLength(
    2,
  );
  const midpoint = (lowerX + upperX) / 2;
  expect(midpoint).toBeGreaterThan(lowerX);
  expect(midpoint).toBeLessThan(upperX);
  expect(midpoint).not.toBe(0);
  expect(ys).not.toContain(a / midpoint);
  return [lowClosed, a > 0].join(",");
}

describe("J10405 basic written inverse proportion graphs", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const verdicts = new Set<string>();
    const directions = new Set<string>();
    for (const family of [survey, window]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === survey) verdicts.add(checkSurvey(item));
        else directions.add(checkWindow(item));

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
    expect(verdicts).toEqual(
      new Set(["Q,true", "Q,false", "R,true", "R,false", "S,true", "S,false"]),
    );
    expect(directions).toEqual(
      new Set(["true,true", "false,true", "true,false", "false,false"]),
    );
  });

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J10405",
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
      new Set([existing, survey.id, window.id]),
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
      [1, "6f0bef1d34b0d4b9e85d5f700ca6a460740ee85382ad896d226148a41f5f7385"],
      [18, "7a3e99b5cc8fcf02e3bedd150d1b2800a20ed5be7e89570fe2b19be310526229"],
      [79, "c4eaba9ebf6864479994c494fc4b61d64e137ca1cc3ae5665075039ef3865cb9"],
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
        familyIds: [survey.id, window.id],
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
