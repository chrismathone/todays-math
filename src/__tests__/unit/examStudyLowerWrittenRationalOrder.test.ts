import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerRationalOrder } from "@/lib/examStudy/families/reasoning/m1LowerRationalOrder";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "rational-order-local-test",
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
        throw Error("Practice must stay local");
      },
    },
  ),
}));

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => vi.unstubAllEnvs());

const grade = "중1";
const section = "수의 대소관계";
const [rangeFamily, denominatorFamily] = m1LowerRationalOrder.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-paired-endpoints";

function checkRubric(item: ExamStudyDraft) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 2, 1]);
  for (const criterion of rubric.criteria.filter(
    ({ role }) => role === "method",
  )) {
    expect(criterion.scoring.partial.map(({ points }) => points)).toEqual([1]);
  }
  expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③])/m);
  const printed = [
    item.content,
    item.solution,
    item.answer,
    ...rubric.criteria.map(({ expected }) => expected),
  ].join("\n");
  for (const [, math] of printed.matchAll(/\$([^$]+)\$/g)) {
    expect(() => katex.renderToString(math, { strict: "error" })).not.toThrow();
  }
}

function readFractions(content: string) {
  return [...content.matchAll(/(-?)\\frac\{(\d+)\}\{(\d+)\}/g)].map(
    ([, sign, numerator, denominator]) =>
      ((sign ? -1 : 1) * Number(numerator)) / Number(denominator),
  );
}

it("checks all three comparisons through actual negative values and verifies each printed witness", () => {
  const prompts = new Set<string>();
  const groups = new Set<string>();
  const epsilon = 1e-9;
  for (let index = 0; index < 24; index++) {
    const item = rangeFamily.generate(0, index);
    const [lowA, highA, lowB, highB] = readFractions(item.content);
    const upperOpen = item.content.includes("|a|<");
    const cuts = [...new Set([lowA, highA, lowB, highB])].sort((a, b) => a - b);
    const positions = cuts
      .flatMap((v, i) =>
        i === 0
          ? [v]
          : [v, (2 * v + cuts[i - 1]) / 3, (v + 2 * cuts[i - 1]) / 3],
      )
      .map((v) => -v);
    const inA = (v: number) =>
      -v > lowA + epsilon &&
      (upperOpen ? -v < highA - epsilon : -v <= highA + epsilon);
    const inB = (v: number) => -v >= lowB - epsilon && -v <= highB + epsilon;
    const actual = new Set(
      positions
        .filter(inA)
        .flatMap((a) =>
          positions
            .filter(inB)
            .map((b) => (Math.abs(a - b) < epsilon ? "=" : a > b ? ">" : "<")),
        ),
    );
    const reported = [...item.answer.matchAll(/\$a([<>=])b\$/g)].map(
      ([, relation]) => relation,
    );
    expect(reported).toEqual(
      ([">", "=", "<"] as const).filter((relation) => actual.has(relation)),
    );
    expect(
      item.answer.startsWith(
        actual.size === 1 ? "주장은 옳다." : "주장은 옳지 않다.",
      ),
    ).toBe(true);
    if (actual.has("=")) {
      const witness = item.solution.match(/\$a=b=(-\\frac\{\d+\}\{\d+\})\$/);
      expect(witness).not.toBeNull();
      const [a] = readFractions(witness![1]);
      expect(inA(a) && inB(a)).toBe(true);
    }
    if (actual.has("<")) {
      const witness = item.solution.match(
        /\$a=(-\\frac\{\d+\}\{\d+\})\$, \$b=(-\\frac\{\d+\}\{\d+\})\$/,
      );
      expect(witness).not.toBeNull();
      const [a, b] = readFractions(witness!.slice(1).join(" "));
      expect(inA(a) && inB(b) && a < b).toBe(true);
    }
    if (Math.abs(highA - lowB) < epsilon) {
      expect(actual.has("=")).toBe(!upperOpen);
    }
    groups.add(`${Math.sign(highA - lowB)}:${upperOpen}`);
    prompts.add(item.content);
    expect(rangeFamily.verify(item).valid).toBe(true);
    expect(
      rangeFamily.verify({
        ...item,
        content: item.content.replace("음의 유리수", "양의 유리수"),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(24);
  expect(groups.size).toBe(4);
});

it("checks every smaller denominator, the unique numerator at the minimum, and strict endpoints", () => {
  const prompts = new Set<string>();
  const modes = new Set<string>();
  const epsilon = 1e-9;
  for (let index = 0; index < 32; index++) {
    const item = denominatorFamily.generate(0, index);
    const [lower, upper] = readFractions(item.content);
    const sign = lower < 0 ? -1 : 1;
    const [n, m] = [...item.answer.matchAll(/\$(?:m=)?(\d+)\$/g)].map(
      ([, value]) => Number(value),
    );
    let minimum = 0;
    const numerators: number[] = [];
    for (let denominator = 1; denominator <= 40; denominator++) {
      for (let numerator = 1; numerator <= denominator; numerator++) {
        const value = (sign * numerator) / denominator;
        if (value > lower + epsilon && value < upper - epsilon)
          numerators.push(numerator);
      }
      if (numerators.length) {
        minimum = denominator;
        break;
      }
    }
    expect(n).toBe(minimum);
    expect(numerators).toEqual([m]);
    const smallerBoundaryDenominator = Math.round(
      1 / Math.max(Math.abs(lower), Math.abs(upper)),
    );
    expect(n).toBeGreaterThan(smallerBoundaryDenominator);
    const boundaryValue = sign / smallerBoundaryDenominator;
    expect(boundaryValue >= lower && boundaryValue <= upper).toBe(true);
    modes.add(`${sign}:${m}`);
    prompts.add(item.content);
    expect(denominatorFamily.verify(item).valid).toBe(true);
    expect(
      denominatorFamily.verify({
        ...item,
        content: item.content.replace("보다 작다.", "이하이다."),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(modes.size).toBe(4);
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10202",
  );
  expect(unit).toMatchObject({ grade, chapter: "2. 정수와 유리수", section });
  const url = "http://localhost/api/exam/practice";
  const catalog = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const lesson = data.families.filter(
    (row) =>
      row.unitSections.includes(section) && row.formats.includes("서술형"),
  );
  expect(lesson.map(({ id }) => id)).toEqual(
    expect.arrayContaining([
      "reasoning-m1-reach-rank-neighbours",
      "reasoning-m1-reach-marked-distances",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, rangeFamily.id, denominatorFamily.id]),
  );
  const request = (path: string, body: unknown) =>
    new Request(url + path, {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  for (const [seed, balanced] of [1, 3, 18, 37, 79, 102].flatMap(
    (seed) =>
      [
        [seed, false],
        [seed, true],
      ] as const,
  )) {
    const body = {
      course: grade,
      format: "서술형",
      difficulty: "심화하",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      ...(balanced && { preferDistinctFamilies: true }),
    };
    const response = await POST(request("", body));
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    expect(result.deliveredCount).toBe(10);
    if (balanced) {
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(familyIds));
    }
    const totals = familyIds
      .map(
        (id) =>
          result.questions.filter(({ familyId }) => id === familyId).length,
      )
      .sort();
    expect(
      balanced
        ? [[3, 3, 4]]
        : [
            [2, 4, 4],
            [3, 3, 4],
          ],
    ).toContainEqual(totals);
    expect(
      new Set(result.questions.map(({ contentDigest }) => contentDigest)).size,
    ).toBe(10);
    const replay = await resolvePrint(
      request("/resolve", {
        recipe: result.recipe,
        expectedDigest: result.digest,
      }),
    );
    expect(await replay.json()).toEqual({
      data: { digest: result.digest, deliveredCount: 10 },
    });
  }
}, 60_000);
