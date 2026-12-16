import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3LowerSquareRoots } from "@/lib/examStudy/families/reasoning/m3LowerSquareRoots";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "square-roots-local-test",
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

const grade = "중3";
const section = "제곱근의 뜻과 성질";
const [countFamily, distanceFamily] = m3LowerSquareRoots.map(
  createReasoningFamily,
);
const existing = "reasoning-m3-lesson-lower-lost-sign";

function checkRubric(item: ExamStudyDraft, criterionPoints: number[]) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map((criterion) => criterion.points)).toEqual(
    criterionPoints,
  );
  for (const criterion of rubric.criteria.filter(
    (criterion) => criterion.role === "method",
  )) {
    expect(criterion.scoring.partial.map((mark) => mark.points)).toEqual([1]);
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

function realRoots(value: number) {
  const magnitude = Math.sqrt(value);
  return Number.isNaN(magnitude) ? [] : [...new Set([-magnitude, magnitude])];
}

it("checks every change of root count with actual real roots on both sides and at each boundary", () => {
  const prompts = new Set<string>();
  for (let variant = 0; variant < 32; variant++) {
    const item = countFamily.generate(0, variant);
    prompts.add(item.content);
    const [, operator, number] = /나 카드에는 \$\(x([+-])(\d+)\)\^2/.exec(
      item.content,
    )!;
    const center = Number(number) * (operator === "+" ? -1 : 1);
    const boundaries = [0, center].sort((a, b) => a - b);
    const samples = [
      boundaries[0] - 1,
      boundaries[0],
      center / 2,
      boundaries[1],
      boundaries[1] + 1,
    ];
    const compare = (x: number) =>
      Math.sign(realRoots(x).length - realRoots((x - center) ** 2).length);
    expect(samples.map(compare)).toEqual(
      center > 0 ? [-1, -1, 0, 1, 0] : [-1, -1, -1, -1, 0],
    );
    if (center > 0) {
      expect(item.answer).toContain(`$x=${center}$일 때`);
      expect(item.answer).toContain(String.raw`$x\ne${center}$`);
    } else {
      expect(item.answer).toContain("가의 개수가 더 많은 경우는 없다.");
    }
    expect(item.answer).toContain(String.raw`$x\le0$`);
    // Counting principal roots only would lose the comparison at a
    // positive center, and omitting zero would leave the origin uncovered.
    expect(realRoots(0)).toEqual([0]);
    expect(realRoots((center - center) ** 2)).toEqual([0]);
    expect(countFamily.verify(item).valid).toBe(true);
    expect(
      countFamily.verify({
        ...item,
        content: item.content.replace("실수인 제곱근", "양의 제곱근"),
      }).valid,
    ).toBe(false);
    checkRubric(item, [2, 2, 2, 1]);
  }
  expect(prompts.size).toBe(32);
});

it("checks every strict distance order against exact distances and rejects both endpoints", () => {
  const targets = new Set<string>();
  const prompts = new Set<string>();
  for (let variant = 0; variant < 36; variant++) {
    const item = distanceFamily.generate(0, variant);
    prompts.add(item.content);
    const points = [
      ...item.content.matchAll(/\\sqrt\{\(x([+-])(\d+)\)\^2\}/g),
    ].map(([, sign, n]) => Number(n) * (sign === "+" ? -1 : 1));
    const target = /다르고 ([가나다])의 값이/.exec(item.content)![1];
    targets.add(target);
    const index = "가나다".indexOf(target);
    const ranges = [...item.answer.matchAll(/\$([^$]+)\$/g)].map(
      ([, bound]) => bound,
    );
    const allowed = (x: number) =>
      ranges.some((bound) => {
        const tokens = bound.split(/[<>]/);
        if (tokens.length === 3)
          return Number(tokens[0]) < x && x < Number(tokens[2]);
        return bound.includes("<")
          ? x < Number(tokens[1])
          : x > Number(tokens[1]);
      });
    const lower = points[0] - 2;
    const upper = points[2] + 2;
    // Even integer anchor coordinates put every order-change boundary on
    // this grid, with at least one sample in each open interval.
    for (let x = lower; x <= upper; x += 0.5) {
      const distance = points.map((point) => Math.abs(x - point));
      const other = distance
        .filter((_, i) => i !== index)
        .sort((a, b) => a - b);
      expect(allowed(x)).toBe(
        other[0] < distance[index] && distance[index] < other[1],
      );
    }
    for (const [, endpoint] of item.answer.matchAll(/(?<![0-9-])(-?\d+)/g)) {
      const x = Number(endpoint);
      const distance = points.map((point) => Math.abs(x - point));
      expect(new Set(distance).size).toBe(2);
      expect(allowed(x)).toBe(false);
    }
    expect(distanceFamily.verify(item).valid).toBe(true);
    expect(
      distanceFamily.verify({
        ...item,
        content: item.content.replace("세 값이 모두 다르고 ", ""),
      }).valid,
    ).toBe(false);
    checkRubric(item, [2, 2, 1]);
  }
  expect(prompts.size).toBe(36);
  expect(targets).toEqual(new Set(["가", "나", "다"]));
});

it("serves ten distinct questions across three strategies and resolves them for print", async () => {
  const units = buildUnitCodePrefixes(CURRICULUM_UNITS);
  expect(units.find(({ prefix }) => prefix === "J30101")).toMatchObject({
    grade,
    chapter: "1. 실수와 그 계산",
    section,
  });
  expect(units.find(({ prefix }) => prefix === "J30102")).toMatchObject({
    grade,
    section: "무리수와 실수",
  });
  expect(units.find(({ prefix }) => prefix === "J30103")).toMatchObject({
    grade,
    section: "근호를 포함한 식의 계산",
  });
  const url = "http://localhost/api/exam/practice";
  const catalog = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const familyIds = data.families
    .filter(
      (row) =>
        row.unitSections.includes(section) &&
        row.difficulties.includes("심화하") &&
        row.formats.includes("서술형"),
    )
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, countFamily.id, distanceFamily.id]),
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
  for (const seed of [1, 3, 18, 37, 79, 102]) {
    const body = {
      course: grade,
      format: "서술형",
      difficulty: "심화하",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      preferDistinctFamilies: true,
    };
    const response = await POST(request("", body));
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
    expect(result.status).toBe("complete");
    expect(result.deliveredCount).toBe(10);
    expect(
      new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
    ).toEqual(new Set(familyIds));
    expect(
      familyIds
        .map(
          (id) =>
            result.questions.filter(({ familyId }) => id === familyId).length,
        )
        .sort(),
    ).toEqual([3, 3, 4]);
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
