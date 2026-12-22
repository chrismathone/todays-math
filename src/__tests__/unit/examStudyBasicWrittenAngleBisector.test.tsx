import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { ExamStudyResults } from "@/components/exam-practice/ExamStudyResults";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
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
import { m2BasicAngleBisector } from "@/lib/examStudy/families/reasoning/m2BasicAngleBisector";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "angle-bisector-written-teacher",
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
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const course = "중2";
const section = "삼각형의 각의 이등분선";
const difficulty = "기본";
const format = "서술형";
const [chooseBisectorCandidate, compareSharedBaseSplits] =
  m2BasicAngleBisector.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-half-angle-midpoint";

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

function givens(item: ExamStudyDraft) {
  return [
    ...item.content.matchAll(/\\overline\{\\mathrm\{[A-Z]{2}\}\}=(\d+)\$/g),
  ].map(([, value]) => Number(value));
}

// Construct the triangle from lengths. The normalized vectors point down
// both sides, so their sum determines the ray that makes the same angle
// with each unit vector. This does not use the side-ratio theorem.
function rayIntersection(
  base: number,
  left: number,
  right: number,
  halfPlane = 1,
) {
  const x = (base * base + left * left - right * right) / (2 * base);
  const ySquare = left * left - x * x;
  expect(ySquare).toBeGreaterThan(0);
  const y = halfPlane * Math.sqrt(ySquare);
  const towardB = [-x / left, -y / left] as const;
  const towardC = [(base - x) / right, -y / right] as const;
  const dx = towardB[0] + towardC[0];
  const dy = towardB[1] + towardC[1];
  expect(dx * towardB[0] + dy * towardB[1]).toBeCloseTo(
    dx * towardC[0] + dy * towardC[1],
    10,
  );
  const at = x - (y * dx) / dy;
  expect(at).toBeGreaterThan(0);
  expect(at).toBeLessThan(base);
  return at;
}

function testCandidates(item: ExamStudyDraft) {
  const [ab, ac, bc, bd, ec] = givens(item) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const be = bc - ec;
  expect(bd).toBeGreaterThan(0);
  expect(be).toBeGreaterThan(bd);
  expect(be).toBeLessThan(bc);
  const actual = rayIntersection(bc, ab, ac);
  const accepts = (point: number, hit: number) => Math.abs(point - hit) < 1e-8;
  const truth = [accepts(bd, actual), accepts(be, actual)];
  if (truth[0]) {
    expect(item.answer).toMatch(/\\mathrm\{AD\}\}\$는 .* 이등분선에 놓이고/);
  } else if (truth[1]) {
    expect(item.answer).toMatch(/\\mathrm\{AE\}\}\$는 .* 이등분선에 놓이고/);
  } else expect(item.answer).toContain("이등분선에 놓이는 선분은 없다");
  expect(item.solution).toContain(
    String.raw`\overline{\mathrm{DC}}=\overline{\mathrm{BC}}-\overline{\mathrm{BD}}=${bc}-${bd}=${bc - bd}`,
  );
  expect(item.solution).toContain(
    String.raw`\overline{\mathrm{BE}}=\overline{\mathrm{BC}}-\overline{\mathrm{EC}}=${bc}-${ec}=${be}`,
  );

  // Remove the base length. A nondegenerate triangle with the same
  // side lengths and candidate distances can change the judgment.
  const alternativeBase = truth.some(Boolean)
    ? bc + 1 / 4
    : (ec * (ab + ac)) / ac;
  const changed = rayIntersection(alternativeBase, ab, ac);
  expect(alternativeBase - ec).toBeGreaterThan(bd);
  expect([
    accepts(bd, changed),
    accepts(alternativeBase - ec, changed),
  ]).not.toEqual(truth);

  // Remove AC. Rotate the apex while it stays on the same circle
  // about B until the alternate interior candidate is the true hit.
  const newHit = truth[1] ? bd : be;
  const side = (ab * (bc - newHit)) / newHit;
  expect(rayIntersection(bc, ab, side)).toBeCloseTo(newHit, 9);
  if (!truth.some(Boolean)) {
    // With either endpoint measurement removed, that candidate may be
    // moved to the bisector while preserving the other candidate's order.
    expect(actual).toBeGreaterThan(bd);
    expect(actual).toBeLessThan(be);
  }
  return truth.join(",");
}

function testCommonBase(item: ExamStudyDraft) {
  const [ab, ac, pb, pc] = givens(item) as [number, number, number, number];
  // These two distinct base lengths must give the same order whenever
  // the same base is used in both triangles.
  const base = (4 * ab) / 3;
  const first = rayIntersection(base, ab, ac);
  const second = rayIntersection(base, pb, pc, -1);
  const order = (x: number, y: number) =>
    Math.abs(x - y) < 1e-8 ? 0 : Math.sign(x - y);
  const comparison = order(first, second);
  expect(
    order(
      rayIntersection(base + 0.25, ab, ac),
      rayIntersection(base + 0.25, pb, pc),
    ),
  ).toBe(comparison);
  expect(item.answer).toContain(
    comparison === -1
      ? String.raw`\overline{\mathrm{BD}}<\overline{\mathrm{BE}}`
      : comparison === 1
        ? String.raw`\overline{\mathrm{BE}}<\overline{\mathrm{BD}}`
        : String.raw`\overline{\mathrm{BD}}=\overline{\mathrm{BE}}`,
  );
  const otherBase = base * (comparison === -1 ? 7 / 8 : 9 / 8);
  expect(order(first, rayIntersection(otherBase, pb, pc))).not.toBe(comparison);
  const adjustedSide = (3 * pc) / 4 + (comparison === -1 ? -1 : 1);
  expect(order(first, rayIntersection(base, adjustedSide, pc))).not.toBe(
    comparison,
  );
  // If the second endpoint is not fixed by an angle bisector, it can
  // be chosen on either side of the first endpoint on the same base.
  expect(order(first, first / 2)).toBe(1);
  expect(order(first, (base + first) / 2)).toBe(-1);
  return comparison;
}

describe("J20702 basic written triangle angle bisectors", () => {
  it("independently checks 84 variants, condition removal, and marking criteria", () => {
    const candidateBranches = new Set<string>();
    const compareBranches = new Set<number>();
    for (const family of [chooseBisectorCandidate, compareSharedBaseSplits]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const choose = family === chooseBisectorCandidate;
      const caseCount = choose ? 48 : 36;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (choose) candidateBranches.add(testCandidates(item));
        else compareBranches.add(testCommonBase(item));
        expect(item.figureSpec).toBeNull();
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
        const printableMath = [
          item.content,
          item.answer,
          item.solution,
          ...rubric.criteria.flatMap((criterion) => [
            criterion.expected,
            ...criterion.scoring.partial.map(({ condition }) => condition),
          ]),
        ].join("\n");
        expect(printableMath).toContain(
          String.raw`\overline{\mathrm{${choose ? "AD" : "BE"}}}`,
        );
        for (const [, equation] of printableMath.matchAll(/\$([^$]+)\$/g))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(candidateBranches).toEqual(
      new Set(["true,false", "false,true", "false,false"]),
    );
    expect(compareBranches).toEqual(new Set([-1, 0, 1]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20702",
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
      new Set([
        existing,
        chooseBisectorCandidate.id,
        compareSharedBaseSplits.id,
      ]),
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
      [1, "1e8e99e685096a344ff79c384615bd0785b56d697d011dc18cf018b2acc01d0b"],
      [18, "d4c57eae87fdf7f6e80fe78115869cacdac6e84758145addc8648ec09269342f"],
      [79, "c1c0575028295c09866069880480e4b701e05ea395962899e97dd0f904b61c82"],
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
        familyIds: [chooseBisectorCandidate.id, compareSharedBaseSplits.id],
        seed: 18,
        count: 2,
        maxPerFamily: 1,
      }),
    );
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    const { container, getByRole } = render(
      <ExamStudyResults
        result={result}
        busy={false}
        onRegenerate={() => {}}
        onOutput={() => {}}
      />,
    );
    expect(getByRole("heading", { name: "만든 연습 2문항" })).toBeTruthy();
    for (const item of result.questions) {
      const card = getByRole("heading", { name: item.title }).closest("li")!;
      const answerPanel = within(card)
        .getByText("정답·풀이 보기")
        .closest("details")!;
      expect(answerPanel.open).toBe(false);
      expect(card.querySelector("math")).toBeTruthy();
      expect(card.querySelector("math mover")).toBeTruthy();
      expect(card.querySelector("[data-figure-svg]")).toBeNull();
      fireEvent.click(within(card).getByText("정답·풀이 보기"));
      expect(answerPanel.open).toBe(true);
      expect(within(card).getByText("채점 기준 · 총 5점")).toBeTruthy();
      expect(answerPanel.querySelectorAll("math").length).toBeGreaterThan(4);
      const printable = studyProblem(item);
      expect(printable.nativeDescriptive?.modelAnswer).toBe(item.solution);
      expect(printable.nativeDescriptive?.requirements[0]?.text).toBe(
        item.content,
      );
      expect(printable.nativeDescriptive?.rubric).toEqual(item.rubric);
    }
    expect(container.querySelector(".katex-error")).toBeNull();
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
    for (const [index, row] of first.entries()) {
      const item = result.questions[index]!;
      expect(row).toMatchObject({
        unit: { grade: course, chapter: "7. 닮음의 활용", section },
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
  }, 100_000);
});
