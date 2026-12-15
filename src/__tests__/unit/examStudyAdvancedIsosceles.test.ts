import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M2_ADVANCED_ISOSCELES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2AdvancedIsosceles";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-isosceles-teacher",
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
const section = "이등변삼각형의 성질";
const difficulty = "심화상";
const format = "객관식";
const [angles, lengths] = M2_ADVANCED_ISOSCELES_MCQ;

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
    Number(/^\$(\d+)(?:\^\\circ)?\$$/.exec(choice)![1]),
  );
  expect(numbers).toHaveLength(5);
  expect(new Set(numbers).size).toBe(5);
  return {
    question,
    numbers,
    answer: numbers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
  };
}

type Point = [number, number];
type Figure = { points: Record<string, Point>; labels: Record<string, string> };

const add = ([x, y]: Point, [u, v]: Point): Point => [x + u, y + v];
const sub = ([x, y]: Point, [u, v]: Point): Point => [x - u, y - v];
const scale = ([x, y]: Point, n: number): Point => [x * n, y * n];
const det = ([x, y]: Point, [u, v]: Point) => x * v - y * u;
const distance = (p: Point, q: Point) => Math.hypot(...sub(p, q));
const ray = (degrees: number): Point => [
  Math.cos((degrees * Math.PI) / 180),
  Math.sin((degrees * Math.PI) / 180),
];
function intersect(p: Point, direction: Point, q: Point, other: Point): Point {
  return add(
    p,
    scale(direction, det(sub(q, p), other) / det(direction, other)),
  );
}
function measure(p: Point, o: Point, q: Point) {
  const first = sub(p, o);
  const second = sub(q, o);
  const dot = first[0] * second[0] + first[1] * second[1];
  return (Math.atan2(Math.abs(det(first, second)), dot) * 180) / Math.PI;
}
function interior(p: Point, a: Point, b: Point) {
  expect(distance(a, p) + distance(p, b)).toBeCloseTo(distance(a, b), 8);
  expect(distance(a, p)).toBeGreaterThan(0);
  expect(distance(p, b)).toBeGreaterThan(0);
}

function independentAngles(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  expect(question).toContain(
    "$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{CD}}=\\overline{\\mathrm{DE}}$",
  );
  const match = /\+(\d+)\\angle\\mathrm\{BAD\}=(\d+)\^\\circ/.exec(question)!;
  const multiplier = Number(match[1]);
  const total = Number(match[2]);

  // Solve from the vertex at C first, without using the engine's base-angle search.
  // The exterior equation gives BAD; the angle at D then closes triangle ABD.
  const atC = (total + 180 * multiplier - 180) / (4 * multiplier - 1);
  const atB = 180 - 2 * atC;
  const split = (total - (180 - atC)) / multiplier;
  expect(split).toBeCloseTo(180 - 2 * atB);
  const construct = (base: number, c: number, part: number) => {
    const B: Point = [0, 0];
    const C: Point = [1, 0];
    const F: Point = [1.5, 0];
    const A = intersect(B, ray(base), C, ray(180 - c));
    const D = intersect(A, ray(180 + base + part), B, [1, 0]);
    const E = intersect(D, ray(base), A, sub(C, A));
    interior(D, B, C);
    interior(E, A, C);
    expect(det(sub(E, D), sub(A, B))).toBeCloseTo(0, 8);
    expect(measure(E, C, F) + multiplier * measure(B, A, D)).toBeCloseTo(
      total,
      8,
    );
    return {
      equal1: distance(A, B) - distance(A, D),
      equal2: distance(C, D) - distance(D, E),
      target: measure(D, A, C),
    };
  };

  const full = construct(atB, atC, split);
  expect(full.equal1).toBeCloseTo(0, 8);
  expect(full.equal2).toBeCloseTo(0, 8);
  expect(full.target).toBeCloseTo(answer!, 8);
  expect(numbers.filter((n) => Math.abs(n - full.target) < 1e-8)).toEqual([
    answer,
  ]);

  const withoutAB = construct(
    atB + 2 * multiplier,
    atC - multiplier,
    split - 1,
  );
  expect(withoutAB.equal2).toBeCloseTo(0, 8);
  expect(withoutAB.equal1).not.toBeCloseTo(0, 6);
  expect(withoutAB.target).not.toBeCloseTo(answer!, 6);

  const withoutCD = construct(atB + 1, atC - 2 * multiplier, split - 2);
  expect(withoutCD.equal1).toBeCloseTo(0, 8);
  expect(withoutCD.equal2).not.toBeCloseTo(0, 6);
  expect(withoutCD.target).not.toBeCloseTo(answer!, 6);

  const { A, B, C, D, E, F } = (item.figureSpec as unknown as Figure).points;
  interior(D!, B!, C!);
  interior(E!, A!, C!);
  interior(C!, B!, F!);
  expect(det(sub(E!, D!), sub(A!, B!))).toBeCloseTo(0, 8);
  expect(distance(A!, B!)).toBeCloseTo(distance(A!, D!), 8);
  expect(distance(C!, D!)).toBeCloseTo(distance(D!, E!), 8);
  expect(measure(D!, A!, C!)).toBeLessThan(answer!);
}

function independentLengths(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  expect(question).toContain(
    "$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$",
  );
  expect(question).toContain(
    "$\\overline{\\mathrm{BD}}=\\overline{\\mathrm{CE}}$",
  );
  const match =
    /\{BC\}\}=(\d+)\$, \$.*?\{CD\}\}=(\d+)\$이고, .*둘레가 \$(\d+)\$/.exec(
      question,
    )!;
  const width = Number(match[1]);
  const whole = Number(match[2]);
  const perimeter = Number(match[3]);

  // The perimeter fixes an ellipse of possible crossings. For the original
  // equal-length conditions its center line supplies P. Reconstruct D, A and
  // E from the known CD and intersect the two lines to measure PE.
  const B: Point = [-width / 2, 0];
  const C: Point = [width / 2, 0];
  const a = (perimeter - width) / 2;
  const b = Math.sqrt(a ** 2 - B[0] ** 2);
  const construct = (offset: number, diagonal: number) => {
    const P: Point = [offset, b * Math.sqrt(1 - (offset / a) ** 2)];
    const D = add(C, scale(sub(P, C), diagonal / distance(C, P)));
    const A = intersect(B, sub(D, B), [0, 0], [0, 1]);
    const E = intersect(B, sub(P, B), A, sub(C, A));
    interior(D, A, B);
    interior(E, A, C);
    interior(P, B, E);
    interior(P, C, D);
    expect(distance(B, P) + distance(C, P) + width).toBeCloseTo(perimeter, 8);
    expect(distance(A, B)).toBeCloseTo(distance(A, C), 8);
    expect(distance(C, D)).toBeCloseTo(diagonal, 8);
    return { equality: distance(B, D) - distance(C, E), pe: distance(P, E) };
  };
  const full = construct(0, whole);
  expect(full.equality).toBeCloseTo(0, 8);
  expect(full.pe).toBeCloseTo(answer!, 8);
  expect(numbers.filter((n) => Math.abs(n - full.pe) < 1e-8)).toEqual([answer]);

  const withoutDiagonal = construct(0, (a + whole) / 2);
  expect(withoutDiagonal.equality).toBeCloseTo(0, 8);
  expect(withoutDiagonal.pe).not.toBeCloseTo(answer!, 6);

  const withoutEqual = construct(width / 100, whole);
  expect(withoutEqual.equality).not.toBeCloseTo(0, 6);
  expect(withoutEqual.pe).not.toBeCloseTo(answer!, 6);

  const {
    A,
    B: bFig,
    C: cFig,
    D,
    E,
    P,
  } = (item.figureSpec as unknown as Figure).points;
  interior(D!, A!, bFig!);
  interior(E!, A!, cFig!);
  interior(P!, bFig!, E!);
  interior(P!, cFig!, D!);
  expect(distance(A!, bFig!)).toBeCloseTo(distance(A!, cFig!), 8);
  expect(distance(bFig!, D!)).toBeCloseTo(distance(cFig!, E!), 8);
  expect(distance(P!, E!) / distance(bFig!, cFig!)).toBeLessThan(
    full.pe / width,
  );
}

function verifySVG(svg: string, expected: string) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual([...expected]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(5);
}

describe("J20501 advanced isosceles triangles", () => {
  it("checks all statements, ablated constructions, unique choices, TeX and strict SVG", async () => {
    for (const [family, solve, wanted, labels] of [
      [angles, independentAngles, 27, "ABCDEF"],
      [lengths, independentLengths, 24, "ABCDEP"],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const figures = new Set<string>();
      for (let seed = 0; seed < 2_048 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        solve(item);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(formula).not.toMatch(
            /(?:\\angle|\\overline\{|\\overrightarrow\{)(?!\\mathrm\{)/,
          );
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
        figures.add(JSON.stringify(item.figureSpec));
      }
      expect(seen.size).toBe(wanted);
      expect(figures.size).toBe(1);
      const item = family.generate(18, 0);
      const result = await renderFigureSpec(item.figureSpec, { strict: true });
      if (!result.ok) throw Error(result.error);
      expect(result.droppedDimensions).toBeUndefined();
      verifySVG(result.svg, labels);
      expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
      const figure = item.figureSpec as unknown as Figure;
      const relabel = {
        ...item.figureSpec!,
        labels: { ...figure.labels, A: "Z" },
      };
      expect(family.verify({ ...item, figureSpec: relabel }).valid).toBe(false);
    }
  }, 20_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20501",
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
      "mcq:중2:three-possible-equal-sides",
      angles.id,
      lengths.id,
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
        if (item.familyId === angles.id) {
          independentAngles(item);
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!, "ABCDEF");
        }
        if (item.familyId === lengths.id) {
          independentLengths(item);
          verifySVG(item.figureSvg!, "ABCDEP");
        }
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
