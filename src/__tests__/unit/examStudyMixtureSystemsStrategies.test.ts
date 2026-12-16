import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_MIXTURE_SYSTEMS_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2MixtureSystemsStrategies";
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
      id: "mixture-systems-teacher",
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
const section = "연립방정식의 활용(농도, 비율, 합금)";
const format = "객관식";
const [brine, alloy] = M2_MIXTURE_SYSTEMS_STRATEGIES_MCQ;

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

describe("J20309 advanced mixture systems", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== brine.id && family.id !== alloy.id,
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
        familyIds: familyIds.filter((id) => id !== brine.id && id !== alloy.id),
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
        brine.id,
        alloy.id,
        "mcq:중2:exchange-brine-and-recover-concentrations",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.every((count) => count >= 2 && count <= 4)).toBe(true);
      if (balanced) expect(counts.sort()).toEqual([3, 3, 4]);
      for (const item of sheet.questions) {
        expect(item.unitSections).toContain(section);
        if (item.familyId === brine.id || item.familyId === alloy.id) {
          expect(item.figureSpec).toBeNull();
          expect(item.content.includes("\\begin{array}")).toBe(
            item.familyId === alloy.id,
          );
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

  it("prints all alloy percentages in the shared print problem view", () => {
    const item = alloy.generate(18, 0);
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
    const cells = rows.map((row) =>
      [...row.querySelectorAll("mtd")].map((cell) => cell.textContent),
    );
    expect(cells).toEqual([
      ["합금", "구리", "아연", "주석"],
      ["가", item.parameters.copperA + "%", item.parameters.zincA + "%", "10%"],
      ["나", item.parameters.copperB + "%", item.parameters.zincB + "%", "20%"],
    ]);
    expect(parseProblemContent(item.content).choices).toHaveLength(5);
  });

  it("checks independent mass balances, unique answers, and changes when observations are erased", () => {
    const concentrationOrders = new Set<boolean>();
    const tinShares = new Set<number>();
    for (const family of [brine, alloy]) {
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
        if (family === brine) {
          const u = n("amount");
          const r = n("receiver");
          const a = n("main");
          // Use the sum of both final tanks and the equal contributions in the main tank.
          const x = (3 * (r + a) - 4 * a) / 2;
          const y = 2 * a - x;
          expect(y).toBe(answer);
          concentrationOrders.add(x < y);
          const model = (initial: number, added: number) => {
            expect(initial).toBeGreaterThan(0);
            expect(added).toBeGreaterThan(0);
            expect(initial).toBeLessThan(26);
            expect(added).toBeLessThan(26);
            const firstSalt = (u * initial) / 100;
            const atFirstMix = 3 * firstSalt + (u * added) / 100;
            const extracted = atFirstMix * ((2 * u) / (4 * u));
            const receiverSalt = firstSalt + extracted;
            const mainSalt = atFirstMix - extracted + (u * added) / 100;
            expect(receiverSalt + mainSalt).toBeCloseTo(
              (4 * u * initial + 2 * u * added) / 100,
            );
            return {
              main: (mainSalt * 100) / (3 * u),
              receiver: (receiverSalt * 100) / (3 * u),
            };
          };
          const simulated = model(x, y);
          expect(simulated.main).toBeCloseTo(a);
          expect(simulated.receiver).toBeCloseTo(r);

          const withoutReceiver = model(x + 1, y - 1);
          expect(withoutReceiver.main).toBeCloseTo(a);
          expect(withoutReceiver.receiver).not.toBeCloseTo(r);

          const offset = y <= 20 ? -1 : 1;
          const withoutMain = model(x + offset, y - 5 * offset);
          expect(withoutMain.receiver).toBeCloseTo(r);
          expect(withoutMain.main).not.toBeCloseTo(a);
        } else {
          const cA = n("copperA");
          const zA = n("zincA");
          const cB = n("copperB");
          const zB = n("zincB");
          const tin = n("tin");
          const percent = n("percent");
          const p = n("p");
          const q = n("q");
          tinShares.add(percent);
          const relativeA = p * zB - q * cB;
          const relativeB = q * cA - p * zA;
          expect(relativeA).toBeGreaterThan(0);
          expect(relativeB).toBeGreaterThan(0);
          const scale =
            ((100 - percent) * tin) /
            ((percent - 10) * relativeA + (percent - 20) * relativeB);
          const x = relativeA * scale;
          const y = relativeB * scale;
          expect(x).toBeCloseTo(answer);
          const assay = (a: number, b: number) => {
            expect(a).toBeGreaterThan(0);
            expect(b).toBeGreaterThan(0);
            const copper = (cA * a) / 100 + (cB * b) / 100;
            const zinc = (zA * a) / 100 + (zB * b) / 100;
            const retainedTin = a / 10 + b / 5 + tin;
            const total = a + b + tin;
            expect(copper + zinc + retainedTin).toBeCloseTo(total);
            return {
              ratio: copper / zinc,
              tinShare: (100 * retainedTin) / total,
            };
          };
          const measured = assay(x, y);
          expect(measured.ratio).toBeCloseTo(p / q);
          expect(measured.tinShare).toBeCloseTo(percent);
          const withoutTinShare = assay(2 * x, 2 * y);
          expect(withoutTinShare.ratio).toBeCloseTo(p / q);
          expect(withoutTinShare.tinShare).not.toBeCloseTo(percent);
          const withoutMetalRatio = assay(x + percent - 20, y - (percent - 10));
          expect(withoutMetalRatio.tinShare).toBeCloseTo(percent);
          expect(withoutMetalRatio.ratio).not.toBeCloseTo(p / q, 7);
        }
      }
    }
    expect(concentrationOrders.size).toBe(2);
    expect(tinShares.size).toBe(2);
  });
});
