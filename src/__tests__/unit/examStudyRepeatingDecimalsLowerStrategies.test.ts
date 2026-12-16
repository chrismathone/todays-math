import { describe, expect, it, vi } from "vitest";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { M2_REPEATING_DECIMALS_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m2RepeatingDecimalsLowerStrategies";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

vi.mock("server-only", () => ({}));

const [stride, rounding] = M2_REPEATING_DECIMALS_LOWER_STRATEGIES_MCQ;

function readAnswer(content: string, answer: string) {
  const { choices } = parseProblemContent(content);
  const index = CHOICE_MARKS.findIndex((mark) => mark === answer);
  return Number(choices[index].replaceAll("$", ""));
}

function minimumPlaces(block: string, places: number) {
  const denominator = BigInt(10) ** BigInt(block.length) - BigInt(1);
  const at = (digits: number) =>
    (BigInt(2) * BigInt(block) * BigInt(10) ** BigInt(digits) + denominator) /
    (BigInt(2) * denominator);
  const target = at(places);
  for (let digits = 0; digits <= places; digits++) {
    if (at(digits) * BigInt(10) ** BigInt(places - digits) === target)
      return digits;
  }
  throw Error("No rounding result matched the given precision.");
}

describe("J20102 repeating decimals, lower challenge", () => {
  it("needs both digit conditions and exercises both sampling patterns", () => {
    const branches = new Set<number>();
    for (let seed = 0; seed < 64; seed++) {
      const item = stride.generate(seed, seed % 9);
      const { block, required, excluded, first } = item.parameters as {
        block: string;
        required: number;
        excluded: number;
        first: number;
      };
      const expanded = block.repeat(first + 5);
      const gaps = Array.from({ length: 6 }, (_, i) => first + i);
      const sum = (values: number[]) =>
        values.reduce((total, value) => total + value, 0);
      const select = (gap: number) =>
        [...expanded].filter((_, index) => index % gap === 0);
      const acceptsRequired = gaps.filter((gap) =>
        select(gap).includes(block[required]),
      );
      const excludesForbidden = gaps.filter(
        (gap) => !select(gap).includes(block[excluded]),
      );
      const both = acceptsRequired.filter((gap) =>
        excludesForbidden.includes(gap),
      );
      branches.add(both.length);
      expect(sum(both)).toBe(readAnswer(item.content, item.answer));
      expect(sum(acceptsRequired)).toBeGreaterThan(sum(both));
      expect(sum(excludesForbidden)).toBeGreaterThan(sum(both));
      expect(verifyDraft(stride, item).valid).toBe(true);
    }
    expect(branches).toEqual(new Set([1, 2]));
  });

  it("needs an upward round and the 9s from the preceding block", () => {
    for (let seed = 0; seed < 64; seed++) {
      const item = rounding.generate(seed, seed % 9);
      const { block, places } = item.parameters as {
        block: string;
        places: number;
      };
      const head = places % block.length;
      const answer = readAnswer(item.content, item.answer);
      expect(answer).toBe(minimumPlaces(block, places));
      const noCarry = block.slice(0, head) + "4" + block.slice(head + 1);
      expect(minimumPlaces(noCarry, places)).toBe(places);
      const brokenRun = block.slice(0, -1) + "4";
      expect(minimumPlaces(brokenRun, places)).toBe(places - head);
      expect(places - head).toBeGreaterThan(answer);
      expect(verifyDraft(rounding, item).valid).toBe(true);
    }
  });

  it("delivers ten across the original and two new families and replays both recipes", async () => {
    const course = "중2";
    const difficulty = "심화하";
    const format = "객관식";
    const { families } = await loadStudyCatalog(course);
    const familyIds = families
      .filter(
        (family) =>
          family.unitSections.includes("순환소수") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const old = familyIds.filter(
      (id) => id !== stride.id && id !== rounding.id,
    );
    const legacy = "mcq:중2:period-order-from-two-positions";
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
        new Set([legacy, stride.id, rounding.id]),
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
