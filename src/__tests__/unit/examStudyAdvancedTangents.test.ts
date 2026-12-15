import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_TANGENTS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedTangents";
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
      id: "advanced-tangents-teacher",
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
const section = "원의 접선";
const difficulty = "심화상";
const format = "객관식";
const [circleFit, railCircle] = M3_ADVANCED_TANGENTS_MCQ;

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
    Number(/^\$(-?\d+)(?:\\pi)?\$$/.exec(choice)![1]),
  );
  expect(numbers).toHaveLength(5);
  expect(new Set(numbers).size).toBe(5);
  return {
    question,
    numbers,
    answer: numbers[CHOICE_MARKS.findIndex((mark) => mark === item.answer)],
  };
}

function independentCircleFit(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, aText, cText, capText] =
    /첫째 원의 반지름은 \$(\d+)\$, 셋째 원의 반지름은 \$(\d+)\$.*\\overline\{\\mathrm\{AC\}\}\\le (\d+)/.exec(
      question,
    )!;
  const a = Number(aText);
  const c = Number(cText);
  const cap = Number(capText);
  const touches = question.includes("접하는 것은 허용한다");
  const stepSquared = 4 * (Math.sqrt(a) + Math.sqrt(c)) ** 2;
  const minimumFootSquared = 4 * a * c;
  const floor = Math.floor(minimumFootSquared / stepSquared);
  const lower =
    touches && stepSquared * floor === minimumFootSquared ? floor : floor + 1;
  const upper = Math.floor(cap ** 2 / stepSquared);
  expect(upper - lower + 1).toBe(answer);
  expect(upper).toBeGreaterThan(answer);
  expect(numbers).toContain(upper);
  expect(stepSquared).toBeLessThan(minimumFootSquared);
  expect(stepSquared).toBeLessThan(cap ** 2);

  // Build the three centers from the two tangencies. Test the independent
  // circle conditions at every integral radius up to, and beyond, the cap.
  const fits = (r: number) => {
    const firstToSecond = Math.sqrt((a + r) ** 2 - (a - r) ** 2);
    const secondToThird = Math.sqrt((r + c) ** 2 - (r - c) ** 2);
    const projectionSquared = stepSquared * r;
    expect((firstToSecond + secondToThird) ** 2).toBeCloseTo(
      projectionSquared,
      8,
    );
    return {
      cap: projectionSquared <= cap ** 2,
      separation: touches
        ? projectionSquared >= minimumFootSquared
        : projectionSquared > minimumFootSquared,
    };
  };
  for (let r = 1; r <= upper + 1; r++) {
    const condition = fits(r);
    expect(condition.cap && condition.separation).toBe(
      lower <= r && r <= upper,
    );
  }
  expect(fits(upper + 1)).toEqual({ cap: false, separation: true });
  expect(fits(lower - 1)).toEqual({ cap: true, separation: false });
  return [
    touches,
    stepSquared * floor === minimumFootSquared,
    cap ** 2 === stepSquared * upper,
  ].join(":");
}

type Point = [number, number];
type RailSpec = {
  points: Record<"O" | "A" | "B" | "P" | "Q" | "R" | "S", Point>;
  circles: { disk: { center: string; radius: number } };
  segments: Record<string, string[]>;
  angles: Record<string, { vertex: string; points: string[]; right?: boolean }>;
  labels: Record<string, string>;
};

function verifySupport(top: Point, bottom: Point, radius: number) {
  const dx = bottom[0] - top[0];
  const dy = bottom[1] - top[1];
  const footParameter = -(top[0] * dx + top[1] * dy) / (dx ** 2 + dy ** 2);
  expect(footParameter).toBeGreaterThan(0);
  expect(footParameter).toBeLessThan(1);
  const foot = [
    top[0] + footParameter * dx,
    top[1] + footParameter * dy,
  ] as const;
  expect(Math.hypot(...foot)).toBeCloseTo(radius, 8);
  expect(foot[0] * dx + foot[1] * dy).toBeCloseTo(0, 8);
}

function independentRailCircle(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, dText, eText, lengthText] =
    /\\overline\{\\mathrm\{PQ\}\}=(\d+).*\\overline\{\\mathrm\{RS\}\}=(\d+).*\\overline\{\\mathrm\{PR\}\}=(\d+)/.exec(
      question,
    )!;
  const [d, e, length] = [Number(dText), Number(eText), Number(lengthText)];
  const a = (d * (length - e)) / (d + e);
  const b = length - a;
  const radius = Math.sqrt(a * b);
  expect(e).toBeLessThan(length);
  expect(length).toBeLessThan(d);
  expect(answer).toBe(a * b);
  expect(a + b).toBe(length);
  verifySupport([a, radius], [b, -radius], radius);
  verifySupport([a + d, radius], [b - e, -radius], radius);

  // Keep every measured length and put the second pair of exterior
  // points on the opposite side of the diameter.
  const otherA = (d * (length - e)) / (d - e);
  const otherB = length - otherA;
  const otherRadius = Math.sqrt(otherA * otherB);
  expect(otherA).toBeGreaterThan(0);
  expect(otherA).toBeLessThan(d);
  expect(otherB).toBeGreaterThan(0);
  expect(otherB).toBeLessThan(e);
  verifySupport([otherA, otherRadius], [otherB, -otherRadius], otherRadius);
  verifySupport(
    [otherA - d, otherRadius],
    [otherB - e, -otherRadius],
    otherRadius,
  );
  expect(otherA * otherB).not.toBeCloseTo(answer, 8);
  expect(numbers).toContain(Math.round(otherA * otherB));

  // Omitting PR keeps the parallel-line and side measurements possible
  // at another radius.
  const newA = a + 1;
  const newB = b + e / d;
  const newRadius = Math.sqrt(newA * newB);
  verifySupport([newA, newRadius], [newB, -newRadius], newRadius);
  verifySupport([newA + d, newRadius], [newB - e, -newRadius], newRadius);
  expect(newA + newB).toBeGreaterThan(length);
  expect(newA * newB).toBeGreaterThan(answer);

  const spec = item.figureSpec as unknown as RailSpec;
  const { O, A, B, P, Q, R, S } = spec.points;
  const scaledRadius = spec.circles.disk.radius;
  const scale = scaledRadius / radius;
  expect(O).toEqual([0, 0]);
  expect(A).toEqual([0, scaledRadius]);
  expect(B).toEqual([0, -scaledRadius]);
  expect(Q[0] - P[0]).toBeCloseTo(scale * d, 8);
  expect(R[0] - S[0]).toBeCloseTo(scale * e, 8);
  expect(Math.hypot(P[0] - R[0], P[1] - R[1])).toBeCloseTo(scale * length, 8);
  verifySupport(P, R, scaledRadius);
  verifySupport(Q, S, scaledRadius);
  expect(spec.angles).toEqual({
    top: { vertex: "A", points: ["B", "Q"], right: true },
    bottom: { vertex: "B", points: ["A", "R"], right: true },
  });
  expect(spec.labels).toEqual({
    O: "O",
    A: "A",
    B: "B",
    P: "P",
    Q: "Q",
    R: "R",
    S: "S",
  });
  return [d / length, e / length].join(":");
}

function verifySVG(svg: string) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual([
    "A",
    "B",
    "O",
    "P",
    "Q",
    "R",
    "S",
  ]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(5);
  expect(svg).toMatch(/<circle\b/);
  expect([
    ...svg.matchAll(
      /<path d="M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+" fill="none"/g,
    ),
  ]).toHaveLength(2);
}

describe("J30602 advanced circle tangents", () => {
  it("verifies every generated stem, distractor and omitted condition", async () => {
    for (const [family, solve, wanted, paragraphCount, branchCount] of [
      [circleFit, independentCircleFit, 96, 3, 8],
      [railCircle, independentRailCircle, 48, 4, 12],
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
        if (family === railCircle && !branches.has(branch)) {
          const result = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!result.ok) throw Error(result.error);
          expect(result.droppedDimensions).toBeUndefined();
          verifySVG(result.svg);
        }
        branches.add(branch);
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
      expect(branches.size).toBe(branchCount);
    }
  }, 45_000);

  it("rejects missing or altered circle, tangent lines and point labels", () => {
    const item = railCircle.generate(18, 0);
    const spec = item.figureSpec as unknown as RailSpec;
    expect(railCircle.verify({ ...item, figureSpec: null }).valid).toBe(false);
    for (const patch of [
      { labels: { ...spec.labels, S: "R" } },
      {
        circles: {
          disk: { ...spec.circles.disk, radius: spec.circles.disk.radius + 1 },
        },
      },
      { segments: { ...spec.segments, PR: ["P", "S"] } },
    ]) {
      expect(
        railCircle.verify({
          ...item,
          figureSpec: { ...item.figureSpec, ...patch },
        }).valid,
      ).toBe(false);
    }
  });

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30602",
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
      "mcq:중3:incircle-integer-side-constraints",
      circleFit.id,
      railCircle.id,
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
        if (item.familyId === circleFit.id) independentCircleFit(item);
        if (item.familyId === railCircle.id) {
          independentRailCircle(item);
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!);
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
