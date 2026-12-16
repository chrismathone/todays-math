import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_CONSTRUCTION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1ConstructionStrategies";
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
      id: "construction-teacher",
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
const section = "작도";
const format = "객관식";
const [contacts, arcSteps] = M1_CONSTRUCTION_STRATEGIES_MCQ;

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

function verifySVG(svg: string) {
  const labels = svgLabels(svg);
  expect(labels.map(({ text }) => text).sort()).toEqual(["A", "B", "O"]);
  expect(labels.every(({ typeset }) => typeset)).toBe(true);
  expect(labels.map(({ text }) => toTex(text))).toEqual(
    labels.map(({ text }) => "\\mathrm{" + text + "}"),
  );
  expect(svg.match(/<line /g)).toHaveLength(2);
  expect(svg.match(/<circle /g)).toHaveLength(1);
}

describe("J10506 advanced compass and straightedge constructions", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== contacts.id && family.id !== arcSteps.id,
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
          (id) => id !== contacts.id && id !== arcSteps.id,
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
        contacts.id,
        arcSteps.id,
        "legacy:mid:1-2|작도와 합동|94X",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === arcSteps.id) {
          expect(item.figureSvg).toBeTruthy();
          verifySVG(item.figureSvg!);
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

  it("checks all options and tests which conditions determine the answer", () => {
    for (const family of [contacts, arcSteps]) {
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
            /(?:\\angle|\\overline\{|\\overrightarrow\{)(?!\\mathrm\{)/,
          );
          expect(() =>
            katex.renderToString(formula, { strict: "error" }),
          ).not.toThrow();
        }

        const param = (key: string) => Number(item.parameters[key]);
        if (family === contacts) {
          const outside = param("outerBase");
          const inside = param("innerBase");
          const base = param("base");
          const small = (outside - inside) / 2;
          const large = (outside + inside) / 2;
          const first = base - large - 2 * small + 1;
          const last = base + large - 2 * small - 1;
          const count = last - first + 1;
          expect(base).toBeGreaterThan(large + 2 * small);
          expect((count * (first + last)) / 2).toBe(answer);
          expect(large + 2 * small + (first - 1)).toBe(base);
          expect(2 * small + (last + 1)).toBe(base + large);
          expect(item.figureSpec).toBeNull();

          // Each remaining contact observation admits a different pair of openings.
          const sum = (r: number, R: number, copies = 2) => {
            const mid = base - copies * r;
            return (2 * R - 1) * mid;
          };
          const withOnlyInnerContact = [-1, 1].map((change) => {
            expect(large + change - (small + change)).toBe(inside);
            return sum(small + change, large + change);
          });
          expect(withOnlyInnerContact.some((value) => value !== answer)).toBe(
            true,
          );
          expect(large + 1 + (small - 1)).toBe(outside);
          expect(sum(small - 1, large + 1)).not.toBe(answer);
          expect(sum(small, large, 1)).not.toBe(answer);
        } else {
          const step = param("step");
          const moves = param("moves");
          const window = param("window");
          const offsets = Array.from(
            { length: moves + 1 },
            (_, i) => (moves - 2 * i) * step,
          );
          expect(moves * step).toBeLessThan(180);
          expect(
            offsets.filter((offset) => offset > 0 && offset < window),
          ).toHaveLength(answer);
          expect(
            offsets.filter((offset) => offset > 0 && offset <= window),
          ).toHaveLength(answer + 1);
          expect(window / step - 1).toBeGreaterThan(answer); // Up to that many steps allows either parity.
          expect(moves * step).toBeGreaterThan(window); // With no turn back, both outcomes are outside.
        }
      }
    }
  });

  it("strictly renders a start circle without any possible final point marked", async () => {
    for (const seed of [1, 18, 79, 302]) {
      const item = arcSteps.generate(seed, 0);
      const rendered = await renderFigureSpec(item.figureSpec, {
        strict: true,
      });
      if (!rendered.ok) throw new Error(rendered.error);
      expect(rendered.droppedDimensions).toBeUndefined();
      verifySVG(rendered.svg);

      const spec = item.figureSpec!;
      const { A, B, O } = spec.points as Record<string, [number, number]>;
      const [ax, ay] = [A[0] - O[0], A[1] - O[1]];
      const [bx, by] = [B[0] - O[0], B[1] - O[1]];
      expect(Math.hypot(ax, ay)).toBeCloseTo(Math.hypot(bx, by));
      expect(
        (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI,
      ).toBeCloseTo(Number(item.parameters.window));
      expect(arcSteps.verify({ ...item, figureSpec: null }).valid).toBe(false);
      expect(
        arcSteps.verify({
          ...item,
          figureSpec: {
            ...spec,
            points: { A, B, O, P: [A[0] - 1, A[1] + 1] },
            labels: { A: "A", B: "B", O: "O", P: "P" },
          },
        }).valid,
      ).toBe(false);
      expect(
        arcSteps.verify({
          ...item,
          figureSpec: { ...spec, points: { A, B: [A[0], A[1]], O } },
        }).valid,
      ).toBe(false);
    }
  });
});
