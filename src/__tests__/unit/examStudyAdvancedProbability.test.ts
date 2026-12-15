import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SolutionText } from "@/components/math/MathText";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { M2_ADVANCED_PROBABILITY_MCQ } from "@/lib/examStudy/families/multipleChoice/m2AdvancedProbability";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "advanced-probability-teacher",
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
const section = "확률의 계산";
const difficulty = "심화상";
const format = "객관식";
const [spinner, paths] = M2_ADVANCED_PROBABILITY_MCQ;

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

// Count the union by signed subsets of equal-edge events. A subset forces
// each connected block of positions to share a color, weighted by its size.
function matchedRings(weights: number[], edgeCount: number) {
  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
  ] as const;
  let union = 0;
  for (let mask = 1; mask < 2 ** edgeCount; mask++) {
    let sign = -1;
    const labels = [0, 1, 2, 3];
    for (let edge = 0; edge < edgeCount; edge++) {
      if (!(mask & (1 << edge))) continue;
      sign *= -1;
      const [i, j] = edges[edge]!;
      const before = labels[j];
      const after = labels[i];
      for (let pos = 0; pos < labels.length; pos++) {
        if (labels[pos] === before) labels[pos] = after!;
      }
    }
    let count = 1;
    for (const label of new Set(labels)) {
      const size = labels.filter((x) => x === label).length;
      count *= weights.reduce((total, w) => total + w ** size, 0);
    }
    union += sign * count;
  }
  return union;
}

function independentSpinner(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /빨간 칸은 \$(\d+)\$개, 파란 칸은 \$(\d+)\$개, 초록 칸은 \$(\d+)\$개.*\\dfrac\{k\}\{(\d+)\}/.exec(
      question,
    )!;
  const [red, blue, green, denominator] = match.slice(1).map(Number);
  expect(question).toContain("넷째와 첫째");
  expect(question).toContain("앞선 회전 결과는 다음 회전에 영향을 주지 않는다");
  expect((red + blue + green) ** 4).toBe(denominator);
  const hits = matchedRings([red, blue, green], 4);
  expect(numbers.filter((choice) => choice === hits)).toEqual([answer]);
  expect(hits).toBeGreaterThan(matchedRings([red, blue, green], 3));
  // Red-blue-green-red is one possible record accepted by the circular
  // rule only. With perfectly linked spins, all marginal wedges may still
  // be uniform, but every record would meet the color-match condition.
  expect(red * blue * green * red).toBeGreaterThan(0);
  expect(hits).toBeLessThan(denominator);
}

function countWords(right: number, up: number) {
  let result = 1;
  for (let i = 1; i <= up; i++) result = (result * (right + i)) / i;
  return result;
}

function independentGrid(item: ExamStudyDraft) {
  const { question, numbers, answer } = readItem(item);
  const match =
    /\\mathrm\{T\}\((\d+),(\d+)\).*\\mathrm\{A\}\((\d+),(\d+)\).*\\mathrm\{B\}\((\d+),(\d+)\).*\\mathrm\{C\}\((\d+),(\d+)\).*\\dfrac\{k\}\{(\d+)\}/.exec(
      question,
    )!;
  const [tx, ty, ax, ay, bx, by, cx, cy, denominator] = match
    .slice(1)
    .map(Number);
  expect(question).toContain("각 경로가 뽑힐 가능성은 같다");
  expect(question).toContain(
    "공사 표시가 있는 교차로를 지나는 경로도 포함된다",
  );

  // Each fixed-length bit word prescribes a full move order. Record actual
  // visits before discarding the words that overshoot either coordinate.
  let all = 0;
  let wins = 0;
  let allowedEither = 0;
  let allowedBoth = 0;
  let withoutAvoid = 0;
  const turns = tx + ty;
  for (let code = 0; code < 2 ** turns; code++) {
    let x = 0;
    let y = 0;
    let visits = 0;
    for (let position = 0; position < turns; position++) {
      if ((code >> position) & 1) y++;
      else x++;
      if (x > tx || y > ty) break;
      if (x === ax && y === ay) visits |= 1;
      if (x === bx && y === by) visits |= 2;
      if (x === cx && y === cy) visits |= 4;
    }
    if (x !== tx || y !== ty) continue;
    all++;
    if (visits === 1 || visits === 2) wins++;
    if (visits >= 1 && visits <= 3) allowedEither++;
    if (visits === 3) allowedBoth++;
    if (visits === 1 || visits === 2 || visits === 5 || visits === 6)
      withoutAvoid++;
  }
  expect(all).toBe(denominator);
  expect(numbers.filter((choice) => choice === wins)).toEqual([answer]);
  expect(allowedBoth).toBeGreaterThan(0);
  expect(allowedEither).toBe(wins + allowedBoth);
  expect(withoutAvoid).toBeGreaterThan(wins);

  const printedRows = /\\hline(.*?)\\end\{array\}/
    .exec(item.solution)![1]!
    .split("\\\\");
  expect(printedRows).toHaveLength(ty + 1);
  printedRows.forEach((printed, y) => {
    const [rowLabel, ...cells] = printed.split("&").map(Number);
    expect(rowLabel).toBe(y);
    expect(cells).toEqual(
      Array.from({ length: tx + 1 }, (_, x) => countWords(x, y)),
    );
  });
}

describe("J20904 advanced probability calculations", () => {
  it("checks every distinct statement, choice and rule-removal counterexample", () => {
    for (const [family, validate, wanted, paragraphs] of [
      [spinner, independentSpinner, 16, 4],
      [paths, independentGrid, 64, 5],
    ] as const) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      const seen = new Set<string>();
      for (let seed = 0; seed < 8_192 && seen.size < wanted; seed++) {
        const item = family.generate(seed, 0);
        const { question } = parseProblemContent(item.content);
        if (seen.has(question)) continue;
        seen.add(question);
        validate(item);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS) {
          if (mark !== item.answer)
            expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        expect(item.figureSpec).toBeNull();
        expect(item.solution.split("\n\n")).toHaveLength(paragraphs);
        expect(item.solution).not.toMatch(/(^|\n)\s*(?:\d+[.)]|[①-⑤])|\?/);
        for (const [, formula] of (item.content + item.solution).matchAll(
          /\$([^$]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(formula!, { strict: "error" }),
          ).not.toThrow();
        }
      }
      expect(seen.size).toBe(wanted);
    }
  }, 30_000);

  it("renders the solution grid through the same renderer as printed answers", () => {
    const item = paths.generate(18, 0);
    const html = renderToStaticMarkup(
      createElement(SolutionText, { text: item.solution, staticLayout: true }),
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector(".katex-error")).toBeNull();
    const table = doc.querySelector("mtable");
    expect(table).not.toBeNull();
    const width = Number(/\\mathrm\{T\}\((\d+),/.exec(item.content)![1]);
    const height = Number(/\\mathrm\{T\}\(\d+,(\d+)\)/.exec(item.content)![1]);
    const rows = [...table!.querySelectorAll("mtr")];
    expect(rows).toHaveLength(height + 2);
    rows.forEach((row) =>
      expect(row.querySelectorAll("mtd")).toHaveLength(width + 2),
    );
    expect(rows.at(-1)?.querySelector("mtd:last-child")?.textContent).toBe(
      String(countWords(width, height)),
    );
  });

  it("serves ten balanced directly selected problems per seed and checks the print pin", async () => {
    expect(
      buildUnitCodePrefixes(CURRICULUM_UNITS).find(
        ({ prefix }) => prefix === "J20904",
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
    const expected = ["legacy:mid:2-2|확률|101X", spinner.id, paths.id];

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
        if (item.familyId === spinner.id) independentSpinner(item);
        if (item.familyId === paths.id) independentGrid(item);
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
