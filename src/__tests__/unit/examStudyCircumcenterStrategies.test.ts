import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_CIRCUMCENTER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2CircumcenterStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { toTex } from "@/lib/figure/labelTex";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "circumcenter-teacher",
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
const section = "삼각형의 외심";
const format = "객관식";
const [parallel, chords] = M2_CIRCUMCENTER_STRATEGIES_MCQ;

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

function verifySVG(svg: string, isParallel: boolean) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual(
    isParallel
      ? ["A", "B", "C", "M", "O", "X"]
      : ["A", "B", "C", "M", "N", "O"],
  );
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect(svg.match(/<line /g)).toHaveLength(8);
  expect(
    svg.match(/<path d="M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+"/g),
  ).toHaveLength(isParallel ? 1 : 2);
}

describe("J20503 advanced triangle circumcenters", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== parallel.id && family.id !== chords.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화상",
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
    const difficulty = "심화상";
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
          (id) => id !== parallel.id && id !== chords.id,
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
        chords.id,
        "mcq:중2:two-circumcenter-sides-triangle-areas",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === chords.id || item.familyId === parallel.id) {
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!, item.familyId === parallel.id);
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

  it("checks independent geometry, necessary conditions, and diagrams without measured answers", async () => {
    type Vector = [number, number];
    const length = (a: Vector, b: Vector) =>
      Math.hypot(a[0] - b[0], a[1] - b[1]);
    const mid = (a: Vector, b: Vector): Vector => [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
    ];
    const angle = (a: Vector, o: Vector, b: Vector) => {
      const [ux, uy] = [a[0] - o[0], a[1] - o[1]];
      const [vx, vy] = [b[0] - o[0], b[1] - o[1]];
      return (
        (Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy) * 180) /
        Math.PI
      );
    };
    const parallelTarget = (alpha: number, central: number, same: boolean) => {
      const phi = ((180 + alpha - central) * Math.PI) / 180;
      const radians = (alpha * Math.PI) / 180;
      const a: Vector = [-Math.cos(radians), 0];
      const b: Vector = [Math.cos(radians), 0];
      const o: Vector = [0, Math.sin(radians)];
      const c: Vector = [Math.cos(phi), o[1] + Math.sin(phi)];
      const direction = same ? 1 : -1;
      const x: Vector = [direction * (c[0] - a[0]), o[1] + direction * c[1]];
      expect(length(a, o)).toBeCloseTo(length(c, o));
      expect(angle(a, b, o)).toBeCloseTo(alpha);
      expect(angle(a, o, c)).toBeCloseTo(central);
      return angle(mid(a, b), o, x);
    };
    const chordMeasurements = (r: number, ab: number, bc: number) => {
      const B: Vector = [r, 0];
      const O: Vector = [0, 0];
      const ax = r - ab ** 2 / (2 * r);
      const cx = r - bc ** 2 / (2 * r);
      const A: Vector = [ax, Math.sqrt(r ** 2 - ax ** 2)];
      const C: Vector = [cx, -Math.sqrt(r ** 2 - cx ** 2)];
      expect(ax).toBeGreaterThan(0);
      expect(cx).toBeGreaterThan(0);
      const periAOB = length(A, O) + length(O, B) + length(A, B);
      const periAOC = length(A, O) + length(O, C) + length(A, C);
      const periABC = length(A, B) + length(B, C) + length(A, C);
      return {
        givenPerimeter: periAOB,
        difference: periABC - periAOC,
        sameDistances:
          Math.abs(length(O, mid(A, B)) - length(O, mid(B, C))) < 1e-8,
      };
    };
    const diagrams = new Map<string, unknown>();
    for (const family of [parallel, chords]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const answer = Number(/^\$(\d+)/.exec(choices[index])?.[1]);
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const [, formula] of (
          item.content +
          "\n" +
          item.solution
        ).matchAll(/\$([^$\n]+)\$/g)) {
          expect(formula).not.toMatch(
            /(?:\\angle|\\triangle|\\overline\{|\\overrightarrow\{)(?!\\mathrm\{)/,
          );
          expect(() =>
            katex.renderToString(formula, { strict: "error" }),
          ).not.toThrow();
        }

        const n = (key: string) => Number(item.parameters[key]);
        const spec = item.figureSpec!;
        const { A, B, C, M, N, O, X } = spec.points as Record<string, Vector>;
        const same = item.parameters.sameDirection === true;
        const key = family.id + String(same);
        if (!diagrams.has(key)) {
          const svg = await renderFigureSpec(spec, { strict: true });
          if (!svg.ok) throw new Error(svg.error);
          expect(svg.droppedDimensions).toBeUndefined();
          verifySVG(svg.svg, family === parallel);
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
          diagrams.set(key, spec);
        }
        expect(spec).toEqual(diagrams.get(key));
        expect(M).toEqual(mid(A, B));
        expect(angle(A, M, O)).toBeCloseTo(90);
        expect(length(A, O)).toBeCloseTo(length(B, O));
        expect(length(A, O)).toBeCloseTo(length(C, O));

        if (family === parallel) {
          const alpha = n("alpha");
          const central = n("central");
          expect(parallelTarget(alpha, central, same)).toBeCloseTo(answer);
          expect(parallelTarget(alpha + 1, central, same)).not.toBeCloseTo(
            answer,
          );
          expect(parallelTarget(alpha, central - 2, same)).not.toBeCloseTo(
            answer,
          );
          expect(parallelTarget(alpha, central, !same)).toBeCloseTo(
            180 - answer,
          );

          const innerAngle = angle(A, O, B) + angle(B, O, C) + angle(C, O, A);
          expect(innerAngle).toBeCloseTo(360);
          const [ux, uy] = [C[0] - A[0], C[1] - A[1]];
          const [vx, vy] = [X[0] - O[0], X[1] - O[1]];
          expect(ux * vy - uy * vx).toBeCloseTo(0);
          expect(ux * vx + uy * vy > 0).toBe(same);
          expect(Math.abs(angle(M, O, X) - answer)).toBeGreaterThan(5);
        } else {
          const perimeter = n("perimeter");
          const difference = n("difference");
          const radius = (2 * perimeter - difference) / 6;
          const chord = perimeter - 2 * radius;
          const result = chordMeasurements(radius, chord, chord);
          expect(radius).toBe(answer);
          expect(result.givenPerimeter).toBeCloseTo(perimeter);
          expect(result.difference).toBeCloseTo(difference);
          expect(result.sameDistances).toBe(true);

          const withoutEqualDistances = chordMeasurements(
            radius + 1,
            chord - 2,
            chord + 4,
          );
          expect(withoutEqualDistances.givenPerimeter).toBeCloseTo(perimeter);
          expect(withoutEqualDistances.difference).toBeCloseTo(difference);
          expect(withoutEqualDistances.sameDistances).toBe(false);

          const withoutPerimeter = chordMeasurements(
            radius + 1,
            chord + 1,
            chord + 1,
          );
          expect(withoutPerimeter.givenPerimeter).not.toBeCloseTo(perimeter);
          expect(withoutPerimeter.difference).toBeCloseTo(difference);
          expect(withoutPerimeter.sameDistances).toBe(true);

          const withoutDifference = chordMeasurements(
            radius + 1,
            chord - 2,
            chord - 2,
          );
          expect(withoutDifference.givenPerimeter).toBeCloseTo(perimeter);
          expect(withoutDifference.difference).not.toBeCloseTo(difference);
          expect(withoutDifference.sameDistances).toBe(true);

          expect(N).toEqual(mid(B, C));
          expect(angle(B, N, O)).toBeCloseTo(90);
          expect(length(O, M)).toBeCloseTo(length(O, N));
          expect(length(A, B) / length(A, O)).toBeLessThan(1);
          expect(chord / radius).toBeGreaterThan(1);
        }
      }
    }
    expect(diagrams.size).toBe(3);
  });
});
