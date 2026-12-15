import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_RIGHT_CONGRUENCE_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2RightCongruenceStrategies";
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
      id: "right-congruence-teacher",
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
const section = "직각삼각형의 합동";
const format = "객관식";
const [parallel, isosceles] = M2_RIGHT_CONGRUENCE_STRATEGIES_MCQ;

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
      ? ["A", "B", "C", "D", "H", "K", "P"]
      : ["A", "B", "M", "P", "Q", "X"],
  );
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect(svg.match(/<line /g)).toHaveLength(6);
  expect(
    svg.match(/<path d="M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+"/g),
  ).toHaveLength(2);
}

describe("J20502 advanced right triangle congruence", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== parallel.id && family.id !== isosceles.id,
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
          (id) => id !== parallel.id && id !== isosceles.id,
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
        isosceles.id,
        "mcq:중2:right-triangle-congruence-branch-legs",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === isosceles.id || item.familyId === parallel.id) {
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

  it("independently checks geometric givens, answers, options and necessary conditions", async () => {
    type Vector = [number, number];
    const minus = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1]];
    const length = (a: Vector, b: Vector) => Math.hypot(...minus(a, b));
    const angle = (a: Vector, x: Vector, b: Vector) => {
      const [ux, uy] = minus(a, x);
      const [vx, vy] = minus(b, x);
      return (
        (Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy) * 180) /
        Math.PI
      );
    };
    const branches = new Set<string>();
    for (const family of [parallel, isosceles]) {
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
        const spec = item.figureSpec!;
        const { A, B, C, D, H, K, M, P, Q, X } = spec.points as Record<
          string,
          Vector
        >;
        const branch =
          family === parallel
            ? item.parameters.sameSide
            : item.parameters.outward;
        const branchKey = family.id + String(branch);
        if (!branches.has(branchKey)) {
          const equalSegment =
            family === parallel
              ? "\\overline{\\mathrm{DP}}"
              : "\\overline{\\mathrm{BQ}}";
          expect(
            family.verify({
              ...item,
              content: item.content.replace(
                "}=" + equalSegment,
                "}\\ne" + equalSegment,
              ),
            }).valid,
          ).toBe(false);
          const svg = await renderFigureSpec(spec, { strict: true });
          if (!svg.ok) throw new Error(svg.error);
          expect(svg.droppedDimensions).toBeUndefined();
          verifySVG(svg.svg, family === parallel);
          branches.add(branchKey);
        }
        if (family === parallel) {
          expect(angle(A, H, P)).toBeCloseTo(90);
          expect(angle(D, K, P)).toBeCloseTo(90);
          expect(angle(A, P, D)).toBeCloseTo(180);
          expect(angle(H, P, K)).toBeCloseTo(180);
          expect(length(A, P)).toBeCloseTo(length(D, P));
          expect(angle(B, P, H)).toBeCloseTo(angle(C, P, K));
          const scale = length(A, B) / Number(item.parameters.ab);
          expect(length(B, H) / scale).toBeCloseTo(Number(item.parameters.bh));
          expect(length(C, D) / scale).toBeCloseTo(answer);
          expect((C[0] - K[0]) * (D[0] - K[0]) > 0).toBe(branch);

          // Move the lower parallel line along all three rays to drop only AP = DP.
          const extend = (point: Vector): Vector => [
            2 * point[0] - P[0],
            2 * point[1] - P[1],
          ];
          const [farC, farD, farK] = [C, D, K].map(extend);
          expect(angle(A, P, farD)).toBeCloseTo(180);
          expect(angle(farD, farK, P)).toBeCloseTo(90);
          expect(angle(farC, P, farK)).toBeCloseTo(angle(B, P, H));
          expect(length(A, P)).not.toBeCloseTo(length(farD, P));
          expect(length(farC, farD) / scale).toBeCloseTo(2 * answer);

          // Move C toward K on its own side to drop only the acute-angle equality.
          const movedC: Vector = [(C[0] + K[0]) / 2, C[1]];
          expect(angle(movedC, P, K)).not.toBeCloseTo(angle(B, P, H));
          expect(length(movedC, D) / scale).not.toBeCloseTo(answer);
        } else {
          expect(angle(A, P, B)).toBeCloseTo(90);
          expect(angle(B, Q, A)).toBeCloseTo(90);
          expect(length(A, P)).toBeCloseTo(length(B, Q));
          expect(length(A, M)).toBeCloseTo(length(M, B));
          expect(angle(A, B, P)).toBeCloseTo(Number(item.parameters.beta));
          expect(angle(A, X, P)).toBeCloseTo(branch ? 180 : 0);
          expect(angle(B, X, Q)).toBeCloseTo(branch ? 180 : 0);
          expect(angle(Q, X, M)).toBeCloseTo(answer);

          // Keep the shared hypotenuse and both right angles, but vary the BQ ray.
          const base = length(A, B);
          const left = Math.tan((angle(P, A, B) * Math.PI) / 180);
          const rightAngle = ((angle(Q, B, A) - 5) * Math.PI) / 180;
          const right = Math.tan(rightAngle);
          const alteredQ: Vector = [
            base * Math.sin(rightAngle) ** 2,
            base * Math.sin(rightAngle) * Math.cos(rightAngle),
          ];
          const alteredX: Vector = [
            (base * right) / (left + right),
            (base * right * left) / (left + right),
          ];
          expect(angle(B, alteredQ, A)).toBeCloseTo(90);
          expect(angle(B, alteredX, alteredQ)).toBeCloseTo(branch ? 180 : 0);
          expect(length(B, alteredQ)).not.toBeCloseTo(length(A, P));
          expect(angle(alteredQ, alteredX, M)).not.toBeCloseTo(answer);

          const movedM: Vector = [(A[0] + M[0]) / 2, M[1]];
          expect(angle(Q, X, movedM)).not.toBeCloseTo(answer);
        }
      }
    }
    expect(branches.size).toBe(4);
  });
});
