import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M1_DIRECT_PROPORTION_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1DirectProportionStrategies";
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
      id: "direct-proportion-teacher",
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
const section = "정비례 관계 y=ax의 그래프";
const format = "객관식";
const [signedOrdinates, orderCorrection] = M1_DIRECT_PROPORTION_STRATEGIES_MCQ;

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

describe("J10404 advanced direct proportion", () => {
  it("preserves the implicit generation scope when the new families are not selected", async () => {
    const families = (await loadStudyFamilies()).filter(
      (family) =>
        family.course === course && family.unitSections.includes(section),
    );
    const oldFamilies = families.filter(
      (family) =>
        family.id !== signedOrdinates.id && family.id !== orderCorrection.id,
    );
    expect(families.length - oldFamilies.length).toBe(2);
    const request = {
      course,
      difficulty: "심화상",
      format,
      count: 10,
      maxPerFamily: 10,
      seed: 18,
    };
    const current = await generateExamStudy(request, { families });
    const previous = await generateExamStudy(request, {
      families: oldFamilies,
    });
    expect(current.questions).toHaveLength(10);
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
        signedOrdinates.id,
        orderCorrection.id,
        "mcq:중1:two-direct-proportions-integer-ordinate-sums",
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

  it("checks exact signed calculations and detects loss of the essential observations", () => {
    const signs = new Set<number>();
    for (const family of M1_DIRECT_PROPORTION_STRATEGIES_MCQ) {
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
        if (family === signedOrdinates) {
          const p = param("p"),
            q = param("q"),
            shift = param("shift"),
            sum = param("sumNumerator");
          const positions = [];
          const ordinateTotal = (x: number, other: number) =>
            p * Math.abs(x) + q * Math.abs(other);
          for (let input = -sum; input <= sum; input++) {
            if (ordinateTotal(input, input + shift) === sum)
              positions.push(input);
          }
          expect(positions).toHaveLength(2);
          const [left, right] = positions;
          expect(left).toBeLessThan(-shift);
          expect(right).toBeGreaterThan(0);
          expect(left * right).toBe(answer);
          // A different offset keeps the ordinate total with Q at the origin and changes the first input.
          expect(ordinateTotal(sum / p, 0)).toBeCloseTo(sum, 9);
          expect(sum / p).toBeGreaterThan(right);
          expect(ordinateTotal(right + 1, right + 1 + shift)).toBeGreaterThan(
            sum,
          );
          expect(item.solution).toContain(`$t<-${shift}$`);
        } else {
          const b = param("b"),
            d = param("d"),
            change = param("correction");
          const first = param("first"),
            second = param("second");
          const a = ((first - second) * d) / change + b;
          const t = ((second * d - b * change) * d) / (a * b);
          const outputs = (coefficient: number, input: number) => [
            (coefficient * (b * input + d * change)) / (d * d),
            (b * (coefficient * input + d * change)) / (d * d),
          ];
          expect(t).toBe(answer);
          expect(Number.isInteger(t)).toBe(true);
          expect(outputs(a, t)).toEqual([first, second]);
          signs.add(Math.sign(a));
          signs.add(Math.sign(b));
          const withoutFirst = outputs(-a, -t);
          expect(withoutFirst[1]).toBe(second);
          expect(withoutFirst[0]).not.toBe(first);
          const alternative = -t - (2 * change * d) / b;
          expect(Number.isInteger(alternative)).toBe(true);
          expect(alternative).not.toBe(t);
          const withoutSecond = outputs(-a, alternative);
          expect(withoutSecond[0]).toBe(first);
          expect(withoutSecond[1]).not.toBe(second);
          expect(item.solution).toContain(`=${t}$이다`);
        }
      }
    }
    expect(signs).toEqual(new Set([-1, 1]));
  }, 30_000);
});
