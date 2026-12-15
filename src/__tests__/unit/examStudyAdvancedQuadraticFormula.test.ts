import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_QUADRATIC_FORMULA_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedQuadraticFormula";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-quadratic-formula-teacher",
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
const section = "이차방정식의 근의 공식과 응용";
const difficulty = "심화상";
const format = "객관식";
const [squares, common] = M3_ADVANCED_QUADRATIC_FORMULA_MCQ;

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

function readItem(item: ExamStudyDraft) {
  const { question, choices } = parseProblemContent(item.content);
  const numbers = choices.map((choice) =>
    Number(/^\$(-?\d+)\$$/.exec(choice)![1]),
  );
  expect(numbers).toHaveLength(5);
  expect(new Set(numbers).size).toBe(5);
  return {
    question,
    numbers,
    answer: numbers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
  };
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-8;
const total = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0);

function roots(a: number, b: number, c: number) {
  // Use the centered form, retaining a double root only once.
  const center = -b / (2 * a);
  const widthSquared = (b * b - 4 * a * c) / (4 * a * a);
  if (widthSquared < 0) return [];
  if (widthSquared === 0) return [center];
  const radius = Math.sqrt(widthSquared);
  return [center - radius, center + radius];
}

function checkSquares(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, direction, printedSum, printedProduct] =
    /\$u\^2\$은 \$v\^2\$보다 (크다|작다).*y\^2-(\d+)y\+(\d+)=0/.exec(question)!;
  const sum = Number(printedSum);
  const product = Number(printedProduct);
  expect(question).toContain("$u<0<v$");
  const compare = (u: number, v: number) =>
    direction === "크다" ? u ** 2 > v ** 2 : u ** 2 < v ** 2;

  // Derive candidates in coefficient space, then evaluate both printed equations.
  const candidates = [];
  for (const c of [-Math.sqrt(product), Math.sqrt(product)]) {
    const magnitude = Math.sqrt(sum + 2 * c);
    for (const b of [magnitude, -magnitude]) {
      const [u, v] = roots(1, b, c);
      expect(u).toBeLessThan(v!);
      for (const root of [u!, v!]) {
        expect(close(root ** 2 + b * root + c, 0)).toBe(true);
        expect(close(root ** 4 - sum * root ** 2 + product, 0)).toBe(true);
      }
      expect(close(u! ** 2 + v! ** 2, sum)).toBe(true);
      candidates.push({
        value: b + c,
        opposite: u! < 0 && v! > 0,
        order: compare(u!, v!),
      });
    }
  }
  const exact = candidates.filter(({ opposite, order }) => opposite && order);
  expect(exact).toHaveLength(1);
  expect(numbers.filter((number) => close(number, exact[0]!.value))).toEqual([
    answer,
  ]);
  expect(
    candidates.some(
      ({ value, opposite, order }) =>
        opposite && !order && !close(value, answer!),
    ),
  ).toBe(true);
  expect(
    candidates.some(
      ({ value, opposite, order }) =>
        !opposite && order && !close(value, answer!),
    ),
  ).toBe(true);
  return direction;
}

function checkCommon(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [xFactor, tFactor, constant, signedSetting] =
    /P\(x\)=2x\^2-(\d+)x\+(\d+)t\+(\d+).*P\(x\)\+\(t([+-]\d+)\)\(x-t\)=0/
      .exec(question)!
      .slice(1)
      .map(Number);
  const setting = -signedSetting!;
  expect(question).toContain("$t$는 정수");

  // Use the complete two polynomials from the stem. Check their roots by
  // intersection instead of using the engine's special-case sign rule.
  const intersection = (t: number) => {
    const k = tFactor! * t + constant!;
    const offset = t - setting;
    const first = roots(2, -xFactor!, k);
    const second = roots(2, -xFactor! + offset, k - offset * t);
    return first.filter((x) => second.some((y) => close(x, y)));
  };
  const rootQ = roots(2, tFactor! - xFactor!, constant!);
  // Outside the search, t differs from the coincident setting and
  // |2t²| exceeds |(tFactor-xFactor)t|+constant, so it cannot be a root.
  const bound =
    1 + Math.max(Math.abs(setting), Math.abs(tFactor! - xFactor!) + constant!);
  const eligible: number[] = [];
  const anySign: number[] = [];
  const anyPositive: number[] = [];
  for (let t = -bound; t <= bound; t++) {
    const shared = intersection(t);
    const count = shared.filter((x) => x > 0).length;
    if (count === 1) eligible.push(t);
    if (shared.length === 1) anySign.push(t);
    if (count > 0) anyPositive.push(t);
  }
  expect(numbers.filter((number) => number === total(eligible))).toEqual([
    answer,
  ]);

  const additional = rootQ.filter(
    (t) =>
      t > 0 &&
      !Number.isInteger(t) &&
      intersection(t).filter((x) => x > 0).length === 1,
  );
  expect(additional).toHaveLength(1);
  expect(total([...eligible, ...additional])).not.toBe(answer);

  const sharedAtSetting = intersection(setting);
  if (sharedAtSetting.length === 2) {
    if (sharedAtSetting.some((x) => x <= 0))
      expect(total(anySign)).not.toBe(answer);
    else expect(total(anyPositive)).not.toBe(answer);
  }
  return sharedAtSetting.map(Math.sign).join(",") || "none";
}

describe("J30302 advanced quadratic formula", () => {
  it("solves all 91 printed parameter combinations and tests boundary and removed conditions", () => {
    const squareEdges = new Set<string>();
    const commonEdges = new Set<string>();
    for (const [family, count] of [
      [squares, 54],
      [common, 37],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 16_384 && seen.size < count; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        if (family === squares) squareEdges.add(checkSquares(item));
        else commonEdges.add(checkCommon(item));
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.figureSpec).toBeNull();
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(count);
    }
    expect(squareEdges).toEqual(new Set(["크다", "작다"]));
    expect(commonEdges).toEqual(new Set(["none", "-1,1", "0,1", "1", "1,1"]));
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30302",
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
        (entry) =>
          entry.unitSections.includes(section) &&
          entry.formats.includes(format) &&
          (!entry.difficulties.length ||
            entry.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const expected = [
      "legacy:mid:3-1|이차방정식의 활용|53V",
      squares.id,
      common.id,
    ];

    for (const seed of [1, 18, 79]) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          preferDistinctFamilies: true,
        }),
      );
      expect(response.status).toBe(200);
      const { data: result }: { data: ExamStudyGeneration } =
        await response.json();
      expect(result.status).toBe("complete");
      expect(result.questions).toHaveLength(10);
      expect(
        new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
      ).toEqual(new Set(expected));
      expect(
        expected
          .map(
            (id) =>
              result.questions.filter(({ familyId }) => id === familyId).length,
          )
          .sort((a, b) => a - b),
      ).toEqual([3, 3, 4]);
      expect(
        new Set(result.questions.map(({ contentDigest }) => contentDigest))
          .size,
      ).toBe(10);
      for (const item of result.questions) {
        expect(item).toMatchObject({
          course,
          difficulty,
          questionType: format,
        });
        expect(item.unitSections).toContain(section);
        if (item.familyId === squares.id) checkSquares(item);
        if (item.familyId === common.id) checkCommon(item);
      }
      const output = await resolve(
        practiceRequest(
          {
            recipe: result.recipe,
            expectedDigest: result.digest,
          },
          true,
        ),
      );
      expect(output.status).toBe(200);
      expect(await output.json()).toEqual({
        data: { digest: result.digest, deliveredCount: 10 },
      });
    }
  }, 30_000);
});
