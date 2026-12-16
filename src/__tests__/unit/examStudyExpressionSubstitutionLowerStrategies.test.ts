import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { verifyCandidate } from "@/lib/examStudy/choiceStock/verifyCandidate";
import { M1_EXPRESSION_SUBSTITUTION_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1ExpressionSubstitutionLowerStrategies";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "local-expression-substitution-reviewer",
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

const [compareTransfers, oppositeInputs] =
  M1_EXPRESSION_SUBSTITUTION_LOWER_STRATEGIES_MCQ;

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

describe("J10301 letters and expression values, lower challenge", () => {
  it("validates the printed data and rejects other choices for both families", () => {
    for (const family of [compareTransfers, oppositeInputs]) {
      for (const seed of [0, 18, 29, 146, 174, 20261216]) {
        const draft = family.generate(seed, 0);
        expect(
          verifyCandidate(family, draft, seed, 0, "심화하", false),
        ).toBeDefined();
        const answer = draft.answer;
        for (const option of ["①", "②", "③", "④", "⑤"]) {
          expect(verifyDraft(family, { ...draft, answer: option }).valid).toBe(
            option === answer,
          );
        }
      }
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
          family.unitSections.includes("문자의 사용과 식의 값") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const legacy = "legacy:mid:1-1|문자의 사용과 식의 계산|51";
    const priorFamilies = familyIds.filter(
      (id) => id !== compareTransfers.id && id !== oppositeInputs.id,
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
          count === 4
            ? [legacy]
            : [legacy, compareTransfers.id, oppositeInputs.id],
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
