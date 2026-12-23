import { describe, expect, it, vi } from "vitest";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";
import { verifyCandidate } from "@/lib/examStudy/choiceStock/verifyCandidate";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { M3_REAL_NUMBERS_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m3RealNumbersLowerStrategies";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

vi.mock("server-only", () => ({}));

const [gaps, alternatingDigits] = M3_REAL_NUMBERS_LOWER_STRATEGIES_MCQ;

function readAnswer(content: string, answer: string) {
  const { choices } = parseProblemContent(content);
  const index = CHOICE_MARKS.findIndex((mark) => mark === answer);
  return Number(choices[index].replaceAll("$", ""));
}

function rootFloor(n: number) {
  const scaledSquare = n * 100_000 ** 2;
  const floor = Math.floor(Math.sqrt(scaledSquare));
  expect(floor ** 2).toBeLessThanOrEqual(scaledSquare);
  expect((floor + 1) ** 2).toBeGreaterThan(scaledSquare);
  return floor;
}

describe("J30102 irrational and real numbers, lower challenge", () => {
  it("accepts both text-only families for pending stock review", () => {
    for (const family of [gaps, alternatingDigits]) {
      const draft = family.generate(18, 0);
      expect(
        verifyCandidate(family, draft, 18, 0, "심화하", false),
      ).toBeDefined();
    }
  });

  it("orders four non-overlapping length bounds and needs equal squared increases", () => {
    for (let seed = 0; seed < 64; seed++) {
      const item = gaps.generate(seed, seed % 9);
      const { gain, starts } = item.parameters as {
        gain: number;
        starts: number[];
      };
      const length = (start: number, extra = gain) =>
        rootFloor(start + extra) - rootFloor(start);
      const ranked = [...starts].sort((a, b) => length(b) - length(a));
      for (let i = 1; i < ranked.length; i++) {
        expect(length(ranked[i - 1]) - 1).toBeGreaterThan(
          length(ranked[i]) + 1,
        );
      }
      expect(readAnswer(item.content, item.answer)).toBe(ranked[0] + ranked[1]);
      expect(length(ranked[3], 2 * gain) - 1).toBeGreaterThan(
        length(ranked[0]) + 1,
      );
      expect(verifyDraft(gaps, item).valid).toBe(true);
    }
  });

  it("locates the only rational pair and exercises every record position", () => {
    const positions = new Set<number>();
    for (let seed = 0; seed < 64; seed++) {
      const item = alternatingDigits.generate(seed, seed % 9);
      const { a, b, records } = item.parameters as {
        a: string;
        b: string;
        records: string[];
      };
      const answer = readAnswer(item.content, item.answer);
      const rational = new Set(["a", "b"]);
      const canBeRational = (pair: string) =>
        pair.split(",").every((source) => rational.has(source));
      expect(records.filter(canBeRational)).toEqual([records[answer - 1]]);
      const odd = a.repeat(3);
      const even = b.repeat(2);
      const block = [...odd].map((digit, i) => digit + even[i]).join("");
      expect(item.solution).toContain(`$${block}$`);
      for (const source of ["x", "y"]) {
        rational.add(source);
        expect(records.filter(canBeRational).length).toBeGreaterThan(1);
        rational.delete(source);
      }
      positions.add(answer);
      expect(verifyDraft(alternatingDigits, item).valid).toBe(true);
    }
    expect(positions).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it("delivers ten across three families and replays the earlier and current recipes", async () => {
    const course = "중3";
    const difficulty = "심화하";
    const format = "객관식";
    const { families } = await loadStudyCatalog(course);
    const familyIds = families
      .filter(
        (family) =>
          !isLaterStudyBook(family.id) &&
          family.unitSections.includes("무리수와 실수") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const old = familyIds.filter(
      (id) => id !== gaps.id && id !== alternatingDigits.id,
    );
    const legacy = "legacy:mid:3-1|무리수와 실수|08";
    const request = new Request("http://localhost/api/exam/practice");
    const base = {
      course,
      difficulty,
      format,
      count: 10,
      maxPerFamily: 4,
      seed: 18,
    } as const;
    const earlier = await generate(request, { ...base, familyIds: old });
    expect(earlier.deliveredCount).toBe(4);
    expect(earlier.questions.every(({ familyId }) => familyId === legacy)).toBe(
      true,
    );
    expect(await generate(request, earlier.recipe)).toEqual(earlier);
    for (const preferDistinctFamilies of [false, true]) {
      const sheet = await generate(request, {
        ...base,
        familyIds,
        ...(preferDistinctFamilies && { preferDistinctFamilies: true }),
      });
      const groups = Map.groupBy(sheet.questions, ({ familyId }) => familyId);
      expect(new Set(groups.keys())).toEqual(
        new Set([legacy, gaps.id, alternatingDigits.id]),
      );
      expect(sheet.deliveredCount).toBe(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const counts = [...groups.values()]
        .map((questions) => questions.length)
        .sort();
      expect(counts.every((count) => count <= 4)).toBe(true);
      if (preferDistinctFamilies) expect(counts).toEqual([3, 3, 4]);
      expect(await generate(request, sheet.recipe)).toEqual(sheet);
    }
  }, 45_000);
});
