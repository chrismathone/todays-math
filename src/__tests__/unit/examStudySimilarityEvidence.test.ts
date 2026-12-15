import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import katex from "katex";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { M2_SIMILARITY_EVIDENCE_MCQ } from "@/lib/examStudy/families/multipleChoice/m2SimilarityEvidence";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "similarity-evidence-teacher",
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
const section = "삼각형의 닮음 조건";
const format = "객관식";
const [observations, anglePatterns] = M2_SIMILARITY_EVIDENCE_MCQ;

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

describe("J20602 advanced similarity evidence", () => {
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
        observations.id,
        anglePatterns.id,
        "mcq:중2:two-similarity-correspondences",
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

  it("checks options, the sufficient observations, and counterexamples when a condition is removed", () => {
    const signs = new Set<number>();
    for (const family of M2_SIMILARITY_EVIDENCE_MCQ) {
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
        expect(item.solution.split("\n\n")).toHaveLength(
          family === observations ? 3 : 2,
        );
        for (const [, math] of `${item.content}\n${item.solution}`.matchAll(
          /\$([^$\n]+)\$/g,
        ))
          expect(() =>
            katex.renderToString(math, { strict: "error" }),
          ).not.toThrow();
        const param = (key: string) => Number(item.parameters[key]);
        if (family === observations) {
          const oh = param("oh"),
            bh = param("bh"),
            ob = param("ob"),
            low = param("low"),
            high = param("high");
          expect(oh * oh + bh * bh).toBe(ob * ob);
          // An ambiguous radius has an obtuse triangle on the near side and an acute one beyond the foot.
          const r = bh + 1,
            offset = Math.sqrt(r * r - bh * bh);
          const near = oh - offset,
            far = oh + offset;
          expect(near).toBeGreaterThan(0);
          expect(ob * ob).toBeGreaterThan(near * near + r * r);
          expect(ob * ob).toBeLessThan(far * far + r * r);
          const qualifying = Array.from(
            { length: high - low + 1 },
            (_, i) => i + low,
          ).filter((radius) => radius === bh || radius >= ob);
          expect(qualifying).toHaveLength(answer);
          // Without the fixed ray (angle at O), one can build two triangles with the same OB and BP.
          // At r=OB the remaining sides OB−1 and OB+1 give nonproportional triples.
          const first = [ob - 1, ob, ob] as const;
          const second = [ob, ob, ob + 1] as const;
          expect(first[0] + first[1]).toBeGreaterThan(first[2]);
          expect(second[0] + second[1]).toBeGreaterThan(second[2]);
          expect(first[0] * second[1]).not.toBe(first[1] * second[0]);
          expect(qualifying).toContain(ob);
          expect(item.solution).toContain(`$1+(${high}-${ob}+1)=${answer}$`);
        } else {
          const refs = [
            item.parameters.first,
            item.parameters.second,
          ] as number[][];
          const weighted = param("weighted"),
            cutoff = param("cutoff");
          const sign = Math.sign(weighted - 180);
          signs.add(sign);
          const candidates = (restrictSum: boolean, restrictF: boolean) => {
            const ds = new Set<number>();
            for (const list of refs)
              for (const d of list)
                for (const f of list) {
                  if (
                    d === f ||
                    (restrictSum && d - f !== weighted - 180) ||
                    (restrictF && sign * (f - cutoff) > 0)
                  )
                    continue;
                  ds.add(d);
                }
            return ds;
          };
          const valid = candidates(true, true);
          expect(valid.size).toBe(2);
          expect([...valid].reduce((sum, n) => sum + n, 0)).toBe(answer);
          expect(candidates(false, true).size).toBeGreaterThan(valid.size);
          expect(candidates(true, false).size).toBeGreaterThan(valid.size);
          expect(item.solution).toContain(`=${answer}^\\circ$`);
        }
      }
    }
    expect(signs).toEqual(new Set([-1, 1]));
  }, 30000);
});
