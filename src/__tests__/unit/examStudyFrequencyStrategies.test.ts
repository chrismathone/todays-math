import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_FREQUENCY_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1FrequencyStrategies";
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
      id: "frequency-teacher",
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
const section = "도수분포표";
const format = "객관식";
const [corrections, overlap] = M1_FREQUENCY_STRATEGIES_MCQ;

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

describe("J10803 advanced frequency tables", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== corrections.id && family.id !== overlap.id,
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
          (id) => id !== corrections.id && id !== overlap.id,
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
        corrections.id,
        overlap.id,
        "legacy:mid:1-2|도수분포표와 상대도수|76X",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === corrections.id || item.familyId === overlap.id) {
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
      [corrections, ["0≤x<10", "10≤x<20", "20≤x<30", "30≤x<40"]],
      [overlap, ["0≤x<10", "10≤x<30", "30≤x<40"]],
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
      expect(parseProblemContent(item.content).choices).toHaveLength(5);
    }
  });

  it("recomputes the options and checks what each observation determines", () => {
    const migrationSigns = new Set<number>();
    for (const family of [corrections, overlap]) {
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
        if (family === corrections) {
          const before = [n("a"), n("b"), n("c"), n("d")];
          const low = n("lowAfter");
          const high = n("highAfter");
          const wide = n("wideAfter");
          const down = n("decreased");
          const firstOut = before[0] - low;
          const lastOut = before[3] - high;
          const crossingDown = down - lastOut;
          const crossingUp = wide - before[2] - before[3] + crossingDown;
          const changes = [firstOut, crossingUp, crossingDown, lastOut];
          migrationSigns.add(Math.sign(crossingUp - crossingDown));

          // Construct raw records and apply exactly one correction keyed by the original score.
          const readback = (moves: number[]) => {
            const boundaryScores = [9, 19, 20, 30];
            const otherScores = [0, 10, 21, 31];
            const update = new Map([
              [9, 10],
              [19, 20],
              [20, 19],
              [30, 29],
            ]);
            const scores = before.flatMap((count, index) => [
              ...Array<number>(moves[index]).fill(boundaryScores[index]),
              ...Array<number>(count - moves[index]).fill(otherScores[index]),
            ]);
            const after = scores.map((score) => update.get(score) ?? score);
            return {
              low: after.filter((score) => score < 10).length,
              high: after.filter((score) => score >= 30).length,
              wide: after.filter((score) => score >= 20).length,
              down: after.filter((score, index) => score < scores[index])
                .length,
              changed: after.filter((score, index) => score !== scores[index])
                .length,
            };
          };
          expect(readback(changes)).toEqual({
            low,
            high,
            wide,
            down,
            changed: answer,
          });
          expect(
            readback([firstOut + 1, crossingUp, crossingDown, lastOut]),
          ).toEqual({
            low: low - 1,
            high,
            wide,
            down,
            changed: answer + 1,
          });
          expect(
            readback([firstOut, crossingUp - 1, crossingDown - 1, lastOut + 1]),
          ).toEqual({
            low,
            high: high - 1,
            wide,
            down,
            changed: answer - 1,
          });
          expect(
            readback([firstOut, crossingUp + 1, crossingDown, lastOut]),
          ).toEqual({
            low,
            high,
            wide: wide + 1,
            down,
            changed: answer + 1,
          });
          expect(
            readback([firstOut, crossingUp + 1, crossingDown + 1, lastOut]),
          ).toEqual({
            low,
            high,
            wide,
            down: down + 1,
            changed: answer + 2,
          });
        } else {
          const first = n("first");
          const middle = n("middle");
          const last = n("last");
          const totalA = n("totalA");
          const gap = n("middleGap");
          const centerA = (middle + gap) / 2;
          const a1 = (totalA - centerA + (first - last) / 2) / 2;
          const a4 = totalA - centerA - a1;
          const remaining = (firstA: number, midA: number, lastA: number) => {
            const leftGap = 2 * (firstA + midA) - first - middle;
            const rightGap = 2 * (midA + lastA) - middle - last;
            return {
              leftGap,
              rightGap,
              centerGap: 2 * midA - middle,
              total: firstA + midA + lastA,
              answer: first - firstA,
            };
          };
          const expected = remaining(a1, centerA, a4);
          expect(expected).toEqual({
            leftGap: expected.rightGap,
            rightGap: expected.rightGap,
            centerGap: gap,
            total: totalA,
            answer,
          });
          expect(expected.leftGap).toBeGreaterThan(0);

          const withoutSameGap = remaining(a1 + 1, centerA, a4 - 1);
          expect(withoutSameGap.total).toBe(totalA);
          expect(withoutSameGap.centerGap).toBe(gap);
          expect(withoutSameGap.leftGap).not.toBe(withoutSameGap.rightGap);
          expect(withoutSameGap.answer).toBe(answer - 1);

          const withoutTotal = remaining(a1 + 1, centerA, a4 + 1);
          expect(withoutTotal.total).toBe(totalA + 2);
          expect(withoutTotal.centerGap).toBe(gap);
          expect(withoutTotal.leftGap).toBe(withoutTotal.rightGap);
          expect(withoutTotal.answer).toBe(answer - 1);

          const withoutCenterGap = remaining(a1 + 1, centerA - 2, a4 + 1);
          expect(withoutCenterGap.total).toBe(totalA);
          expect(withoutCenterGap.centerGap).toBe(gap - 4);
          expect(withoutCenterGap.leftGap).toBe(withoutCenterGap.rightGap);
          expect(withoutCenterGap.leftGap).toBeGreaterThan(0);
          expect(withoutCenterGap.answer).toBe(answer - 1);
        }
      }
    }
    expect([...migrationSigns].sort()).toEqual([-1, 0, 1]);
  });
});
