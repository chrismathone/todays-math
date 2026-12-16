import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { verifyCandidate } from "@/lib/examStudy/choiceStock/verifyCandidate";
import { M1_PRIME_FACTORIZATION_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PrimeFactorizationLowerStrategies";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "local-prime-factorization-reviewer",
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
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => vi.unstubAllEnvs());

const [divisorGrowth, factorSwaps] =
  M1_PRIME_FACTORIZATION_LOWER_STRATEGIES_MCQ;

function readAnswer(content: string, answer: string) {
  const { choices } = parseProblemContent(content);
  return Number(
    choices[CHOICE_MARKS.findIndex((mark) => mark === answer)].replaceAll(
      "$",
      "",
    ),
  );
}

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

describe("J10102 prime factorization, lower challenge", () => {
  it("requires the exponent sum and the two equal divisor counts", () => {
    for (let seed = 0; seed < 48; seed++) {
      const draft = divisorGrowth.generate(seed, seed % 7);
      const { u, v, sum } = draft.parameters as {
        u: number;
        v: number;
        sum: number;
      };
      const valid = [];
      for (let a = 1; a < sum; a++) {
        const b = sum - a;
        const left = (a + 1 + u) * (b + 1);
        const right = (a + 1) * (b + 1 + v);
        if (left === right) valid.push({ a, b });
      }
      expect(valid).toHaveLength(1);
      const [{ a, b }] = valid;
      const answer = readAnswer(draft.content, draft.answer);
      expect((a + 1) * (b + 1)).toBe(answer);
      expect((a + u) * (b + 2)).not.toBe(a * (b + v + 2));
      expect(a * (b + 2)).not.toBe(answer);
      expect((a + 1 + 2 * u) * (b + 1 + v)).toBe((a + 1 + u) * (b + 1 + 2 * v));
      expect((a + 1 + u) * (b + 1 + v)).not.toBe(answer);
    }
    expect(
      verifyCandidate(
        divisorGrowth,
        divisorGrowth.generate(146, 0),
        146,
        0,
        "심화하",
        false,
      ),
    ).toBeDefined();
  });

  it("finds a shortest route by enumerating actual exchanges", () => {
    for (const seed of [2, 29, 96]) {
      const draft = factorSwaps.generate(seed, 0);
      const { a, b } = draft.parameters as { a: number[]; b: number[] };
      const totals = a.map((value, i) => value + b[i]);
      const visited = new Set([a.join(",")]);
      let layer = [a];
      let depth = 0;
      while (
        !layer.some((powers) =>
          powers.every((value, i) => 2 * value === totals[i]),
        )
      ) {
        const next: number[][] = [];
        for (const powers of layer) {
          for (let out = 0; out < powers.length; out++) {
            for (let incoming = 0; incoming < powers.length; incoming++) {
              if (
                out === incoming ||
                !powers[out] ||
                powers[incoming] === totals[incoming]
              )
                continue;
              const moved = [...powers];
              moved[out]--;
              moved[incoming]++;
              const id = moved.join(",");
              if (visited.has(id)) continue;
              visited.add(id);
              next.push(moved);
            }
          }
        }
        expect(next.length).toBeGreaterThan(0);
        layer = next;
        depth++;
      }
      expect(depth).toBe(readAnswer(draft.content, draft.answer));
      expect(
        verifyCandidate(factorSwaps, draft, seed, 0, "심화하", false),
      ).toBeDefined();
    }
  });

  it("serves ten questions across three families and resolves both old and new print recipes", async () => {
    const course = "중1";
    const difficulty = "심화하";
    const format = "객관식";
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
          family.unitSections.includes("소인수분해") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const legacy = "legacy:mid:1-1|소인수분해|10";
    const priorFamilies = familyIds.filter(
      (id) => id !== divisorGrowth.id && id !== factorSwaps.id,
    );
    const base = {
      course,
      difficulty,
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    } as const;
    for (const [selection, distinct, count] of [
      [priorFamilies, false, 4],
      [familyIds, false, 10],
      [familyIds, true, 10],
    ] as const) {
      const response = await POST(
        practiceRequest({
          ...base,
          familyIds: selection,
          ...(distinct && { preferDistinctFamilies: true }),
        }),
      );
      expect(response.status).toBe(200);
      const { data: sheet }: { data: ExamStudyGeneration } =
        await response.json();
      expect(sheet.deliveredCount).toBe(count);
      const groups = Map.groupBy(sheet.questions, ({ familyId }) => familyId);
      expect(new Set(groups.keys())).toEqual(
        new Set(
          count === 4 ? [legacy] : [legacy, divisorGrowth.id, factorSwaps.id],
        ),
      );
      expect([...groups.values()].every((items) => items.length <= 4)).toBe(
        true,
      );
      if (distinct)
        expect(
          [...groups.values()].map((items) => items.length).sort(),
        ).toEqual([3, 3, 4]);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(count);
      const print = await resolve(
        practiceRequest(
          { recipe: sheet.recipe, expectedDigest: sheet.digest },
          true,
        ),
      );
      expect(print.status).toBe(200);
      expect(await print.json()).toEqual({
        data: { digest: sheet.digest, deliveredCount: count },
      });
    }
  }, 45_000);
});
