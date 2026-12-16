import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M2_ADVANCED_EQUATION_GRAPHS_MCQ } from "@/lib/examStudy/families/multipleChoice/m2AdvancedEquationGraphs";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-equation-graphs-teacher",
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

const course = "중2";
const section = "일차함수와 일차방정식";
const difficulty = "심화상";
const format = "객관식";
const [invariantLine, integerBands] = M2_ADVANCED_EQUATION_GRAPHS_MCQ;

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

function independentInvariantLine(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, shiftText, shiftedBackText, inputText, lowText, highText] =
    /\(y\+(\d+),x-(\d+)\).*x=(\d+)\$인 점의 \$y\$좌표가 \$(-?\d+)\$ 이상 \$(-?\d+)\$/.exec(
      question,
    )!;
  const shift = Number(shiftText);
  const shiftedBack = Number(shiftedBackText);
  const input = Number(inputText);
  const low = Number(lowText);
  const high = Number(highText);
  const all = [];
  const omitted = [];
  const onLine = (a: number, b: number, x: number, y: number) =>
    a * x + y === b;
  const movedOnLine = (a: number, b: number, x: number) =>
    onLine(a, b, b - a * x + shift, x - shiftedBack);

  // Differences between two moved points are (-a,1). This direction
  // belongs to ax+y=b exactly when a*(-a)+1=0. Check one moved point too.
  for (let a = -3; a <= 3; a++) {
    for (let y = low; y <= high; y++) {
      const b = a * input + y;
      omitted.push([a, b]);
      if (onLine(a, 0, -a, 1) && movedOnLine(a, b, 0)) {
        all.push([a, b]);
        for (const x of [-5, 2, 1.5]) expect(movedOnLine(a, b, x)).toBe(true);
      }
    }
  }
  expect(all).toHaveLength(answer);
  expect(omitted.length).toBeGreaterThan(answer);
  expect(numbers).toContain(omitted.length);
  for (const y of [low - 1, high + 1])
    expect(movedOnLine(1, input + y, 0)).toBe(true);

  const observed = input - shift;
  const branch =
    observed < low
      ? "below"
      : observed === low
        ? "at-low"
        : observed > high
          ? "above"
          : observed === high
            ? "at-high"
            : "interior";
  expect(all.some(([a, b]) => a === -1 && b === -shift)).toBe(
    low <= observed && observed <= high,
  );
  return branch;
}

function independentIntegerBand(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, pText, qText, cText, loText, centerText, hiText, limitText] =
    /\$(\d+)x-(\d+)y=(-?\d+)\$.*\$(\d+)\\le \|y-x-(\d+)\|\\le (\d+)\$.*\$x\+y\\le (-?\d+)\$/.exec(
      question,
    )!;
  const [p, q, c, inner, center, outer, limit] = [
    pText,
    qText,
    cText,
    loText,
    centerText,
    hiText,
    limitText,
  ].map(Number) as [number, number, number, number, number, number, number];
  expect(p - q).toBe(1);
  const factor = p + q;
  // Inspect the possible integer sums w=x+y. On the printed line,
  // x=(c+qw)/(p+q); this enumerates points independently of d=y-x.
  const fromSum = (w: number) => {
    const x = (c + q * w) / factor;
    const y = w - x;
    return { x, y, w, gap: y - x - center };
  };
  const minW = 2 * c + factor * (center - outer);
  const maxW = 2 * c + factor * (center + outer);
  const all: ReturnType<typeof fromSum>[] = [];
  for (let w = minW; w <= maxW; w++) {
    const point = fromSum(w);
    if (Number.isInteger(point.x)) all.push(point);
  }
  for (const { x, y } of all) {
    expect(Number.isInteger(y)).toBe(true);
    expect(p * x - q * y).toBe(c);
  }
  const allowable = all.filter(
    ({ gap }) => inner <= Math.abs(gap) && Math.abs(gap) <= outer,
  );
  const selected = allowable.filter(({ w }) => w <= limit);
  const sum = (points: typeof all) =>
    points.reduce((total, { x }) => total + x, 0);
  expect(new Set(selected.map(({ x }) => x)).size).toBe(selected.length);
  expect(sum(selected)).toBe(answer);
  expect(sum(allowable)).toBeGreaterThan(answer);
  expect(numbers).toContain(sum(allowable));
  const filledCenter = all.filter(({ w }) => w <= limit);
  expect(sum(filledCenter)).toBeGreaterThan(answer);
  expect(numbers).toContain(sum(filledCenter));

  const noOuter = fromSum(minW - factor);
  expect(noOuter.w).toBeLessThan(limit);
  expect(Math.abs(noOuter.gap)).toBe(outer + 1);
  expect(Number.isInteger(noOuter.x)).toBe(true);
  const fractional = fromSum(minW + 1);
  expect(Math.abs(fractional.gap)).toBeGreaterThan(inner);
  expect(Math.abs(fractional.gap)).toBeLessThan(outer);
  expect(fractional.w).toBeLessThan(limit);
  expect(Number.isInteger(fractional.x)).toBe(false);
  return (
    selected.filter(({ gap }) => gap > 0).length +
    ":" +
    ((limit - 2 * c) % factor)
  );
}

describe("J20408 advanced linear equations and graphs", () => {
  it("verifies every statement, strict choices, and differences when conditions are removed", () => {
    for (const [family, solve, wanted, branchCount] of [
      [invariantLine, independentInvariantLine, 375, 5],
      [integerBands, independentIntegerBand, 720, 3],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const branches = new Set<string>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        const branch = solve(item);
        branches.add(branch.split(":")[0]!);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        expect(item.solution).not.toMatch(/(?<!\\)\dle /);
        if (seen.size <= 12) {
          for (const [, formula] of (item.content + item.solution).matchAll(
            /\$([^$]+)\$/g,
          ))
            expect(() =>
              katex.renderToString(formula!, { strict: "error" }),
            ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
      expect(branches.size).toBe(branchCount);
    }
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin at four per family", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20408",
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
      "legacy:mid:2-1|일차함수와 일차방정식의 관계|136X",
      invariantLine.id,
      integerBands.id,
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
        if (item.familyId === invariantLine.id) independentInvariantLine(item);
        if (item.familyId === integerBands.id) independentIntegerBand(item);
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
