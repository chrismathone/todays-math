import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_INVERSE_PROPORTION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1InverseProportionStrategies";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import {
  loadStudyFamilies,
  type loadStudyCatalog,
} from "@/lib/examStudy/runtime";
import { generateExamStudy } from "@/lib/examStudy/generate";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "inverse-proportion-teacher",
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
const section = "반비례 관계 y=a/x의 그래프";
const format = "객관식";
const [ordinateRatio, axisShifts] = M1_INVERSE_PROPORTION_STRATEGIES_MCQ;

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

describe("J10405 advanced inverse proportion", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) => family.id !== ordinateRatio.id && family.id !== axisShifts.id,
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
        ordinateRatio.id,
        axisShifts.id,
        "mcq:중1:inverse-graph-rectangle-integer-perimeters",
      ].map(
        (id) =>
          sheet.questions.filter(({ familyId }) => familyId === id).length,
      );
      expect(counts.sort()).toEqual([3, 3, 4]);
      expect(
        sheet.questions.every(
          ({ figureSpec, unitSections }) =>
            figureSpec === null && unitSections.includes(section),
        ),
      ).toBe(true);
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
  }, 30_000);

  it("checks both inverse-proportion strategies and shows why each observation matters", () => {
    for (const family of M1_INVERSE_PROPORTION_STRATEGIES_MCQ) {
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
        expect(choices).toHaveLength(5);
        expect(new Set(choices).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS.filter((mark) => mark !== item.answer))
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        expect(item.solution).not.toMatch(/\?|^\s*\d+\./m);
        for (const [
          ,
          expression,
        ] of `${item.content}\n${item.solution}`.matchAll(/\$([^$\n]+)\$/g))
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        const param = (key: string) => Number(item.parameters[key]);
        if (family === ordinateRatio) {
          const a = param("a"),
            b = param("b"),
            shift = param("shift"),
            multiplier = param("multiplier");
          // Solve in the ordinate instead of the abscissa, using x=a/y on each graph.
          const candidates = [-1, 1].map((sign) => {
            const yQ = (b + (sign * a) / multiplier) / shift;
            const yP = sign * multiplier * yQ;
            return { xP: -a / yP, xQ: b / yQ, yP, yQ };
          });
          for (const { xP, xQ, yP, yQ } of candidates) {
            expect(xQ - xP).toBeCloseTo(shift);
            expect(Math.abs(yP)).toBeCloseTo(multiplier * Math.abs(yQ));
          }
          const valid = candidates.filter(({ yP, yQ }) => yP > yQ);
          expect(valid).toHaveLength(1);
          expect(valid[0].yQ).toBe(answer);
          expect(candidates[0].yQ).not.toBe(candidates[1].yQ);
          // If the magnitude ratio is erased, a nearby input still has P above Q.
          const other = valid[0].xP + 1;
          expect(-a / other).toBeGreaterThan(b / (other + shift));
          expect(b / (other + shift)).not.toBe(answer);
          expect(item.solution).toContain(`=${answer}$이다`);
        } else {
          const right = param("right"),
            down = param("down"),
            gap = param("gap");
          const targets = (x: number, y: number) =>
            [(x + right) * y, x * (y - down)] as const;
          const candidates = [];
          for (let x = 1 - gap; x < 0; x++) {
            const y = x + gap;
            const [byRight, byDown] = targets(x, y);
            if (byRight !== 0 && byRight === byDown)
              candidates.push({ x, y, value: x * y + byRight });
          }
          expect(candidates).toHaveLength(1);
          const { x, y, value } = candidates[0];
          expect(value).toBe(answer);
          const [movedRight, movedDown] = targets(x - 1, y - 1);
          expect(y - 1 - (x - 1)).toBe(gap);
          expect(movedRight).not.toBe(movedDown);
          // Increasing both factors in the coordinate ratio keeps equal target products but changes the gap.
          const [otherRight, otherDown] = targets(x - right, y + down);
          expect(otherRight).toBe(otherDown);
          expect((x - right) * (y + down) + otherRight).not.toBe(answer);
          expect(item.solution).toContain(`=${answer}$이다`);
        }
      }
    }
  }, 30_000);
});
