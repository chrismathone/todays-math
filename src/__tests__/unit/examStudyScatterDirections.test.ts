import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M3_SCATTER_DIRECTIONS_MCQ } from "@/lib/examStudy/families/multipleChoice/m3ScatterDirections";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels } from "@/lib/figure/svgLabels";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "scatter-choice-teacher",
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
const section = "산점도와 상관관계";
const format = "객관식";
const [medians, cutoffs] = M3_SCATTER_DIRECTIONS_MCQ;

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

describe("J30702 upper advanced scatter directions", () => {
  it("balances ten direct practice items across three families and pins the printed figure", async () => {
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
        (family) =>
          family.unitSections.includes(section) &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    for (const seed of [1, 18, 79, 302]) {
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
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.status).toBe("complete");
      expect(sheet.questions).toHaveLength(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [
        medians.id,
        cutoffs.id,
        "mcq:중3:scatter-increasing-pairs",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions.filter(
        ({ familyId }) => familyId === cutoffs.id,
      )) {
        expect(item.figureSpec).toMatchObject({
          version: 2,
          kind: "scatterPlot",
          xLabel: "x",
          yLabel: "y",
        });
        expect(item.content).toContain(
          "가로축 $x$는 시간(분), 세로축 $y$는 점수(점)",
        );
        expect(checkStudyGrid(item.figureSpec!, item.figureSvg!)).toBe(true);
      }
      if (seed === 1) {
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
  }, 45000);

  it("rejects the wrong choices and validates the need for both direction criteria", () => {
    for (const family of M3_SCATTER_DIRECTIONS_MCQ) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const answer = Number(
          choices[
            CHOICE_MARKS.findIndex((mark) => mark === item.answer)
          ]?.slice(1, -1),
        );
        expect(new Set(choices).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS.filter((mark) => mark !== item.answer))
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        for (const [
          ,
          expression,
        ] of `${item.content}\n${item.solution}`.matchAll(/\$([^$\n]+)\$/g))
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        expect(item.solution.split("\n\n")).toHaveLength(2);
        const param = (key: string) => Number(item.parameters[key]);
        if (family === medians) {
          const middle = param("middle"),
            limit = param("limit");
          const left = [middle - param("a"), param("b") - middle];
          const right = [param("d") - middle, middle - param("c")];
          const length = (bounds: number[]) => bounds[1] - bounds[0] + 1;
          expect(left[1]).toBeLessThan(right[0]);
          expect(answer).toBe(limit - length(left) - length(right));
          expect(limit - length(left)).toBeGreaterThan(answer);
          expect(limit - length(right)).toBeGreaterThan(answer);
          expect(item.solution).toContain(
            `$${limit}-${length(left)}-${length(right)}=${answer}$`,
          );
        } else {
          const points = item.figureSpec?.points as [number, number][];
          const balance = (limit: number, h: number) =>
            points.reduce(
              (sum, [x, y]) => sum + (x <= limit ? -1 : 1) * (y < h ? -1 : 1),
              0,
            );
          const heights = Array.from({ length: 11 }, (_, i) => i + 1);
          const up = heights.filter((h) => balance(param("first"), h) > 0);
          const down = heights.filter((h) => balance(param("second"), h) < 0);
          expect(up.filter((h) => down.includes(h))).toHaveLength(answer);
          expect(up.length).toBeGreaterThan(answer);
          expect(down.length).toBeGreaterThan(answer);
          expect(item.solution).toContain(
            `$${points.map(([, y]) => y).join(", ")}$`,
          );
        }
      }
    }
  }, 30000);

  it("checks printed axis labels, scales, and points and rejects a changed or missing figure", async () => {
    const item = cutoffs.generate(18, 0);
    const spec = item.figureSpec!;
    const figure = await renderFigureSpec(spec, { strict: true });
    if (!figure.ok) throw Error(figure.error);
    expect(figure.droppedDimensions).toBeUndefined();
    expect(checkStudyGrid(spec, figure.svg)).toBe(true);
    const labels = svgLabels(figure.svg);
    expect(labels.find(({ text }) => text === "x")).toMatchObject({
      anchor: "start",
      typeset: true,
    });
    expect(labels.find(({ text }) => text === "y")).toMatchObject({
      anchor: "end",
      typeset: true,
    });
    const tick = (value: string, anchor: "middle" | "end") =>
      labels.find((l) => l.text === value && l.anchor === anchor)!;
    const x0 = tick("0", "middle").x,
      x9 = tick("9", "middle").x;
    const y0 = tick("0", "end").y,
      y12 = tick("12", "end").y;
    const dots = figure.svg.match(/<circle\b[^>]*>/g)!;
    const points = spec.points as [number, number][];
    expect(dots).toHaveLength(points.length);
    for (const [i, [x, y]] of points.entries()) {
      expect(Number(dots[i].match(/cx="([^"]+)"/)?.[1])).toBeCloseTo(
        x0 + (x * (x9 - x0)) / 9,
        1,
      );
      expect(Number(dots[i].match(/cy="([^"]+)"/)?.[1])).toBeCloseTo(
        y0 + (y * (y12 - y0)) / 12,
        1,
      );
    }
    expect(checkStudyGrid(spec, figure.svg.replace(dots[0], ""))).toBe(false);
    expect(
      checkStudyGrid(
        spec,
        figure.svg.replace('data-label="x"', 'data-label="y"'),
      ),
    ).toBe(false);
    const moved = {
      ...spec,
      points: points.map(([x, y], i) => [x, i === 0 ? 2 : y]),
    };
    expect(checkStudyGrid(moved, figure.svg)).toBe(false);
    expect(cutoffs.verify({ ...item, figureSpec: moved }).valid).toBe(false);
    expect(cutoffs.verify({ ...item, figureSpec: null }).valid).toBe(false);
    expect(
      cutoffs.verify({ ...item, figureSpec: { ...spec, xLabel: "y" } }).valid,
    ).toBe(false);
  });
});
