import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerLinearMeaning } from "@/lib/examStudy/families/reasoning/m1LowerLinearMeaning";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "linear-meaning-local-test",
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
const section = "일차식의 뜻Ⅰ";
const [budgetFamily, rulesFamily] = m1LowerLinearMeaning.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-zero-coefficient";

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

function readTerms(tex: string) {
  const expanded = tex.replace(/\\frac\{x\}\{(\d+)\}/g, "1/$1x");
  return [...expanded.matchAll(/([+-]?)(\d+(?:\/\d+)?)?(x(?:\^\{(\d+)\})?)?/g)]
    .filter(([piece]) => piece)
    .map(([, sign, coefficient, variable, power]) => {
      const [numerator, denominator = "1"] = (coefficient ?? "1").split("/");
      return {
        degree: variable ? Number(power ?? 1) : 0,
        coefficient:
          ((sign === "-" ? -1 : 1) * Number(numerator)) / Number(denominator),
      };
    });
}

it("checks every degree bound against subsets of exponents and validates each printed example", () => {
  const outcomes = new Set<boolean>();
  const prompts = new Set<string>();
  for (let index = 0; index < 24; index++) {
    const item = budgetFamily.generate(0, index);
    const fields = [...item.content.matchAll(/\$([^$]+)\$/g)].map(
      ([, value]) => value,
    );
    const coefficients = fields[2].split(/,\\,/).map(Number);
    const budget = Number(fields[4]);
    const truth = new Set<number>();
    for (let mask = 1; mask < 2 ** (budget + 1); mask++) {
      const powers = Array.from(
        { length: budget + 1 },
        (_, degree) => degree,
      ).filter((degree) => mask & (1 << degree));
      if (
        powers.length === coefficients.length &&
        powers.reduce((a, b) => a + b) <= budget
      ) {
        truth.add(Math.max(...powers));
      }
    }
    expect(truth.has(budget)).toBe(coefficients.length === 2);
    const examples = [
      ...item.answer.matchAll(/\$(\d+)\$차인 식의 예는 \$([^$]+)\$/g),
    ];
    expect(examples.map(([, degree]) => Number(degree))).toEqual(
      [...truth].sort((a, b) => a - b),
    );
    for (const [, degree, polynomial] of examples) {
      const terms = readTerms(polynomial);
      expect(terms.map((term) => term.coefficient)).toEqual(coefficients);
      expect(
        terms.every((term, i) => i === 0 || term.degree > terms[i - 1].degree),
      ).toBe(true);
      expect(Math.max(...terms.map((term) => term.degree))).toBe(
        Number(degree),
      );
      expect(
        terms.reduce((sum, term) => sum + term.degree, 0),
      ).toBeLessThanOrEqual(budget);
    }
    const linear = truth.has(1);
    expect(item.answer).toContain(
      linear ? "일차식도 가능하다." : "일차식은 만들 수 없다.",
    );
    expect(budgetFamily.verify(item).valid).toBe(true);
    expect(
      budgetFamily.verify({
        ...item,
        content: item.content.replace("서로 다른 항들", "같을 수도 있는 항들"),
      }).valid,
    ).toBe(false);
    outcomes.add(linear);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(outcomes).toEqual(new Set([true, false]));
  expect(prompts.size).toBe(24);
});

function readLabels(tex: string) {
  return [...tex.matchAll(/\\mathrm\{([A-E])\}/g)].map(([, label]) => label);
}

it("checks coefficients, highest nonzero degree and both independent counterexample sets", () => {
  const outcomes = new Set<string>();
  const prompts = new Set<string>();
  for (let index = 0; index < 24; index++) {
    const item = rulesFamily.generate(0, index);
    const rows = [
      ...item.content.matchAll(
        /식 \$\\mathrm\{([A-E])\}\$에 적힌 내용은 \$([^$]+)\$/g,
      ),
    ];
    expect(rows).toHaveLength(5);
    const actual: string[] = [];
    const falseA: string[] = [];
    const falseB: string[] = [];
    for (const [, label, polynomial] of rows) {
      const coefficients = new Map(
        readTerms(polynomial).map((term) => [term.degree, term.coefficient]),
      );
      const xFactor = coefficients.get(1) ?? 0;
      const higher =
        (coefficients.get(2) ?? 0) !== 0 || (coefficients.get(3) ?? 0) !== 0;
      if (!higher && xFactor !== 0) {
        actual.push(label);
        const details = item.answer
          .split(". ")
          .find((line) => line.startsWith(`식 $\\mathrm{${label}}$에서`))!;
        const values = [...details.matchAll(/\$([^$]+)\$/g)]
          .slice(2)
          .map(([, value]) => {
            const rational = /^\\frac\{(\d+)\}\{(\d+)\}$/.exec(value);
            return rational
              ? Number(rational[1]) / Number(rational[2])
              : Number(value);
          });
        const constant = coefficients.get(0);
        expect(values).toEqual(
          constant === undefined ? [xFactor] : [xFactor, constant],
        );
        if (constant === undefined) expect(details).toContain("상수항은 없다");
      }
      if (!higher && xFactor === 0) falseA.push(label);
      if (higher && xFactor !== 0) falseB.push(label);
    }
    const falseSets =
      /가의 규칙에서 잘못 판정한 식은 (.+?)이고 나의 규칙에서는 (.+?)이다\./.exec(
        item.answer,
      )!;
    expect(readLabels(item.answer.split(". ")[0])).toEqual(actual);
    expect(readLabels(falseSets[1])).toEqual(falseA);
    expect(readLabels(falseSets[2])).toEqual(falseB);
    expect(item.answer).toContain(
      "일차항이 남고 차수가 그보다 높은 항이 없어야",
    );
    expect(rulesFamily.verify(item).valid).toBe(true);
    expect(
      rulesFamily.verify({
        ...item,
        content: item.content.replace(
          "나의 규칙은 일차항이 있으면",
          "나의 규칙은 일차항이 없으면",
        ),
      }).valid,
    ).toBe(false);
    outcomes.add(`${actual.length}/${falseA.length}/${falseB.length}`);
    prompts.add(item.content);
    checkRubric(item);
  }
  expect(outcomes).toEqual(new Set(["2/1/1", "1/2/1", "1/1/2"]));
  expect(prompts.size).toBe(24);
});

it("serves ten distinct written questions across the three lesson strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10302",
  );
  expect(unit).toMatchObject({ grade, chapter: "3. 방정식", section });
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
      "reasoning-m1-lesson-c-term",
      "reasoning-m1-equations-powers",
    ]),
  );
  const familyIds = lesson
    .filter((row) => row.difficulties.includes("심화하"))
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, budgetFamily.id, rulesFamily.id]),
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
