import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_RELATIVE_FREQUENCY_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1RelativeFrequencyStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PaperProblemView } from "@/components/print/PaperProblemView";
import { findMathSpans } from "@/lib/math/segments";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "relative-frequency-teacher",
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
const section = "상대도수";
const format = "객관식";
const [merge, audit] = M1_RELATIVE_FREQUENCY_STRATEGIES_MCQ;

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

describe("J10806 advanced relative frequency", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== merge.id && family.id !== audit.id,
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
        familyIds: familyIds.filter((id) => id !== merge.id && id !== audit.id),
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
        merge.id,
        audit.id,
        "mcq:중1:pooled-relative-frequency-integer-totals",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === merge.id || item.familyId === audit.id) {
          expect(item.figureSpec).toBeNull();
          expect(item.content).toContain("\\begin{array}");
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

  it("renders the exact input bands in the shared print problem view", () => {
    for (const [family, bands] of [
      [merge, ["0≤t<10", "10≤t<20", "20≤t<30", "30≤t<40"]],
      [audit, ["0≤t<10", "10≤t<20", "20≤t<30", "30≤t<40"]],
    ] as const) {
      const item = family.generate(18, 0);
      const html = renderToStaticMarkup(
        createElement(PaperProblemView, {
          content: item.content,
          framed: false,
          staticLayout: true,
        }),
      );
      const root = document.createElement("div");
      root.innerHTML = html;
      expect(root.querySelector("[data-paper-view]")).not.toBeNull();
      expect(root.querySelector(".katex-error")).toBeNull();
      const rows = [...root.querySelectorAll(".katex-display mtable mtr")];
      expect(rows).toHaveLength(bands.length + 1);
      expect(
        rows.slice(1).map((row) => row.querySelector("mtd")?.textContent),
      ).toEqual(bands);
      const frequencies = ["first", "second", "third", "fourth"].map((key) =>
        String(item.parameters[key] ?? "x"),
      );
      expect(
        rows.slice(1).map((row) => row.querySelectorAll("mtd")[1]?.textContent),
      ).toEqual(frequencies);
      expect(parseProblemContent(item.content).choices).toHaveLength(5);
    }
  });

  it("recomputes the fraction comparisons and checks what each observation determines", () => {
    const equalityCases = new Set<boolean>();
    const correctedFractions = new Set<string>();
    for (const family of [merge, audit]) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const index = CHOICE_MARKS.findIndex((mark) => mark === item.answer);
        const answer = Number(/^\$(\d+)\$$/.exec(choices[index])?.[1]);
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        for (const mark of CHOICE_MARKS) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(
            mark === item.answer,
          );
        }
        expect(item.solution.split("\n\n")).toHaveLength(3);
        expect(item.solution).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑤])/m);
        for (const { value, type } of findMathSpans(
          item.content + "\n" + item.solution,
        )) {
          expect(() =>
            katex.renderToString(value, {
              strict: "error",
              displayMode: type === "display",
            }),
          ).not.toThrow();
        }
        const n = (key: string) => Number(item.parameters[key]);
        const first = n("first");
        const second = n("second");
        const third = n("third");
        if (family === merge) {
          const margin = n("marginDenominator");
          const bound =
            (first + second + margin * second) / (margin - 1) - third;
          const minimum = Math.ceil(bound);
          equalityCases.add(Number.isInteger(bound));
          const shares = (x: number) => {
            const whole = first + second + third + x;
            return {
              oldWinner: second > Math.max(first, third, x),
              second: second / whole,
              merged: (third + x) / whole,
            };
          };
          expect(second - minimum).toBe(answer);
          const start = shares(minimum);
          const justBelow = shares(minimum - 1);
          const justAbove = shares(second);
          expect(start.oldWinner).toBe(true);
          expect(start.merged - start.second + 1e-12).toBeGreaterThanOrEqual(
            1 / margin,
          );
          expect(justBelow.oldWinner).toBe(true);
          expect(justBelow.merged).toBeGreaterThan(justBelow.second);
          expect(justBelow.merged - justBelow.second).toBeLessThan(1 / margin);
          expect(justAbove.oldWinner).toBe(false);
          expect(justAbove.merged - justAbove.second).toBeGreaterThan(
            1 / margin,
          );
        } else {
          const fourth = n("fourth");
          const moved = n("moved");
          const p = n("p");
          const q = n("q");
          correctedFractions.add(p + "/" + q);
          const startTotal = first + second + third + fourth;
          const removedSecond =
            (q * (third + moved) - p * startTotal) / (2 * q - 3 * p);
          expect(Number.isInteger(removedSecond)).toBe(true);

          const readback = (
            secondRemoved: number,
            thirdRemoved: number,
            reclassified: number,
          ) => {
            const initial = [first, second, third, fourth].flatMap(
              (count, band) => Array<number>(count).fill(band),
            );
            const corrected = initial.filter(
              (band, i) =>
                !(band === 1 && i < first + secondRemoved) &&
                !(band === 2 && i < first + second + thirdRemoved),
            );
            const after = corrected.map((band, i) =>
              band === 3 && i >= corrected.length - reclassified ? 2 : band,
            );
            expect(after.length).toBe(corrected.length);
            return {
              count: initial.length - after.length,
              third: after.filter((band) => band === 2).length,
              whole: after.length,
            };
          };
          const verified = readback(removedSecond, 2 * removedSecond, moved);
          expect(verified.count).toBe(answer);
          expect(verified.third * q).toBe(verified.whole * p);

          // Erasing the deletion ratio permits extra deletions in the final share's proportion.
          const withoutRatio = readback(
            removedSecond + q - p,
            2 * removedSecond + p,
            moved,
          );
          expect(withoutRatio.third * q).toBe(withoutRatio.whole * p);
          expect(withoutRatio.count).toBe(answer + q);

          const withoutFinalShare = readback(
            removedSecond + 1,
            2 * removedSecond + 2,
            moved,
          );
          expect(withoutFinalShare.count).toBe(answer + 3);
          expect(withoutFinalShare.third * q).not.toBe(
            withoutFinalShare.whole * p,
          );

          const extraMoved = 2 * q - 3 * p;
          if (
            removedSecond + q <= second &&
            2 * (removedSecond + q) <= third &&
            moved + extraMoved <= fourth
          ) {
            const withoutMoveCount = readback(
              removedSecond + q,
              2 * (removedSecond + q),
              moved + extraMoved,
            );
            expect(withoutMoveCount.third * q).toBe(withoutMoveCount.whole * p);
            expect(withoutMoveCount.count).toBe(answer + 3 * q);
          }
        }
      }
    }
    expect(equalityCases.size).toBe(2);
    expect(correctedFractions.size).toBe(4);
  });
});
