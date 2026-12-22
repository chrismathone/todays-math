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
import { m2BasicSimilarityMeasure } from "@/lib/examStudy/families/reasoning/m2BasicSimilarityMeasure";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "similarity-measure-written-teacher",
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
const section = "닮은 도형의 넓이의 비와 부피의 비";
const difficulty = "기본";
const format = "서술형";
const [compareEqualBorderBudgets, compareEqualHeightIncreases] =
  m2BasicSimilarityMeasure.map(createReasoningFamily);
const existing = "reasoning-m2-lesson-c-area";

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

function perimeter(width: number, height: number) {
  return width + height + width + height;
}

function squares(width: number, height: number) {
  let cells = 0;
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) cells += 1;
  }
  return cells;
}

function checkBadges(item: ExamStudyDraft) {
  const [, firstText, secondText] =
    /가 묶음의 배지 \$(\d+)\$장은.*나 묶음의 배지 \$(\d+)\$장도/.exec(
      item.content,
    )!;
  const firstCount = Number(firstText);
  const secondCount = Number(secondText);
  const [, numerator, denominator] = /\$(\d+):(\d+)\$이다\./
    .exec(item.answer)!
    .map(Number);
  for (const scale of [2, 3]) {
    const firstSize = secondCount * scale;
    const secondSize = firstCount * scale;
    const firstWidth = firstSize * 2;
    const firstHeight = firstSize * 3;
    const secondWidth = secondSize * 2;
    const secondHeight = secondSize * 3;
    expect(firstWidth * secondHeight).toBe(firstHeight * secondWidth);
    expect(firstCount * perimeter(firstWidth, firstHeight)).toBe(
      secondCount * perimeter(secondWidth, secondHeight),
    );
    const firstArea = firstCount * squares(firstWidth, firstHeight);
    const secondArea = secondCount * squares(secondWidth, secondHeight);
    expect(firstArea * denominator!).toBe(secondArea * numerator!);

    // A rectangle of the same perimeter but a different shape can
    // replace the second batch if between-batch similarity is removed.
    const unmatchedArea = secondCount * squares(secondSize, 4 * secondSize);
    expect(perimeter(secondSize, 4 * secondSize)).toBe(
      perimeter(secondWidth, secondHeight),
    );
    expect(firstArea * denominator!).not.toBe(unmatchedArea * numerator!);
    // Without an equal perimeter budget each batch can independently
    // keep all its tiles congruent while using a different size.
    const moreBorder = secondCount * squares(2 * secondWidth, 2 * secondHeight);
    expect(firstArea * denominator!).not.toBe(moreBorder * numerator!);
    // When a batch need not have equal sizes, shifting one unit of
    // scale from one badge to another keeps all shapes similar and
    // preserves the perimeter sum, but changes the area sum.
    const size = firstCount > secondCount ? firstSize : secondSize;
    expect(
      perimeter(2 * (size - 1), 3 * (size - 1)) +
        perimeter(2 * (size + 1), 3 * (size + 1)),
    ).toBe(2 * perimeter(2 * size, 3 * size));
    expect(
      squares(2 * (size - 1), 3 * (size - 1)) +
        squares(2 * (size + 1), 3 * (size + 1)),
    ).not.toBe(2 * squares(2 * size, 3 * size));
  }
  for (
    let common = 2;
    common <= Math.min(numerator!, denominator!);
    common += 1
  )
    expect(numerator! % common === 0 && denominator! % common === 0).toBe(
      false,
    );
  expect(item.solution).toContain(String.raw`${firstCount}p=${secondCount}q`);
  return Math.sign(numerator! - denominator!);
}

function decodeFraction(tex: string) {
  const fraction = /^\\frac\{(\d+)\}\{(\d+)\}$/.exec(tex);
  return fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(tex);
}

function checkSolidChanges(item: ExamStudyDraft) {
  const [initialCylinder, initialBox, rise] = [
    ...item.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\$/g),
  ].map(([, n]) => Number(n)) as [number, number, number];
  expect(Math.min(initialCylinder, initialBox, rise)).toBeGreaterThan(0);
  const [, first, second] =
    /가의 새 부피는 처음의 \$([^$]+)\$배이고, 나의 새 부피는 처음의 \$([^$]+)\$배/.exec(
      item.answer,
    )!;
  const beforeA = { radius: 2 * initialCylinder, height: initialCylinder };
  const afterA = {
    radius: beforeA.radius + 2 * rise,
    height: beforeA.height + rise,
  };
  const beforeB = {
    width: 2 * initialBox,
    depth: 3 * initialBox,
    height: initialBox,
  };
  const afterB = {
    width: beforeB.width + 2 * rise,
    depth: beforeB.depth + 3 * rise,
    height: beforeB.height + rise,
  };
  const cylinder = ({ radius, height }: typeof beforeA) =>
    Math.PI * radius * radius * height;
  const box = ({ width, depth, height }: typeof beforeB) =>
    width * depth * height;
  const expectedA = cylinder(afterA) / cylinder(beforeA);
  const expectedB = box(afterB) / box(beforeB);
  expect(beforeA.radius * afterA.height).toBe(afterA.radius * beforeA.height);
  expect(beforeB.width * afterB.height).toBe(afterB.width * beforeB.height);
  expect(beforeB.depth * afterB.height).toBe(afterB.depth * beforeB.height);
  expect(decodeFraction(first!)).toBeCloseTo(expectedA, 10);
  expect(decodeFraction(second!)).toBeCloseTo(expectedB, 10);
  const equal = Math.abs(expectedA - expectedB) < 1e-9;
  expect(item.answer).toContain(equal ? "맞다." : "틀리다.");
  expect(item.solution).toContain(
    String.raw`${initialCylinder}+${rise}=${afterA.height}`,
  );
  expect(item.solution).toContain(
    String.raw`${initialBox}+${rise}=${afterB.height}`,
  );

  // If the cylinder need not be similar to its original, keeping its
  // radius and making it taller still meets the height condition.
  const tallerOnly =
    cylinder({ radius: beforeA.radius, height: afterA.height }) /
    cylinder(beforeA);
  expect(tallerOnly).not.toBeCloseTo(expectedA, 8);
  // Without the same increase for the second model, an alternative
  // similar box retains both original heights and the increase of A.
  const anotherB = {
    width: afterB.width + 2,
    depth: afterB.depth + 3,
    height: afterB.height + 1,
  };
  expect(box(anotherB) / box(beforeB)).not.toBeCloseTo(expectedB, 8);
  return equal ? 0 : Math.sign(expectedA - expectedB);
}

describe("J20706 basic written similar measures", () => {
  it("independently checks 64 variants, condition removal, and marking criteria", () => {
    const badgeBranches = new Set<number>();
    const volumeBranches = new Set<number>();
    for (const family of [
      compareEqualBorderBudgets,
      compareEqualHeightIncreases,
    ]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      const choose = family === compareEqualBorderBudgets;
      const caseCount = 32;
      for (let variant = 0; variant < caseCount; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (choose) badgeBranches.add(checkBadges(item));
        else volumeBranches.add(checkSolidChanges(item));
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
        expect(printableMath).toContain(choose ? "^2" : "^3");
        for (const [, equation] of printableMath.matchAll(/\$([^$]+)\$/g))
          expect(() =>
            katex.renderToString(equation!, { strict: "error" }),
          ).not.toThrow();
      }
      expect(prompts.size).toBe(caseCount);
    }
    expect(badgeBranches).toEqual(new Set([-1, 1]));
    expect(volumeBranches).toEqual(new Set([-1, 0, 1]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20706",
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
        compareEqualBorderBudgets.id,
        compareEqualHeightIncreases.id,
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
      [1, "4f72a3936350ae6bf93f14766bdc1316a84d0dc079eab308c735622e0d0d1772"],
      [18, "9d8f5882cdca29d39ba8f6b0283a0866a21009ed4ab4aef4de0476face669e65"],
      [79, "89ee5c4da552e6a7db281ac4cd64606014814761ceab393e9d80b5c18f9a383c"],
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
        familyIds: [
          compareEqualBorderBudgets.id,
          compareEqualHeightIncreases.id,
        ],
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

      expect(card.querySelector("[data-figure-svg]")).toBeNull();
      fireEvent.click(within(card).getByText("정답·풀이 보기"));
      expect(answerPanel.open).toBe(true);
      expect(within(card).getByText("채점 기준 · 총 5점")).toBeTruthy();
      expect(answerPanel.querySelectorAll("math").length).toBeGreaterThan(4);
      expect(answerPanel.querySelector("math msup")).toBeTruthy();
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
