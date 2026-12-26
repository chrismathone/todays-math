import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { checkFullSelection } from "../helpers/fullStudySelection";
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
import { M3_INSCRIBED_ANGLE_MEDIUM_MCQ } from "@/lib/examStudy/families/multipleChoice/m3InscribedAngleMedium";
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
      id: "inscribed-angle-teacher",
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
const format = "객관식";
const [parallel, similar] = M3_INSCRIBED_ANGLE_MEDIUM_MCQ;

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
  circles: { disk: { radius: number } };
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

describe("J30604 middle-advanced inscribed angle applications", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== parallel.id && family.id !== similar.id,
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

  it("지금 목록에서 추가 묶음까지 모두 직접 골라 열 문항을 고르게 내고 인쇄한다", async () => {
    await checkFullSelection(course, section, practiceRequest);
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
          !isLaterStudyBook(f.id) &&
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
          (id) => id !== parallel.id && id !== similar.id,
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
        parallel.id,
        similar.id,
        "mcq:중3:external-secant-angle-from-two-inscribed-angles",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === parallel.id || item.familyId === similar.id) {
          expect(item.figureSpec).toMatchObject({ version: 2 });
          expect(item.figureSvg).toBeTruthy();
        }
      }
      if (seed === 18 && balanced) {
        const options = {
          ...DEFAULT_PRINT_OPTIONS,
          choiceLayout: "2x3" as const,
        };
        for (const family of [parallel, similar]) {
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

  it("independently measures the geometries and checks four wrong choices and ablations", async () => {
    for (const family of [parallel, similar]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const values = choices.map((choice) =>
          Number(/^\$(\d+)(?:\^\\circ)?\$$/.exec(choice)?.[1]),
        );
        const answer = values[index];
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
          /\\(?:angle|overline)\{?[A-Z]/,
        );
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          katex.renderToString(value, {
            strict: "error",
            displayMode: type === "display",
          });
        }

        const spec = item.figureSpec as unknown as Figure;
        const { O, A, B, C, D, P, Q } = spec.points;
        for (const p of [A, B, C, D]) {
          expect(distance(p, O)).toBeCloseTo(spec.circles.disk.radius, 8);
        }
        // C and D are on the same side of AB, so the drawn angles see the same arc.
        expect(
          det(sub(B, A), sub(C, A)) * det(sub(B, A), sub(D, A)),
        ).toBeGreaterThan(0);
        if (seed === 0) {
          const rendered = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          if (!rendered.ok) throw Error(rendered.error);
          expect(rendered.droppedDimensions).toBeUndefined();
          const labels = svgLabels(rendered.svg);
          expect(labels.map(({ text }) => text).sort()).toEqual([
            ...(family === parallel ? "ABCD" : "ABCDPQ"),
          ]);
          expect(
            labels.every(
              ({ text, typeset }) =>
                typeset && toTex(text) === "\\mathrm{" + text + "}",
            ),
          ).toBe(true);
          expect(rendered.svg.match(/<line /g)).toHaveLength(6);
          expect(rendered.svg).toMatch(/<circle [^>]*r="\d{2,}(?:\.\d+)?"/);
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          expect(
            family.verify({
              ...item,
              figureSpec: { ...item.figureSpec, labels: { A: "Z" } },
            }).valid,
          ).toBe(false);
        }

        const number = (key: string) => Number(item.parameters[key]);
        if (family === parallel) {
          expect(det(sub(B, A), sub(D, C))).toBeCloseTo(0, 7);
          expect(measure(B, A, C)).toBeCloseTo(measure(D, C, A), 7);
          expect(measure(A, D, B)).not.toBeCloseTo(answer, 5);

          const first = number("first");
          const second = number("second");
          // Begin at B and lay off the two arcs specified by BAC and CBD.
          // For a parallel CD, AB is the other chord with that direction
          // through B. Reflect B's angle about the radial axis of CD.
          const start = 20;
          const b = onCircle(start);
          const c = onCircle(start + 2 * first);
          const d = onCircle(start + 2 * first + 2 * second);
          const radialAxis = start + 2 * first + second;
          const aDegrees = 2 * radialAxis - start;
          const a = onCircle(aDegrees);
          expect(det(sub(b, a), sub(d, c))).toBeCloseTo(0, 8);
          expect(measure(b, a, c)).toBeCloseTo(first, 8);
          expect(measure(c, b, d)).toBeCloseTo(second, 8);
          expect(measure(a, d, b)).toBeCloseTo(answer, 8);

          const movedA = onCircle(aDegrees + 6);
          expect(det(sub(b, movedA), sub(d, c))).not.toBeCloseTo(0, 5);
          expect(measure(b, movedA, c)).toBeCloseTo(first, 8);
          expect(measure(c, b, d)).toBeCloseTo(second, 8);
          expect(measure(movedA, d, b)).not.toBeCloseTo(answer, 5);
          continue;
        }

        expect(distance(A, P) + distance(P, B)).toBeCloseTo(distance(A, B), 8);
        expect(distance(A, Q) + distance(Q, C)).toBeCloseTo(distance(A, C), 8);
        expect(distance(P, A)).toBeGreaterThan(0);
        expect(distance(P, B)).toBeGreaterThan(0);
        expect(distance(Q, A)).toBeGreaterThan(0);
        expect(distance(Q, C)).toBeGreaterThan(0);
        expect(measure(A, P, Q)).toBeCloseTo(measure(A, D, B), 8);

        const ap = number("ap");
        const ac = number("ac");
        const bc = number("bc");
        expect(distance(P, Q) / distance(B, C)).not.toBeCloseTo(answer / bc, 5);
        // Construct a triangle from the three side lengths, then intersect the
        // fixed direction at P with AC. No corresponding-side calculation.
        const ab = 1.1 * ac;
        const ax: Point = [0, 0];
        const cx: Point = [ac, 0];
        const bx = (ab ** 2 + ac ** 2 - bc ** 2) / (2 * ac);
        const by = Math.sqrt(ab ** 2 - bx ** 2);
        const b: Point = [bx, by];
        const oy = (ab ** 2 - ac * bx) / (2 * by);
        const circumradius = Math.hypot(ac / 2, oy);
        const d: Point = [ac / 2, oy - circumradius];
        const p: Point = [(ap / ab) * bx, (ap / ab) * by];
        const targetAngle = measure(ax, d, b);
        const towardA = Math.atan2(-p[1], -p[0]);
        const direction = towardA + (targetAngle * Math.PI) / 180;
        const step = -p[1] / Math.sin(direction);
        const q: Point = [p[0] + step * Math.cos(direction), 0];
        expect(distance(b, cx)).toBeCloseTo(bc, 7);
        expect(distance(p, ax)).toBeCloseTo(ap, 7);
        expect(q[0]).toBeGreaterThan(0);
        expect(q[0]).toBeLessThan(ac);
        expect(measure(ax, p, q)).toBeCloseTo(targetAngle, 7);
        expect(distance(p, q)).toBeCloseTo(answer, 7);

        const movedQ: Point = [0.01 * ac, 0];
        expect(measure(ax, p, movedQ)).not.toBeCloseTo(targetAngle, 5);
        expect(distance(p, movedQ)).not.toBeCloseTo(answer, 5);
      }
    }
  }, 30_000);
});
