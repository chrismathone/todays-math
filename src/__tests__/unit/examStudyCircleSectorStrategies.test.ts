import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyProblem } from "@/components/exam-practice/examStudyClient";
import { AnswerSolution } from "@/components/unified/print/AnswerPage";
import { ProblemBody } from "@/components/unified/print/templates/ProblemBody";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";
import { M1_CIRCLE_SECTOR_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1CircleSectorStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "circle-sector-teacher",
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

const course = "중1";
const section = "원과 부채꼴";
const format = "객관식";
const [bisectors, equalAreas] = M1_CIRCLE_SECTOR_STRATEGIES_MCQ;

function practiceRequest(body: unknown, print = false) {
  return new Request(
    `http://localhost/api/exam/practice${print ? "/resolve" : ""}`,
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

type Point = [number, number];
type Figure = {
  points: Record<string, Point>;
  segments: Record<string, readonly string[]>;
  circles: Record<string, { radius: number }>;
};

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const det = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const distance = (p: Point, q: Point) => Math.hypot(...sub(p, q));
const onCircle = (angle: number): Point => [
  Math.cos((angle * Math.PI) / 180),
  Math.sin((angle * Math.PI) / 180),
];
function measure(p: Point, v: Point, q: Point) {
  const a = sub(p, v);
  const b = sub(q, v);
  return (Math.atan2(Math.abs(det(a, b)), dot(a, b)) * 180) / Math.PI;
}

describe("J10604 middle-advanced circle and sectors", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== bisectors.id && family.id !== equalAreas.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화중",
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    };
    const current = await generateExamStudy(request, { families });
    const previous = await generateExamStudy(request, {
      families: oldFamilies,
    });
    expect(current.questions).toHaveLength(4);
    expect(current).toEqual(previous);
  });

  it("balances ten directly selected items and pins the print recipe", async () => {
    const difficulty = "심화중";
    const catalog = await GET(
      new Request(
        `http://localhost/api/exam/practice?course=${encodeURIComponent(course)}`,
      ),
    );
    expect(catalog.status).toBe(200);
    const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
      await catalog.json();
    const familyIds = data.families
      .filter(
        (f) =>
          f.unitSections.includes(section) &&
          f.formats.includes(format) &&
          (!f.difficulties.length || f.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const oldResponse = await POST(
      practiceRequest({
        course,
        difficulty,
        format,
        familyIds: familyIds.filter(
          (id) => id !== bisectors.id && id !== equalAreas.id,
        ),
        seed: 18,
        count: 10,
        maxPerFamily: 4,
      }),
    );
    expect(oldResponse.status).toBe(200);
    const { data: oldSheet }: { data: ExamStudyGeneration } =
      await oldResponse.json();
    expect(oldSheet.deliveredCount).toBe(4);
    const oldPrint = await resolve(
      practiceRequest(
        { recipe: oldSheet.recipe, expectedDigest: oldSheet.digest },
        true,
      ),
    );
    expect(oldPrint.status).toBe(200);
    expect(await oldPrint.json()).toEqual({
      data: { digest: oldSheet.digest, deliveredCount: 4 },
    });
    for (const [seed, balanced] of [
      [1, true],
      [18, true],
      [18, false],
      [79, true],
      [302, true],
    ] as const) {
      const response = await POST(
        practiceRequest({
          course,
          difficulty,
          format,
          familyIds,
          seed,
          count: 10,
          maxPerFamily: 4,
          ...(balanced ? { preferDistinctFamilies: true } : {}),
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [
        bisectors.id,
        equalAreas.id,
        "mcq:중1:two-sectors-cover-a-circle",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === bisectors.id || item.familyId === equalAreas.id) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [bisectors, equalAreas]) {
          const item = sheet.questions.find(
            ({ familyId }) => familyId === family.id,
          )!;
          const problem = { ...studyProblem(item), topic: section };
          const question = renderToStaticMarkup(
            createElement(ProblemBody, {
              problem,
              options,
            }),
          );
          const solution = renderToStaticMarkup(
            createElement(AnswerSolution, {
              problem,
              number: 1,
              options,
            }),
          );
          expect(question).toContain('data-choice-layout="2x3"');
          expect(question).toContain("<svg");
          for (const mark of CHOICE_MARKS) expect(question).toContain(mark);
          expect(question).toContain('class="katex"');
          expect(solution).toContain('data-answer-solution="1"');
          expect(solution).toContain(item.answer);
          expect(solution.match(/<br\s*\/?\s*>/g)?.length).toBeGreaterThan(2);
          expect(solution).toContain('class="katex"');
        }
      }
      if (seed === 1 || seed === 18 || seed === 79) {
        const printed = await resolve(
          practiceRequest(
            { recipe: sheet.recipe, expectedDigest: sheet.digest },
            true,
          ),
        );
        expect(printed.status).toBe(200);
        expect(await printed.json()).toEqual({
          data: { digest: sheet.digest, deliveredCount: 10 },
        });
      }
    }
  }, 30_000);

  it("independently checks both sector models and every distractor", () => {
    for (const family of [bisectors, equalAreas]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(
            /^\$(\d+)(?:\^\\circ|\\pi\\,\\mathrm\{cm\})\$$/.exec(choice)?.[1],
          ),
        );
        expect(
          values.every((value) => Number.isInteger(value) && value > 0),
        ).toBe(true);
        expect(new Set(values).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        expect(item.content + item.solution).not.toMatch(
          /\\(?:angle|overline|overrightarrow)\{?[A-Z]/,
        );
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          katex.renderToString(value, {
            strict: "error",
            displayMode: type === "display",
          });
        }

        const number = (key: string) => Number(item.parameters[key]);
        const total = number("total");
        if (family === bisectors) {
          const p = number("p");
          const q = number("q");
          const o: Point = [0, 0];
          const a = onCircle(0);
          const d = onCircle(total);
          const model = (middle: number) => {
            const remaining = total - middle;
            const b = onCircle(remaining * 0.4);
            const c = onCircle(remaining * 0.4 + middle);
            const midpoint = (u: Point, v: Point): Point => [
              (u[0] + v[0]) / 2,
              (u[1] + v[1]) / 2,
            ];
            const e = midpoint(a, c);
            const f = midpoint(b, d);
            return {
              ratio: measure(e, o, f) / measure(b, o, c),
              // B, E, F and C are in order on the short arc.
              inOrder: [det(b, e), det(e, f), det(f, c)].every(
                (value) => value > 0,
              ),
            };
          };
          const valid = (middle: number) => {
            if (middle >= total) return false;
            const result = model(middle);
            return result.inOrder && Math.abs(result.ratio - p / q) < 1e-8;
          };
          expect(values.map(valid)).toEqual(values.map((_, i) => i === index));
          // With the ratio removed, changing BC keeps the order, both
          // bisectors and the outer angle, but changes the requested angle.
          const changed = model(values[index] + 1);
          expect(changed.inOrder).toBe(true);
          expect(changed.ratio).not.toBeCloseTo(p / q, 6);
          continue;
        }

        const first = number("first");
        const second = number("second");
        const area = (length: number, circumference: number) =>
          (length / circumference) * (circumference / 2) ** 2;
        const small = (arc: number, circumference: number) =>
          arc > 0 && arc * 2 < circumference;
        const equal = (a: number, b: number) =>
          Math.abs(area(a, first) - area(b, second)) < 1e-8;
        const valid = (a: number) =>
          small(a, first) && small(total - a, second) && equal(a, total - a);
        expect(values.map(valid)).toEqual(values.map((_, i) => i === index));
        const a = values[index];
        const b = total - a;
        // Without equal areas the same total can be split differently.
        expect(small(a - 1, first) && small(b + 1, second)).toBe(true);
        expect(equal(a - 1, b + 1)).toBe(false);
        // Halving both arcs preserves equality, but the omitted total changes.
        expect(small(a / 2, first) && small(b / 2, second)).toBe(true);
        expect(equal(a / 2, b / 2)).toBe(true);
        expect((a + b) / 2).not.toBe(total);
      }
    }
  });

  it("renders the exact bisectors and equal-area sketches with upright labels", async () => {
    const renderedRatios = new Set<string>();
    for (const family of [bisectors, equalAreas]) {
      for (let seed = 0; seed < (family === bisectors ? 1 : 80); seed++) {
        const item = family.generate(seed, 0);
        const spec = item.figureSpec as unknown as Figure;
        const { O, P, A, B, C, D, E, F } = spec.points;
        if (family === bisectors) {
          for (const p of [A, B, E, F, C, D]) {
            expect(distance(p, O)).toBeCloseTo(spec.circles.disk.radius, 8);
          }
          const positions = [A, B, E, F, C, D];
          expect(
            positions
              .slice(1)
              .every((p, i) => det(sub(positions[i], O), sub(p, O)) < 0),
          ).toBe(true);
          expect(measure(A, O, E)).toBeCloseTo(measure(E, O, C), 8);
          expect(measure(B, O, F)).toBeCloseTo(measure(F, O, D), 8);
          expect(measure(E, O, F) / measure(B, O, C)).toBeCloseTo(0.5, 8);
        } else {
          const { first, second } = spec.circles;
          const ratio = first.radius / second.radius;
          if (renderedRatios.has(String(ratio))) continue;
          renderedRatios.add(String(ratio));
          expect(ratio).toBeCloseTo(
            Number(item.parameters.first) / Number(item.parameters.second),
            8,
          );
          expect(distance(A, O)).toBeCloseTo(first.radius, 8);
          expect(distance(B, O)).toBeCloseTo(first.radius, 8);
          expect(distance(C, P)).toBeCloseTo(second.radius, 8);
          expect(distance(D, P)).toBeCloseTo(second.radius, 8);
          const firstAngle = measure(A, O, B);
          const secondAngle = measure(C, P, D);
          expect(firstAngle).toBeLessThan(180);
          expect(secondAngle).toBeLessThan(180);
          expect(firstAngle * first.radius ** 2).toBeCloseTo(
            secondAngle * second.radius ** 2,
            7,
          );
          expect(det(sub(A, O), sub(B, O))).toBeLessThan(0);
          expect(det(sub(C, P), sub(D, P))).toBeLessThan(0);
          expect(Object.values(spec.segments)).toEqual([
            ["O", "A"],
            ["O", "B"],
            ["P", "C"],
            ["P", "D"],
          ]);
        }

        const rendered = await renderFigureSpec(item.figureSpec, {
          strict: true,
        });
        if (!rendered.ok) throw Error(rendered.error);
        expect(rendered.droppedDimensions).toBeUndefined();
        const labels = svgLabels(rendered.svg);
        expect(labels.map(({ text }) => text).sort()).toEqual([
          ...(family === bisectors ? "ABCDEFO" : "ABCDOP"),
        ]);
        expect(
          labels.every(
            ({ text, typeset }) =>
              typeset && toTex(text) === "\\mathrm{" + text + "}",
          ),
        ).toBe(true);
        expect(rendered.svg.match(/<line /g)).toHaveLength(
          family === bisectors ? 6 : 4,
        );
        expect(rendered.svg).toMatch(/<path [^>]*\bd="M\s[^"]*\bA\s/);
        expect(family.verify({ ...item, figureSpec: null }).valid).toBe(false);
        expect(
          family.verify({
            ...item,
            figureSpec: { ...item.figureSpec, labels: { A: "Z" } },
          }).valid,
        ).toBe(false);
      }
    }
    expect(renderedRatios.size).toBe(6);
  }, 20_000);
});
