import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M3_ADVANCED_TRIG_MEANING_MCQ } from "@/lib/examStudy/families/multipleChoice/m3AdvancedTrigMeaning";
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
      id: "advanced-trig-meaning-teacher",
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
const section = "삼각비의 뜻";
const difficulty = "심화상";
const format = "객관식";
const [fixedSine, bisectedAngle] = M3_ADVANCED_TRIG_MEANING_MCQ;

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

function recoverIntersections(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, pText, rText, abText, capText, radiusText] =
    /\\dfrac\{(\d+)\}\{(\d+)\}.*\\mathrm\{AB\}\}=(\d+).*\\mathrm\{AC\}\}\\le (\d+).*\\mathrm\{BC\}\}=(\d+)/.exec(
      question,
    )!;
  const [p, r, ab, cap, radius] = [
    pText,
    rText,
    abText,
    capText,
    radiusText,
  ].map(Number) as [number, number, number, number, number];
  // Intersect the circle with the x-axis; the sum and product of the
  // abscissas are fixed by the expanded distance equation.
  const sum = (2 * ab * Math.sqrt(r ** 2 - p ** 2)) / r;
  const product = ab ** 2 - radius ** 2;
  const gap = Math.sqrt(sum ** 2 - 4 * product);
  const positions = [...new Set([(sum - gap) / 2, (sum + gap) / 2])];
  expect(positions.every(Number.isInteger)).toBe(true);
  const onRay = positions.filter((x) => 0 < x);
  const candidates = onRay.filter((x) => x <= cap);
  const total = (values: number[]) => values.reduce((a, b) => a + b, 0);
  expect(answer).toBe(total(candidates));
  expect(candidates.length).toBeGreaterThan(0);
  if (onRay.length > candidates.length) {
    expect(total(onRay)).not.toBe(answer);
    expect(numbers).toContain(total(onRay));
  }
  // With the distance BC omitted, any point of the permitted segment
  // works. In a secant case its foot is one of the distractors.
  if (gap > 0) {
    expect(candidates).not.toContain(sum / 2);
    expect(numbers).toContain(sum / 2);
  }
  if (gap === 0) return "tangent";
  if (candidates.length === 2) return "both";
  if (onRay.length === 2) return "cap";
  return positions.includes(0) ? "at-origin" : "behind-origin";
}

type Point = [number, number];
type BisectorSpec = {
  points: Record<"A" | "B" | "C" | "D", Point>;
  segments: Record<string, string[]>;
  angles: Record<string, { vertex: string; points: string[]; right?: boolean }>;
  labels: Record<string, string>;
};

function recoverByReflection(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const [, pText, rText, adText] =
    /\\dfrac\{(\d+)\}\{(\d+)\}.*\\mathrm\{AD\}\}=(\d+)/.exec(question)!;
  const [p, r, ad] = [pText, rText, adText].map(Number) as [
    number,
    number,
    number,
  ];
  const cd = (ad * p) / r;
  const ac = Math.sqrt(ad ** 2 - cd ** 2);
  // Reflect point C across the line AD via its orthogonal projection.
  // The reflected point is on AB, so its slope recovers B on the line BC.
  const reflectedX = (2 * ac ** 3) / ad ** 2 - ac;
  const reflectedY = (2 * ac ** 2 * cd) / ad ** 2;
  const bc = (ac * reflectedY) / reflectedX;
  expect(bc).toBeGreaterThan(cd);
  expect(ac + bc + Math.hypot(ac, bc)).toBeCloseTo(answer, 8);

  const spec = item.figureSpec as unknown as BisectorSpec;
  const { A, B, C, D } = spec.points;
  expect(A[1]).toBe(C[1]);
  expect([B[0], D[0]]).toEqual([C[0], C[0]]);
  expect(C[1]).toBeLessThan(D[1]);
  expect(D[1]).toBeLessThan(B[1]);
  expect((B[1] - C[1]) / (C[0] - A[0])).toBeCloseTo(bc / ac, 10);
  expect((D[1] - C[1]) / Math.hypot(D[0] - A[0], D[1] - A[1])).toBeCloseTo(
    p / r,
    10,
  );
  expect(spec.angles).toEqual({
    corner: { vertex: "C", points: ["A", "B"], right: true },
    first: { vertex: "A", points: ["C", "D"] },
    second: { vertex: "A", points: ["D", "B"] },
  });
  expect(spec.segments).toEqual({
    AC: ["A", "C"],
    BC: ["B", "C"],
    AB: ["A", "B"],
    AD: ["A", "D"],
  });
  expect(spec.labels).toEqual({ A: "A", B: "B", C: "C", D: "D" });

  // Remove the bisector condition and place B at height 4AC/3.
  // This is beyond D and gives another valid perimeter by Pythagoras.
  const alternateBC = (4 * ac) / 3;
  expect(alternateBC).toBeGreaterThan(cd);
  expect(alternateBC).not.toBeCloseTo(bc, 8);
  const noBisector = ac + alternateBC + Math.hypot(ac, alternateBC);
  expect(noBisector).toBeCloseTo(4 * ac, 8);
  expect(numbers).toContain(4 * ac);
  // Removing AD permits the same three angles at twice the scale.
  expect(numbers).toContain(2 * answer);
  // Removing the sine permits another acute half-angle with the same AD.
  const alternate = p / r === 3 / 5 ? [5, 12, 13] : [3, 4, 5];
  const [rise, run, hypotenuse] = alternate as [number, number, number];
  const newCD = (ad * rise) / hypotenuse;
  const newAC = (ad * run) / hypotenuse;
  const newBC = (newAC * (2 * newAC * newCD)) / (newAC ** 2 - newCD ** 2);
  expect(newBC).toBeGreaterThan(newCD);
  expect(newAC + newBC + Math.hypot(newAC, newBC)).not.toBeCloseTo(answer, 8);
  return p / r;
}

function verifySVG(svg: string) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual(["A", "B", "C", "D"]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect([...svg.matchAll(/<line /g)]).toHaveLength(4);
  expect([...svg.matchAll(/ A [\d.]+ [\d.]+ 0 0 [01] /g)]).toHaveLength(2);
  expect(svg).toMatch(
    /<path d="M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+" fill="none"/,
  );
}

describe("J30501 advanced trigonometric ratios", () => {
  it("verifies all generated statements, distractors, and omitted conditions", async () => {
    for (const [family, solve, wanted, paragraphCount] of [
      [fixedSine, recoverIntersections, 122, 3],
      [bisectedAngle, recoverByReflection, 24, 4],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      const branches = new Set<number | string>();
      for (let seed = 0; seed < 65_536 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        const branch = solve(item);
        if (family === bisectedAngle && !branches.has(branch)) {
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
        expect(item.solution).not.toMatch(/(?<!\\)(?:\d)le \d/);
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
      expect(branches.size).toBe(family === fixedSine ? 5 : 4);
    }
  }, 30_000);

  it("rejects missing or altered labels, edges and angle marks", () => {
    const item = bisectedAngle.generate(18, 0);
    const spec = item.figureSpec as unknown as BisectorSpec;
    expect(bisectedAngle.verify({ ...item, figureSpec: null }).valid).toBe(
      false,
    );
    for (const patch of [
      { labels: { ...spec.labels, D: "E" } },
      {
        angles: { ...spec.angles, second: { vertex: "A", points: ["B", "C"] } },
      },
      {
        angles: { ...spec.angles, corner: { vertex: "C", points: ["A", "B"] } },
      },
      { segments: { ...spec.segments, AD: ["D", "C"] } },
    ]) {
      const draft = { ...item, figureSpec: { ...item.figureSpec, ...patch } };
      expect(bisectedAngle.verify(draft).valid).toBe(false);
    }
  });

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J30501",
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
      "mcq:중3:ladder-complementary-ratio-possibilities",
      fixedSine.id,
      bisectedAngle.id,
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
          maxPerFamily: 10,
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
        if (item.familyId === fixedSine.id) recoverIntersections(item);
        if (item.familyId === bisectedAngle.id) {
          recoverByReflection(item);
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
