import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_PARALLEL_CHECKS_MCQ } from "@/lib/examStudy/families/multipleChoice/m2ParallelChecks";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "parallel-teacher",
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
const section = "평행선 사이의 선분의 길이의 비";
const format = "객관식";
const [join, measures] = M2_PARALLEL_CHECKS_MCQ;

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

describe("J20703 advanced parallel checks", () => {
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
        join.id,
        measures.id,
        "mcq:중2:four-parallels-integer-interval-configurations",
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

  it("checks choices, both distance constraints, and counterexamples for redundant measurements", () => {
    const chosenSides = new Set<string>(),
      measurementCounts = new Set<number>();
    for (const family of M2_PARALLEL_CHECKS_MCQ) {
      expect(family.directSelectionOnly).toBe(true);
      expect(family.fulfills).toEqual([]);
      for (let seed = 0; seed < 256; seed++) {
        const item = family.generate(seed, seed % 9);
        const { choices } = parseProblemContent(item.content);
        const answer = Number(
          choices[
            CHOICE_MARKS.findIndex((mark) => mark === item.answer)
          ]?.match(/\$(\d+)/)?.[1],
        );
        expect(new Set(choices).size).toBe(5);
        expect(family.verify(item).valid).toBe(true);
        for (const mark of CHOICE_MARKS.filter((mark) => mark !== item.answer))
          expect(family.verify({ ...item, answer: mark }).valid).toBe(false);
        expect(item.solution.split("\n\n")).toHaveLength(2);
        for (const [, math] of `${item.content}\n${item.solution}`.matchAll(
          /\$([^$\n]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(math, { strict: "error" }),
          ).not.toThrow();
        const param = (key: string) => Number(item.parameters[key]);
        if (family === join) {
          const a = param("a"),
            b = param("b"),
            c = param("c"),
            ap = param("ap"),
            cq = param("cq");
          const pPositions = [a - ap, a + ap],
            qPositions = [c - cq, c + cq];
          const valid = pPositions.flatMap((p) =>
            qPositions.filter((q) => p * b === q * a).map((q) => [p, q]),
          );
          expect(valid).toHaveLength(1);
          const [p, q] = valid[0];
          expect(answer).toBe(p + q);
          // Either one of the two distances alone leaves another positive parallel position.
          expect(
            pPositions
              .filter((other) => other !== p)
              .map((other) => (other * b) / a)[0],
          ).toBeGreaterThan(0);
          expect(
            qPositions
              .filter((other) => other !== q)
              .map((other) => (other * a) / b)[0],
          ).toBeGreaterThan(0);
          chosenSides.add(p < a ? "inside" : "outside");
          expect(item.solution).toContain(
            `$${p}+${q}=${answer}\\,\\mathrm{cm}$`,
          );
        } else {
          const scale = param("secondScale"),
            total = (param("a") + param("b") + param("c")) * scale;
          const u = param("a") * scale,
            v = (param("a") + param("b")) * scale;
          const read = (p: number, r: number) => ({
            PQ: p,
            QS: total - p,
            PR: r,
            RS: total - r,
            QR: r - p,
            PS: total,
          });
          const records = item.parameters.records as (keyof ReturnType<
            typeof read
          >)[];
          const needed = read(u, v);
          // Sliding one mark or sliding both together gives a counterexample for each redundant pair.
          const alternatives = [
            [u + 1, v],
            [u, v + 1],
            [u + 1, v + 1],
          ].map(([p, r]) => read(p, r));
          let sufficient = 0;
          for (const [i, left] of records.entries()) {
            for (const right of records.slice(i + 1)) {
              if (
                !alternatives.some(
                  (copy) =>
                    copy[left] === needed[left] &&
                    copy[right] === needed[right],
                )
              )
                sufficient++;
            }
          }
          expect(answer).toBe(sufficient);
          expect(sufficient).toBeLessThan(
            (records.length * (records.length - 1)) / 2,
          );
          measurementCounts.add(sufficient);
          expect(item.solution).toContain(`=${sufficient}$가지`);
        }
      }
    }
    expect(chosenSides).toEqual(new Set(["inside", "outside"]));
    expect(measurementCounts.size).toBeGreaterThanOrEqual(4);
  }, 30_000);
});
