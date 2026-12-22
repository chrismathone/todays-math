import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { labelTexts } from "@/lib/figure/svgLabels";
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
import { m3BasicTrigMeaning } from "@/lib/examStudy/families/reasoning/m3BasicTrigMeaning";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "trig-meaning-written-teacher",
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
const section = "삼각비의 뜻";
const difficulty = "기본";
const format = "서술형";
const [reference, compare] = m3BasicTrigMeaning.map(createReasoningFamily);
const existing = "reasoning-m3-lesson-sides";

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

type Point = [number, number];

function subtract([ax, ay]: Point, [bx, by]: Point): Point {
  return [ax - bx, ay - by];
}

function vectorTangent([x, y]: Point, [u, v]: Point) {
  return Math.abs(x * v - y * u) / (x * u + y * v);
}

function answerTangent(answer: string, name: string) {
  const [, body] = new RegExp(
    "\\\\tan\\\\angle(?: )?\\\\mathrm\\{" + name + "\\}=([^$]+)",
  ).exec(answer)!;
  const [, n, d] = /\\frac\{(\d+)\}\{(\d+)\}/.exec(body) ?? [];
  return n ? Number(n) / Number(d) : Number(body);
}

async function checkReference(item: ExamStudyDraft) {
  const [horizontal, vertical] = [...item.content.matchAll(/=(\d+)\$/g)].map(
    ([, n]) => Number(n),
  );
  const [, numerator, denominator] =
    /\\tan x=\\frac\{\\overline\{\\mathrm\{([ABC]+)\}\}\}\{\\overline\{\\mathrm\{([ABC]+)\}\}\}/.exec(
      item.content,
    )!;
  const segments = { AC: horizontal!, BC: vertical! };
  const intended =
    segments[numerator as keyof typeof segments] /
    segments[denominator as keyof typeof segments];
  const fig = item.figureSpec!;
  const { A, B, C } = fig.points as Record<"A" | "B" | "C", Point>;
  const [x1, y1] = subtract(A, C);
  const [x2, y2] = subtract(B, C);
  expect(Math.abs(x1 * x2 + y1 * y2)).toBe(0);
  expect(Math.abs(x1 * vertical!)).toBe(Math.abs(y2 * horizontal!));
  const actual = {
    BAC: vectorTangent(subtract(B, A), subtract(C, A)),
    ABC: vectorTangent(subtract(A, B), subtract(C, B)),
  };
  const matching = Object.entries(actual).filter(
    ([, tan]) => Math.abs(tan - intended) < 1e-10,
  );
  expect(matching).toHaveLength(1);
  const [name] = matching[0]!;
  expect(item.answer).toContain(
    "기준각 $x$는 $\\angle \\mathrm{" + name + "}$",
  );
  expect(answerTangent(item.answer, "BAC")).toBeCloseTo(actual.BAC, 10);
  expect(answerTangent(item.answer, "ABC")).toBeCloseTo(actual.ABC, 10);
  // Without the order of numerator and denominator, both acute angles
  // remain possible. If the right angle is removed, the leg record can
  // stay fixed while the geometric tangent changes.
  expect(actual.BAC * actual.ABC).toBeCloseTo(1, 10);
  expect(
    Object.values(actual).filter((t) => Math.abs(t - 1 / intended) < 1e-10),
  ).toHaveLength(1);
  const run = Math.abs(x1);
  const rise = Math.abs(y2);
  expect(
    vectorTangent([run, 0], [run + rise / 2, (Math.sqrt(3) * rise) / 2]),
  ).not.toBeCloseTo(actual.BAC, 10);

  const rendered = await renderFigureSpec(fig, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  expect(labelTexts(rendered.svg).sort()).toEqual(["A", "B", "C"]);
  expect(rendered.svg.match(/<line\b/g)).toHaveLength(3);
  expect(rendered.svg).toMatch(/<path\b[^>]*\bd="M [^"]+ L [^"]+ L [^"]+"/);
  return name;
}

function checkComparison(item: ExamStudyDraft) {
  const [a, b, c, d] = [...item.content.matchAll(/=(\d+)\$/g)].map(([, n]) =>
    Number(n),
  );
  const leftAngle = Math.atan2(b!, a!);
  const rightAngle = Math.atan2(d!, c!);
  const equal = Math.abs(leftAngle - rightAngle) < 1e-10;
  expect(answerTangent(item.answer, "BAC")).toBeCloseTo(
    Math.tan(leftAngle),
    10,
  );
  expect(answerTangent(item.answer, "EDF")).toBeCloseTo(
    Math.tan(rightAngle),
    10,
  );
  expect(item.answer).toContain(equal ? "서로 같다" : "서로 다르다");
  expect(item.solution).toContain(equal ? "\\mathrm{SAS}" : "\\mathrm{AA}");

  // With the second opposite leg unspecified, both completions preserve the
  // remaining leg data and the right angles but give opposite decisions.
  const matchingHeight = Math.tan(leftAngle) * c!;
  expect(Math.atan2(matchingHeight, c!)).toBeCloseTo(leftAngle, 10);
  expect(Math.atan2(matchingHeight + 1, c!)).not.toBeCloseTo(leftAngle, 10);
  // The same two proportional legs with a different included angle cannot
  // stand in for the two perpendicular legs in the argument.
  const oblique = Math.atan2(
    (Math.sqrt(3) * matchingHeight) / 2,
    c! + matchingHeight / 2,
  );
  expect(oblique).not.toBeCloseTo(leftAngle, 10);
  return equal;
}

describe("J30501 basic written trigonometric ratios", () => {
  it("independently checks 64 cases, condition removal, and marking criteria", async () => {
    const verdicts = new Set<string>();
    const directions = new Set<boolean>();
    for (const family of [reference, compare]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const prompts = new Set<string>();
      for (let variant = 0; variant < 32; variant++) {
        const item = family.generate(0, variant);
        prompts.add(item.content);
        if (family === reference) expect(item.figureSpec).not.toBeNull();
        else expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution.split("\n")).toHaveLength(5);
        if (family === reference) verdicts.add(await checkReference(item));
        else directions.add(checkComparison(item));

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
            content: item.content.replace("이다", "였다"),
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
    expect(verdicts).toEqual(new Set(["BAC", "ABC"]));
    expect(directions).toEqual(new Set([true, false]));
  }, 60_000);

  it("uses three structures through the practice and print routes and preserves saved review content", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30501",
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
      new Set([existing, reference.id, compare.id]),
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
      [1, "1b21e9b98dd21f4bdb4a88bb0cd43e83f6ce90da48e812b7c68e36ccdf1bec41"],
      [18, "6fe0fc89c36cd4ebfa72173646852ae7c9accc5e0c29e50bd2d61bee16e259b6"],
      [79, "deadedc982ee0216c293e0e645f5d441158103fa3b643fd898059412ef6e6c85"],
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
        familyIds: [reference.id, compare.id],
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
        unit: { grade: course, chapter: "5. 삼각비", section },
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
