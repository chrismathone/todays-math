import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_SYSTEM_CONSTRAINTS_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SystemConstraints";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "systems-teacher",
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
const section = "연립방정식의 풀이";
const format = "객관식";
const [repair, recover] = M2_SYSTEM_CONSTRAINTS_MCQ;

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

describe("J20302 advanced systems of equations", () => {
  it.each([
    ["심화중", repair.id, "mcq:중2:difference-first-elimination"],
    ["심화상", recover.id, "legacy:mid:2-1|연립일차방정식|115X"],
  ] as const)(
    "serves balanced sets of ten and resolves printing for %s",
    async (difficulty, newId, oldId) => {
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
              family.difficulties.some((tier) => tier === difficulty)),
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
          sheet.questions.filter(({ familyId }) => familyId === newId),
        ).toHaveLength(5);
        expect(
          sheet.questions.filter(({ familyId }) => familyId === oldId),
        ).toHaveLength(5);
        expect(
          new Set(sheet.questions.map(({ contentDigest }) => contentDigest))
            .size,
        ).toBe(10);
        expect(
          sheet.questions
            .filter(({ familyId }) => familyId === newId)
            .every(
              (item) =>
                item.course === course &&
                item.difficulty === difficulty &&
                item.unitSections.includes(section) &&
                item.questionType === format &&
                item.requirements.length === 0 &&
                item.figureSpec === null,
            ),
        ).toBe(true);
        if (seed === 1) {
          const output = await resolve(
            practiceRequest(
              { recipe: sheet.recipe, expectedDigest: sheet.digest },
              true,
            ),
          );
          expect(output.status).toBe(200);
          expect(await output.json()).toEqual({
            data: { digest: sheet.digest, deliveredCount: 10 },
          });
        }
      }
    },
    30_000,
  );

  it("verifies five choices, the necessity of both constraints, and the student solution", () => {
    const directions = new Set<string>();
    for (const family of M2_SYSTEM_CONSTRAINTS_MCQ) {
      expect(family.recipeScopedVersion).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const numbers = choices.map((choice) => Number(choice.slice(1, -1)));
        const marked = CHOICE_MARKS.findIndex(
          (choice) => choice === item.answer,
        );
        const answer = numbers[marked];
        expect(new Set(numbers).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        for (const mark of CHOICE_MARKS.filter(
          (choice) => choice !== item.answer,
        )) {
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        }
        for (const [
          ,
          expression,
        ] of `${item.content}\n${item.solution}`.matchAll(/\$([^$\n]+)\$/g)) {
          expect(() =>
            katex.renderToString(expression, { strict: "error" }),
          ).not.toThrow();
        }
        const param = (key: string) => Number(item.parameters[key]);

        if (family === repair) {
          const a = param("a"),
            b = param("b"),
            scale = param("scale"),
            first = param("first"),
            second = param("second");
          // The shared right-hand side per copy of the first row is the weighted mean.
          const fixed = (first + second) / (scale + 1);
          const adjustment = fixed - first;
          expect(Math.abs(adjustment)).toBe(answer);
          expect(scale * first).not.toBe(second);
          expect(scale * (first + adjustment)).toBe(second - adjustment);
          expect(first + adjustment + (second - adjustment)).toBe(
            first + second,
          );
          // Dropping conservation allows a different correction by changing only the second right-hand side.
          expect(Math.abs(scale * first - second)).not.toBe(answer);
          // Keeping just conservation allows a transfer that still gives a contradiction.
          expect(scale * (first + 2 * adjustment)).not.toBe(
            second - 2 * adjustment,
          );
          expect(item.solution).toContain(`$${scale + 1}u=${first + second}$`);
          expect(item.solution).toContain(`$x=\\dfrac{${fixed}}{${a}}$`);
          expect(b).toBeGreaterThan(0);
          directions.add(adjustment > 0 ? "toFirst" : "toSecond");
        } else {
          const a = param("a"),
            b = param("b"),
            c = param("c"),
            p = param("p"),
            q = param("q");
          const maxGap = param("maxGap"),
            floor = param("floor");
          const determinant = a * q - b * p;
          const upperLimit = 3000;
          const sum = (useFloor: boolean, useGap: boolean) => {
            let total = 0;
            // Substitute the unique solution obtained by eliminating x and then y for each right-hand side k.
            for (let k = useFloor ? floor : 1; k <= upperLimit; k++) {
              const x = ((k + c) * q - b * k) / determinant;
              const y = (a * k - p * (k + c)) / determinant;
              if (
                x > 0 &&
                y > 0 &&
                Number.isInteger(x) &&
                Number.isInteger(y) &&
                (!useGap || y - x <= maxGap)
              )
                total += k;
            }
            return total;
          };
          expect(sum(true, true)).toBe(answer);
          expect(sum(false, true)).toBeGreaterThan(answer!);
          expect(sum(true, false)).toBeGreaterThan(answer!);
          expect(item.solution).toContain(`$d\\leq ${maxGap}$`);
          expect(item.solution).toContain(`=${answer}$이다.`);
        }
      }
    }
    expect(directions).toEqual(new Set(["toFirst", "toSecond"]));
  }, 30_000);
});
