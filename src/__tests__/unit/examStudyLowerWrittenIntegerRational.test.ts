import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerIntegerRational } from "@/lib/examStudy/families/reasoning/m1LowerIntegerRational";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "integer-rational-local-test",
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
const section = "정수와 유리수";
const [distanceFamily, swapFamily] = m1LowerIntegerRational.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-whole-ticks";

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
  return [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/g)].map(
    ([, sign, numerator, denominator]) =>
      ((sign ? -1 : 1) * Number(numerator)) / Number(denominator),
  );
}

it("checks the unique triplet and the necessity of both distances and the negative-integer count", () => {
  const prompts = new Set<string>();
  const signs = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const item = distanceFamily.generate(0, index);
    const [a, b, c, ab, bc] = readFractions(item.content);
    const usesMiddle = item.parameters.middlePositive !== undefined;
    const count = Number(item.content.match(/정확히 \$(\d)\$개/)?.[1]);
    const middlePositive = item.content.includes("가운데 점의 좌표는 양수");
    const equal = (left: number, right: number) =>
      Math.abs(left - right) < 1e-10;
    const all = [a, -a].flatMap((x) =>
      [b, -b].flatMap((y) =>
        [c, -c].map((z) => ({
          coordinates: [x, y, z],
          matches: [
            equal(Math.abs(x - y), ab),
            equal(Math.abs(y - z), bc),
            usesMiddle
              ? [x, y, z].sort((left, right) => left - right)[1] > 0 ===
                middlePositive
              : [x, y, z].filter((v) => Number.isInteger(v) && v < 0).length ===
                count,
          ],
        })),
      ),
    );
    const [expected, extra] = all.filter(({ matches }) =>
      matches.every(Boolean),
    );
    expect(expected).toBeDefined();
    expect(extra).toBeUndefined();
    for (let omitted = usesMiddle ? 2 : 0; omitted < 3; omitted++) {
      expect(
        all.filter(({ matches }) =>
          matches.every((ok, i) => ok || i === omitted),
        ),
      ).toHaveLength(2);
    }
    const values = [...item.answer.matchAll(/\\left\(([^)]+)\\right\)/g)];
    expect(values).toHaveLength(1);
    const coordinates = values[0][1].split(String.raw`,\,`).map((value) => {
      if (!value.includes(String.raw`\frac`)) return Number(value);
      return readFractions(`$${value}$`)[0];
    });
    expect(coordinates).toEqual(expected.coordinates);
    if (!usesMiddle)
      signs.add(coordinates.map((value) => Math.sign(value)).join(","));
    prompts.add(item.content);
    expect(distanceFamily.verify(item).valid).toBe(true);
    expect(
      distanceFamily.verify({
        ...item,
        content: usesMiddle
          ? item.content.replace("가운데 점의 좌표는", "첫 점의 좌표는")
          : item.content.replace("음의 정수", "양의 정수"),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(32);
  expect(signs.size).toBe(6);
});

it("checks all swaps through depth two and the invariant that rules out every sequence for impossible cards", () => {
  const modes = new Set<number | undefined>();
  const prompts = new Set<string>();
  const crossBoxPairs = Array.from({ length: 6 }, (_, i) => i).flatMap((i) =>
    Array.from({ length: 6 }, (_, j) => j)
      .filter((j) => Math.floor(j / 2) > Math.floor(i / 2))
      .map((j) => [i, j] as const),
  );
  const swap = (values: number[], [i, j]: readonly [number, number]) =>
    values.map((n, index) =>
      index === i ? values[j] : index === j ? values[i] : n,
    );
  const legal = (value: number, index: number) => {
    if (index < 2) return Number.isInteger(value);
    if (index < 4) return value > 0 && !Number.isInteger(value);
    return value < 0 && !Number.isInteger(value);
  };
  const sorted = (values: number[]) => values.every(legal);
  for (let index = 0; index < 24; index++) {
    const item = swapFamily.generate(0, index);
    const cards = readFractions(item.content);
    expect(cards).toHaveLength(6);
    expect(new Set(cards).size).toBe(6);
    expect(sorted(cards)).toBe(false);
    const single = crossBoxPairs.map((pair) => swap(cards, pair));
    const once = single.some(sorted);
    const twice = single.some((after) =>
      crossBoxPairs.some((pair) => sorted(swap(after, pair))),
    );
    const found = item.answer.match(/최솟값은 \$(\d)\$회/);
    const expected = once ? 1 : twice ? 2 : undefined;
    expect(found ? Number(found[1]) : undefined).toBe(expected);
    if (expected === undefined) {
      expect(cards.filter(Number.isInteger)).toHaveLength(3);
      expect(item.answer).toContain("분류할 수 없다");
    } else {
      expect(cards.filter(Number.isInteger)).toHaveLength(2);
      const swapClauses = [
        ...item.solution.matchAll(
          /([가나다]) 상자의 (\$[^$]+\$) 카드와 ([가나다]) 상자의 (\$[^$]+\$) 카드를 서로 바꾼다\./g,
        ),
      ];
      expect(swapClauses).toHaveLength(expected);
      const sortedBySolution = swapClauses.reduce(
        (order, [, first, a, second, b]) => {
          const i = order.indexOf(readFractions(a)[0]);
          const j = order.indexOf(readFractions(b)[0]);
          expect(Math.floor(i / 2)).toBe("가나다".indexOf(first));
          expect(Math.floor(j / 2)).toBe("가나다".indexOf(second));
          return swap(order, [i, j]);
        },
        cards,
      );
      expect(sorted(sortedBySolution)).toBe(true);
    }
    expect(swapFamily.verify(item).valid).toBe(true);
    expect(
      swapFamily.verify({
        ...item,
        content: item.content.replace("서로 다른 두 상자", "같은 상자"),
      }).valid,
    ).toBe(false);
    modes.add(expected);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(prompts.size).toBe(24);
  expect(modes).toEqual(new Set([1, 2, undefined]));
});
it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10201",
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
      "reasoning-m1-lesson-classify",
      "reasoning-m1-lesson-high-two-fraction-columns",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, distanceFamily.id, swapFamily.id]),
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
