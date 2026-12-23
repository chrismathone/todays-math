import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolve } from "@/app/api/exam/practice/resolve/route";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { verifyCandidate } from "@/lib/examStudy/choiceStock/verifyCandidate";
import { M1_RATIONAL_MULTIPLICATION_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1RationalMultiplicationLowerStrategies";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "local-rational-multiplication-reviewer",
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

const [oppositeMultipliers] = M1_RATIONAL_MULTIPLICATION_LOWER_STRATEGIES_MCQ;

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

describe("J10204 rational multiplication, lower challenge", () => {
  it("validates the printed data and rejects other choices for the new family", () => {
    for (const seed of [0, 18, 29, 146, 174, 20261216]) {
      const draft = oppositeMultipliers.generate(seed, 0);
      expect(
        verifyCandidate(oppositeMultipliers, draft, seed, 0, "심화하", false),
      ).toBeDefined();
      const answer = draft.answer;
      for (const option of ["①", "②", "③", "④", "⑤"]) {
        expect(
          verifyDraft(oppositeMultipliers, { ...draft, answer: option }).valid,
        ).toBe(option === answer);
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
          !isLaterStudyBook(family.id) &&
          family.unitSections.includes("유리수의 곱셈") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const legacy = [
      "legacy:mid:1-1|정수와 유리수의 계산|14",
      "legacy:mid:1-1|정수와 유리수의 계산|16",
    ];
    const priorFamilies = familyIds.filter(
      (id) => id !== oppositeMultipliers.id,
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
      [priorFamilies, false, 8],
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
        new Set(count === 8 ? legacy : [...legacy, oppositeMultipliers.id]),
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
