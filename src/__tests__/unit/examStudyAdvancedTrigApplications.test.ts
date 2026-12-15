import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_TRIG_APPLICATIONS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedTrigApplications";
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
      id: "advanced-trig-applications-teacher",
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
const section = "삼각비의 활용";
const difficulty = "심화상";
const format = "객관식";
const [rail, park] = M3_ADVANCED_TRIG_APPLICATIONS_MCQ;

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
    Number(/^\$(\d+)\$$/.exec(choice)![1]),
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

const diff = ([x, y]: Point, [a, b]: Point): Point => [x - a, y - b];
const distance = (p: Point, q: Point) => Math.hypot(...diff(p, q));
const dot = ([x, y]: Point, [a, b]: Point) => x * a + y * b;

function railCheck(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /\{AD\}\}=(\d+)\$.*\\tan\\angle\\mathrm\{DAE\}=\\dfrac\{(\d+)\}\{(\d+)\}.*\{AP\}\}=(\d+)\$, \$.*?\{AQ\}\}=(\d+)/.exec(
      question,
    )!;
  const [base, rise, run, near, far] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  expect(question).toContain("$\\mathrm{M}$과 $\\mathrm{E}$의 높이는 같다");
  expect(question).toContain("중점");
  const e = base * (rise / run);
  const heights = (x: number) =>
    [Math.sqrt(near ** 2 - x ** 2), Math.sqrt(far ** 2 - x ** 2)] as const;
  const mean = (x: number) => {
    const [p, q] = heights(x);
    return (p + q) / 2;
  };
  // Increasing the horizontal range decreases both reconstructed heights.
  // The single attainable level can be recovered without the square-difference formula.
  let low = base;
  let high = near;
  expect(mean(low)).toBeGreaterThan(e);
  expect(mean(high)).toBeLessThan(e);
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (mean(mid) > e) low = mid;
    else high = mid;
  }
  const x = (low + high) / 2;
  const [p, q] = heights(x);
  expect(x).toBeGreaterThan(base);
  expect(p).toBeGreaterThan(0);
  expect(mean(x)).toBeCloseTo(e, 9);
  expect(numbers.filter((n) => Math.abs(n - (q - p)) < 1e-8)).toEqual([answer]);

  // Removing the angle allows the levelled reference post to follow a
  // closer rail. Alternatively remove the levelling condition and keep E.
  const alternate = (base + x) / 2;
  const [u, v] = heights(alternate);
  expect(Math.hypot(alternate, u)).toBeCloseTo(near, 9);
  expect(Math.hypot(alternate, v)).toBeCloseTo(far, 9);
  expect(alternate).toBeGreaterThan(base);
  expect(mean(alternate)).not.toBeCloseTo(e, 5);
  expect(v - u).not.toBeCloseTo(answer!, 5);

  const points = (item.figureSpec as unknown as Figure).points;
  const { A, B, D, E, M, P, Q } = points as Record<
    "A" | "B" | "D" | "E" | "M" | "P" | "Q",
    Point
  >;
  expect(A[0]).toBeLessThan(D[0]);
  expect(D[0]).toBeLessThan(B[0]);
  expect(A[1]).toBe(D[1]);
  expect(D[1]).toBe(B[1]);
  expect(E[0]).toBe(D[0]);
  expect(M[1]).toBe(E[1]);
  expect([P[0], M[0], Q[0]]).toEqual([B[0], B[0], B[0]]);
  expect(Q[1]).toBeLessThan(M[1]);
  expect(M[1]).toBeLessThan(P[1]);
  expect(P[1]).toBeLessThan(B[1]);
  expect(distance(P, M)).toBe(distance(M, Q));
  expect(distance(P, Q) / distance(A, D)).toBeGreaterThan((q - p) / base);
  return null;
}

function parkCheck(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /\\sin\\angle\\mathrm\{BAC\}=\\dfrac\{(\d+)\}\{(\d+)\}.*길이 차는 \$(\d+)/.exec(
      question,
    )!;
  const [num, den, gap] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const configurations = [];
  for (let width = gap + 1; width <= 1_400; width++) {
    for (const foot of [(width - gap) / 2, (width + gap) / 2]) {
      // The corner is above the foot by sqrt(AD * DC), as its two
      // outgoing path vectors have zero dot product.
      const heightSquared = foot * (width - foot);
      if (heightSquared * den ** 2 === (heightSquared + foot ** 2) * num ** 2)
        configurations.push({ width, foot });
    }
  }
  expect(configurations).toHaveLength(1);
  const { width, foot } = configurations[0]!;
  const distanceSaved = (width: number, foot: number) => {
    const y = Math.sqrt(foot * (width - foot));
    return Math.hypot(foot, y) + Math.hypot(width - foot, y) - width;
  };
  const saving = distanceSaved(width, foot);
  expect(numbers.filter((n) => Math.abs(n - saving) < 1e-8)).toEqual([answer]);

  // Doubling the entire drawing preserves the sine and right angles; only
  // the short-to-long projection difference, when given, fixes its scale.
  expect(distanceSaved(2 * width, 2 * foot)).toBeCloseTo(2 * saving, 8);

  // Change the sine and preserve the printed imbalance and the direction
  // of that imbalance, using the other right-triangle proportion.
  const nearA = 2 * foot < width;
  const other = den === 5 ? [5, 12, 13] : [3, 4, 5];
  const endA = (nearA ? other[0]! : other[1]!) ** 2;
  const endC = (nearA ? other[1]! : other[0]!) ** 2;
  const scale = gap / Math.abs(endA - endC);
  const newFoot = endA * scale;
  const newWidth = other[2]! ** 2 * scale;
  expect(Math.abs(2 * newFoot - newWidth)).toBeCloseTo(gap, 8);
  expect(distanceSaved(newWidth, newFoot)).not.toBeCloseTo(saving, 6);

  const { A, B, C, D } = (item.figureSpec as unknown as Figure)
    .points as Record<"A" | "B" | "C" | "D", Point>;
  expect(A[1]).toBe(C[1]);
  expect(C[1]).toBe(D[1]);
  expect(A[0]).toBeLessThan(D[0]);
  expect(D[0]).toBeLessThan(C[0]);
  expect(B[0]).toBe(D[0]);
  expect(dot(diff(A, B), diff(C, B))).toBeCloseTo(0, 8);
  expect(distance(A, D) < distance(D, C)).toBe(nearA);
  expect(distance(B, D) / distance(A, B)).not.toBeCloseTo(num / den, 5);
  return nearA;
}

function verifySVG(svg: string, expected: string, segments: number) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual([...expected]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(segments);
  const corners = [
    ...svg.matchAll(
      /<path d="M [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+" fill="none"/g,
    ),
  ];
  expect(corners).toHaveLength(2);
}

describe("J30503 advanced trigonometry applications", () => {
  it("checks every prompt and distractor, ablation, diagram and strict typesetting", async () => {
    const side = new Set();
    for (const [family, solve, wanted, labels, segments, diagramCount] of [
      [rail, railCheck, 32, "ABDEMPQ", 7, 1],
      [park, parkCheck, 28, "ABCD", 4, 2],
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
        const checked = solve(item);
        if (checked !== null) side.add(checked);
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
          expect(formula).not.toMatch(/(?:\\angle|\\overline\{)(?!\\mathrm\{)/);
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
          const spec = item.figureSpec as unknown as Figure;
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
    expect(side).toEqual(new Set([true, false]));
  }, 30_000);

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30503",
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
    const expected = ["legacy:mid:3-2|삼각비의 활용|144X", rail.id, park.id];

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
        if (item.familyId === rail.id) {
          railCheck(item);
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!, "ABDEMPQ", 7);
        }
        if (item.familyId === park.id) {
          parkCheck(item);
          verifySVG(item.figureSvg!, "ABCD", 4);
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
