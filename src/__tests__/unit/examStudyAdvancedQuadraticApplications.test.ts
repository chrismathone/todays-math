import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_QUADRATIC_APPLICATIONS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedQuadraticApplications";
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
      id: "advanced-quadratic-applications-teacher",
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
const section = "이차방정식의 활용";
const difficulty = "심화상";
const format = "객관식";
const [areaCut, urns] = M3_ADVANCED_QUADRATIC_APPLICATIONS_MCQ;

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

type Point = [number, number];
type CutSpec = {
  points: Record<"A" | "B" | "C" | "D" | "E" | "F", Point>;
  segments: Record<string, string[]>;
  angles: Record<string, { vertex: string; points: string[]; right?: boolean }>;
  labels: Record<string, string>;
};

const area = (a: Point, b: Point, c: Point) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;

function independentCut(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, heightText, widthText, differenceText] =
    /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\overline\{\\mathrm\{AC\}\}=(\d+).*넓이보다 \$(\d+)\$만큼/.exec(
      question,
    )!;
  const height = Number(heightText);
  const width = Number(widthText);
  const difference = Number(differenceText);
  const topLarger = question.includes(
    "\\triangle\\mathrm{EFC}$의 넓이보다 크다",
  );

  // Independently intersect the cut with the sloping edge, compute each
  // region from its three vertices, and test the two quadratic roots.
  const slopeRatio = width / height;
  const discriminant = width ** 2 - 6 * slopeRatio * difference;
  const roots = [-1, 1].map(
    (sign) => (width + sign * Math.sqrt(discriminant)) / (3 * slopeRatio),
  );
  const geometry = (x: number) => {
    const A: Point = [0, 0];
    const B: Point = [0, height];
    const C: Point = [width, 0];
    const D: Point = [0, height - x];
    const E: Point = [width * (1 - D[1] / height), D[1]];
    const F: Point = [E[0], 0];
    return {
      top: area(B, D, E),
      bottom: area(E, F, C),
      rectangle: area(A, D, E) + area(A, E, F),
    };
  };
  const viable = roots.filter((x) => {
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(height);
    const { top, bottom, rectangle } = geometry(x);
    expect(top + bottom + rectangle).toBeCloseTo((width * height) / 2, 8);
    expect(rectangle - top).toBeCloseTo(difference, 8);
    return topLarger ? top > bottom : top < bottom;
  });
  expect(viable).toHaveLength(1);
  const x = viable[0]!;
  expect(answer).toBe(Math.floor(x));
  const other = roots.find((root) => root !== x)!;
  expect(Math.floor(other)).not.toBe(answer);
  expect(numbers).toContain(Math.floor(other));

  const spec = item.figureSpec as unknown as CutSpec;
  const { A, B, C, D, E, F } = spec.points;
  expect(A).toEqual([0, 0]);
  expect(B[0]).toBe(0);
  expect(C[1]).toBe(0);
  expect(C[0] / B[1]).toBeCloseTo(width / height, 9);
  expect(D[0]).toBe(0);
  expect(D[1]).toBe(E[1]);
  expect(F).toEqual([E[0], 0]);
  expect(E[0] / C[0] + E[1] / B[1]).toBeCloseTo(1, 9);
  const drawnFraction = (B[1] - D[1]) / B[1];
  expect(drawnFraction).toBeCloseTo(topLarger ? 3 / 4 : 1 / 3, 9);
  expect(Math.floor(drawnFraction * height)).not.toBe(answer);
  expect(question).toContain("그림은 점과 선분의 위치 관계를 보여 준다.");
  expect(spec.angles).toEqual({
    corner: { vertex: "A", points: ["B", "C"], right: true },
    foot: { vertex: "F", points: ["C", "E"], right: true },
  });
  expect(spec.segments).toEqual({
    AB: ["A", "B"],
    AC: ["A", "C"],
    BC: ["B", "C"],
    DE: ["D", "E"],
    EF: ["E", "F"],
  });
  expect(spec.labels).toEqual({
    A: "A",
    B: "B",
    C: "C",
    D: "D",
    E: "E",
    F: "F",
  });
  return topLarger;
}

function independentUrns(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, aText, bText, redText, pText, qText, mText, nText, direction] =
    /\\mathrm\{A\}\$에 \$(\d+)\$개, \$\\mathrm\{B\}\$에 \$(\d+)\$개.*합해서 \$(\d+)\$개.*확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$보다 (크다|작다)/.exec(
      question,
    )!;
  const [a, b, total, p, q, m, n] = [
    aText,
    bText,
    redText,
    pText,
    qText,
    mText,
    nText,
  ].map(Number) as [number, number, number, number, number, number, number];
  const candidates = [];
  for (let x = 0; x <= a; x++) {
    const y = total - x;
    if (y < 0 || y > b) continue;
    const distinctColors = x * (b - y) + (a - x) * y;
    if (distinctColors * q === a * b * p) candidates.push(x);
  }
  expect(candidates).toHaveLength(2);
  const chooseTwo = (x: number) => (x * (x - 1)) / 2;
  const matches = candidates.filter((x) =>
    direction === "크다"
      ? chooseTwo(x) * n > chooseTwo(a) * m
      : chooseTwo(x) * n < chooseTwo(a) * m,
  );
  expect(matches).toEqual([answer]);
  expect(numbers).toContain(candidates.find((x) => x !== answer));
  const onlySecond = Array.from({ length: a + 1 }, (_, x) => x)
    .filter((x) => 0 <= total - x && total - x <= b)
    .filter((x) =>
      direction === "크다"
        ? chooseTwo(x) * n > chooseTwo(a) * m
        : chooseTwo(x) * n < chooseTwo(a) * m,
    );
  expect(onlySecond.some((x) => x !== answer)).toBe(true);
  return direction === "크다";
}

function verifySVG(svg: string) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual([
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
  ]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(5);
  expect([
    ...svg.matchAll(
      /<path d="M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+" fill="none"/g,
    ),
  ]).toHaveLength(2);
}

describe("J30303 advanced quadratic applications", () => {
  it("verifies every stem, distractor and condition-removal witness, with exact figure labels", async () => {
    for (const [family, solve, wanted, paragraphCount] of [
      [areaCut, independentCut, 36, 4],
      [urns, independentUrns, 144, 3],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const branches = new Set<boolean>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        branches.add(solve(item));
        if (family === areaCut) {
          const result = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!result.ok) throw Error(result.error);
          expect(result.droppedDimensions).toBeUndefined();
          verifySVG(result.svg);
        }
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.solution.split("\n\n")).toHaveLength(paragraphCount);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(formula).not.toMatch(/(?:\\angle|\\overline\{)(?!\\mathrm\{)/);
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
      expect(branches).toEqual(new Set([false, true]));
    }
  }, 45_000);

  it("rejects missing or altered segments, angle markers and point labels", () => {
    const item = areaCut.generate(18, 0);
    const spec = item.figureSpec as unknown as CutSpec;
    expect(areaCut.verify({ ...item, figureSpec: null }).valid).toBe(false);
    for (const patch of [
      { labels: { ...spec.labels, F: "R" } },
      { angles: { ...spec.angles, foot: { vertex: "F", points: ["C", "E"] } } },
      { segments: { ...spec.segments, DE: ["D", "F"] } },
    ]) {
      expect(
        areaCut.verify({
          ...item,
          figureSpec: { ...item.figureSpec, ...patch },
        }).valid,
      ).toBe(false);
    }
  });

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30303",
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
      "legacy:mid:3-1|이차방정식의 활용|129X",
      areaCut.id,
      urns.id,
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
        if (item.familyId === areaCut.id) {
          independentCut(item);
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!);
        }
        if (item.familyId === urns.id) independentUrns(item);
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
