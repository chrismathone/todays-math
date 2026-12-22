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
import { m2BasicLinearProperties } from "@/lib/examStudy/families/reasoning/m2BasicLinearProperties";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "linear-properties-written-teacher",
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
const section = "일차함수의 그래프의 성질";
const difficulty = "기본";
const format = "서술형";
const [relativeOrder, equivalentMoves] = m2BasicLinearProperties.map(
  createReasoningFamily,
);
const existing = "reasoning-m2-lesson-table-sign";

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

function checkRelativeOrder(item: ExamStudyDraft) {
  const [, r, a, b] =
    /같은 점 \$\((-?\d+),0\)\$.*첫째 그래프의 기울기는 \$(-?\d+)\$이고, 둘째 그래프의 기울기는 \$(-?\d+)\$이다/.exec(
      item.content,
    )!;
  const [root, first, second] = [Number(r), Number(a), Number(b)] as const;
  // A second point one unit to the right determines each line independently.
  const height = (slope: number, x: number) => slope * x - slope * root;
  const f = (x: number) => height(first, x);
  const g = (x: number) => height(second, x);
  expect([f(root), g(root)]).toEqual([0, 0]);
  expect([f(root + 1), g(root + 1)]).toEqual([first, second]);
  const leftAbove = f(root - 2) > g(root - 2);
  for (const x of integers(-30, 30).map((n) => n / 2)) {
    if (x === root) continue;
    expect(f(x)).not.toBe(g(x));
    expect(f(x) > g(x)).toBe(x < root ? leftAbove : !leftAbove);
  }
  const [leftName, rightName] = leftAbove ? ["첫째", "둘째"] : ["둘째", "첫째"];
  expect(item.answer).toBe(
    `$x<${root}$이면 ${leftName} 그래프가 더 위에 있고, $x>${root}$이면 ${rightName} 그래프가 더 위에 있다.`,
  );
  // Without both lines sharing the point, translate the second line up
  // until it is higher at both neighbouring inputs, keeping its slope.
  const raise = Math.abs(f(root - 1) - g(root - 1)) + 1;
  for (const x of [root - 1, root + 1]) {
    expect(g(x) + raise).toBeGreaterThan(f(x));
  }
  // Leaving the second slope unknown allows a slope on either side of
  // the first, even with the same direction and zero crossing.
  const fLeft = f(root - 1);
  const alternatives = [first + 1, first - 1];
  expect(
    alternatives.every((slope) => Math.sign(slope) === Math.sign(first)),
  ).toBe(true);
  expect(height(alternatives[0]!, root - 1)).toBeLessThan(fLeft);
  expect(height(alternatives[1]!, root - 1)).toBeGreaterThan(fLeft);
  return leftAbove;
}

function checkEquivalentMoves(item: ExamStudyDraft) {
  const [, a, b, direction, distance] =
    /일차함수 \$y=(-?\d+)x([+-]\d+)\$.*그대로 (오른쪽|왼쪽)으로 \$(\d+)\$만큼/.exec(
      item.content,
    )!;
  const slope = Number(a);
  const intercept = Number(b);
  const dx = (direction === "오른쪽" ? 1 : -1) * Number(distance);
  const old = (x: number) => slope * x + intercept;
  // Translate explicit sample coordinates, then compare their membership
  // in each trial vertical image. No special handling of the y-axis is needed.
  const image = [-6, -1, 0, 1, 4, 6].map((x) => [x + dx, old(x)] as const);
  const shifts = integers(-20, 20).filter((dy) =>
    image.every(([x, y]) => old(x) + dy === y),
  );
  expect(shifts).toHaveLength(1);
  const dy = shifts[0]!;
  expect(dy).not.toBe(0);
  for (const [x, y] of image) expect(old(x) + dy).toBe(y);
  const newIntercept = old(0) + dy;
  expect(newIntercept).toBe(old(-dx));
  expect(item.solution).toContain(`$${newIntercept}$`);
  expect(item.answer).toBe(
    `나 방법에서는 ${dy > 0 ? "위" : "아래"}로 $${Math.abs(dy)}$만큼 옮긴다.`,
  );

  // Reversing the horizontal direction while preserving its length flips
  // the sign of the only compatible vertical shift.
  expect(image.every(([x, y]) => old(x - 2 * dx) - dy === y)).toBe(true);
  // Without the original slope, the same intercept and horizontal move
  // can require a different amount of vertical movement.
  const other = (x: number) => 2 * slope * x + intercept;
  expect(other(-dx) - other(0)).toBe(2 * dy);
  expect(2 * dy).not.toBe(dy);
  // Requiring mere parallelism would allow another vertical move.
  const parallelShift = dy + 1;
  expect(old(1) + parallelShift - (old(0) + parallelShift)).toBe(slope);
  expect(image.every(([x, y]) => old(x) + parallelShift === y)).toBe(false);
  // Changing only the original intercept changes the final intercept but
  // not the vertical move needed to match two images of the same line.
  const shiftedOrigin = (x: number) => old(x) + 5;
  expect(shiftedOrigin(-dx) - shiftedOrigin(0)).toBe(dy);
  return Math.sign(dy);
}

describe("J20404 basic written linear graph properties", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", () => {
    const orderBranches = new Set<boolean>();
    const moveDirections = new Set<number>();
    for (const family of [relativeOrder, equivalentMoves]) {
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
        if (family === relativeOrder)
          orderBranches.add(checkRelativeOrder(item));
        else moveDirections.add(checkEquivalentMoves(item));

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
    expect(orderBranches).toEqual(new Set([false, true]));
    expect(moveDirections).toEqual(new Set([-1, 1]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20404",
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
      new Set([existing, relativeOrder.id, equivalentMoves.id]),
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
      [1, "f05f2a84054db0071f302cca7d9c4579101b5364704646584e3579563ad040c0"],
      [18, "d10cd07032e1d2f2f328186797d331116b2f162c15e0031496a8ad5d53a78833"],
      [79, "b5c9acc6ba39119a1519259f4ed7c3aca04276044a3eafd0e1cc657ba92251fd"],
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
        familyIds: [relativeOrder.id, equivalentMoves.id],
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
        unit: { grade: course, chapter: "4. 함수", section },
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
