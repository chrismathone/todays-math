import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_INSCRIBED_APPLICATIONS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedInscribedApplications";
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
      id: "advanced-inscribed-applications-teacher",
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
const section = "원주각의 활용";
const difficulty = "심화상";
const format = "객관식";
const [tangents, altitude] = M3_ADVANCED_INSCRIBED_APPLICATIONS_MCQ;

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
type Points<T extends string> = Record<T, Point>;
type Figure<T extends string> = {
  points: Points<T>;
  circles: { disk: { center: string; radius: number } };
  labels: Record<string, string>;
};

type TangentLabel = "A" | "B" | "C" | "D" | "O" | "P" | "U" | "V";
type AltitudeLabel = "A" | "B" | "C" | "D" | "E" | "H" | "O";

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const det = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const distance = (p: Point, q: Point) => Math.hypot(...sub(p, q));
function measure(p: Point, vertex: Point, q: Point) {
  const a = sub(p, vertex);
  const b = sub(q, vertex);
  return (Math.atan2(Math.abs(det(a, b)), dot(a, b)) * 180) / Math.PI;
}
function insideSegment(p: Point, a: Point, b: Point) {
  expect(distance(a, p) + distance(p, b)).toBeCloseTo(distance(a, b), 7);
  expect(distance(a, p)).toBeGreaterThan(0);
  expect(distance(p, b)).toBeGreaterThan(0);
}

function reconstructTangents(
  acDegrees: number,
  cbDegrees: number,
): Points<TangentLabel> {
  const onUnitCircle = (degrees: number): Point => [
    Math.cos((degrees * Math.PI) / 180),
    Math.sin((degrees * Math.PI) / 180),
  ];
  const A = onUnitCircle(0);
  const C = onUnitCircle(acDegrees);
  const B = onUnitCircle(acDegrees + cbDegrees);
  const D = onUnitCircle(210);
  // Solve the two normal-form line equations A·X = 1 and B·X = 1.
  const meet = (a: Point, b: Point): Point => [
    (b[1] - a[1]) / det(a, b),
    (a[0] - b[0]) / det(a, b),
  ];
  return { O: [0, 0], A, B, C, D, P: meet(A, B), U: meet(A, C), V: meet(B, C) };
}

function checkTangencies(points: Points<TangentLabel>, radius: number) {
  const { O, A, B, C, D, P, U, V } = points;
  for (const vertex of [A, C, B, D]) {
    expect(distance(vertex, O)).toBeCloseTo(radius, 7);
  }
  insideSegment(U, P, A);
  insideSegment(V, P, B);
  insideSegment(C, U, V);
  expect(dot(sub(A, O), sub(P, A))).toBeCloseTo(0, 7);
  expect(dot(sub(B, O), sub(P, B))).toBeCloseTo(0, 7);
  expect(dot(sub(C, O), sub(U, C))).toBeCloseTo(0, 7);
  expect(det(sub(B, A), sub(C, A)) * det(sub(B, A), sub(D, A))).toBeLessThan(0);
  expect(measure(A, O, C) + measure(C, O, B)).toBeCloseTo(measure(A, O, B), 7);
  const atU = measure(P, U, V);
  const atV = measure(P, V, U);
  return {
    target: measure(A, U, C),
    ratio: atU / atV,
    sum: measure(U, P, V) + measure(C, D, B),
  };
}

function tangentCheck(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match = /\$의 \$(\d+)\$배.*\{CDB\}=(\d+)\^\\circ/.exec(question)!;
  const multiplier = Number(match[1]);
  const total = Number(match[2]);
  expect(question).toContain("긴 호");
  // With CDB as half of angle V, solve for the three triangle angles
  // and construct the tangents from the resulting vertex-angle pair.
  const v = (180 - total) / (multiplier + 0.5);
  const u = multiplier * v;
  const full = checkTangencies(reconstructTangents(u, v), 1);
  expect(full.sum).toBeCloseTo(total, 8);
  expect(full.ratio).toBeCloseTo(multiplier, 8);
  expect(numbers.filter((n) => Math.abs(n - full.target) < 1e-8)).toEqual([
    answer,
  ]);

  const withoutSum = checkTangencies(
    reconstructTangents(u + multiplier, v + 1),
    1,
  );
  expect(withoutSum.ratio).toBeCloseTo(multiplier, 8);
  expect(withoutSum.sum).not.toBeCloseTo(total, 8);
  expect(withoutSum.target).not.toBeCloseTo(answer!, 8);

  const withoutRatio = checkTangencies(reconstructTangents(u + 1, v - 2), 1);
  expect(withoutRatio.sum).toBeCloseTo(total, 8);
  expect(withoutRatio.ratio).not.toBeCloseTo(multiplier, 8);
  expect(withoutRatio.target).not.toBeCloseTo(answer!, 8);

  const sketch = item.figureSpec as unknown as Figure<TangentLabel>;
  const measured = checkTangencies(sketch.points, sketch.circles.disk.radius);
  expect(measured.ratio).toBeCloseTo(multiplier, 8);
  expect(measured.target).not.toBeCloseTo(answer!, 5);
}

function altitudeCheck(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match = /\{AE\}\}=(\d+).*\{EC\}\}=(\d+).*\{BH\}\}=(\d+)/.exec(
    question,
  )!;
  const p = Number(match[1]);
  const q = Number(match[2]);
  const bh = Number(match[3]);
  // With E as origin, CH is perpendicular to AB. Intersect CH with BE
  // and search the unique acute placement of B having the printed BH.
  const heightH = (b: number) => (p * q) / b;
  let low = Math.sqrt(p * q);
  let high = low + bh;
  for (let i = 0; i < 60; i++) {
    const b = (low + high) / 2;
    if (b - heightH(b) < bh) low = b;
    else high = b;
  }
  const b = (low + high) / 2;
  const construct = (top: number, h: number): Points<AltitudeLabel> => {
    const A: Point = [-p, 0];
    const B: Point = [0, top];
    const C: Point = [q, 0];
    const E: Point = [0, 0];
    const H: Point = [0, h];
    const ox = (q - p) / 2;
    // Equate squared distances from the center to A and B.
    const oy = (top ** 2 + ox ** 2 - (p + ox) ** 2) / (2 * top);
    const O: Point = [ox, oy];
    const D: Point = [0, 2 * oy - top];
    return { A, B, C, D, E, H, O };
  };

  const validate = (
    { A, B, C, D, E, H, O }: Points<AltitudeLabel>,
    radius: number,
  ) => {
    for (const vertex of [A, B, C, D]) {
      expect(distance(O, vertex)).toBeCloseTo(radius, 7);
    }
    insideSegment(E, A, C);
    insideSegment(E, B, D);
    insideSegment(H, B, E);
    expect(dot(sub(B, E), sub(C, A))).toBeCloseTo(0, 7);
    expect(dot(sub(A, B), sub(C, B))).toBeGreaterThan(0);
    return {
      across: dot(sub(H, C), sub(B, A)),
      bh: distance(B, H),
      target: distance(B, D),
      side: distance(A, E),
    };
  };
  const full = construct(b, heightH(b));
  const first = validate(full, distance(full.O, full.A));
  expect(first.across).toBeCloseTo(0, 7);
  expect(first.bh).toBeCloseTo(bh, 8);
  expect(distance(full.H, full.E)).toBeCloseTo(distance(full.D, full.E), 8);
  expect(numbers.filter((n) => Math.abs(n - first.target) < 1e-8)).toEqual([
    answer,
  ]);

  const withoutBH = construct(b + 1, heightH(b + 1));
  const second = validate(withoutBH, distance(withoutBH.O, withoutBH.A));
  expect(second.across).toBeCloseTo(0, 7);
  expect(second.bh).not.toBeCloseTo(bh, 7);
  expect(second.target).not.toBeCloseTo(answer!, 7);

  const withoutAltitude = construct(b + 1, b + 1 - bh);
  const third = validate(
    withoutAltitude,
    distance(withoutAltitude.O, withoutAltitude.A),
  );
  expect(third.across).not.toBeCloseTo(0, 7);
  expect(third.bh).toBeCloseTo(bh, 7);
  expect(third.target).not.toBeCloseTo(answer!, 7);

  const sketch = item.figureSpec as unknown as Figure<AltitudeLabel>;
  const measured = validate(sketch.points, sketch.circles.disk.radius);
  expect(measured.across).toBeCloseTo(0, 7);
  expect(measured.target / measured.side).not.toBeCloseTo(first.target / p, 5);
}

function verifySVG(svg: string, expected: string, segments: number) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual([...expected]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(segments);
  expect(svg).toMatch(/<circle [^>]*r="\d{2,}(?:\.\d+)?"/);
}

describe("J30604 advanced inscribed angle applications", () => {
  it("verifies every statement, distractor, ablation and schematic angle or length", async () => {
    for (const [
      family,
      check,
      wanted,
      labels,
      segments,
      diagramCount,
      paragraphs,
    ] of [
      [tangents, tangentCheck, 18, "ABCDOPUV", 8, 2, 3],
      [altitude, altitudeCheck, 35, "ABCDEHO", 7, 1, 4],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const figures = new Set<string>();
      for (let seed = 0; seed < 8_192 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        check(item);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(paragraphs);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(formula).not.toMatch(
            /(?:\\angle|\\overline\{|\\overrightarrow\{|\\overleftrightarrow\{)(?!\\mathrm\{)/,
          );
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }

        const figureKey = JSON.stringify(item.figureSpec);
        if (!figures.has(figureKey)) {
          figures.add(figureKey);
          const result = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!result.ok) throw Error(result.error);
          expect(result.droppedDimensions).toBeUndefined();
          verifySVG(result.svg, labels, segments);
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          const spec = item.figureSpec as unknown as Figure<string>;
          const wrongLabel = {
            ...item.figureSpec!,
            labels: { ...spec.labels, A: "Z" },
          };
          expect(family.verify({ ...item, figureSpec: wrongLabel }).valid).toBe(
            false,
          );
        }
      }
      expect(seen.size).toBe(wanted);
      expect(figures.size).toBe(diagramCount);
    }
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30604",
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
      "legacy:mid:3-2|원주각의 활용|146X",
      tangents.id,
      altitude.id,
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
        if (item.familyId === tangents.id) {
          tangentCheck(item);
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!, "ABCDOPUV", 8);
        }
        if (item.familyId === altitude.id) {
          altitudeCheck(item);
          verifySVG(item.figureSvg!, "ABCDEHO", 7);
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
