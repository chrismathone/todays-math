import { describe, expect, it, vi } from "vitest";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { M1_PRIME_POWERS_LOWER_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1PrimePowersLowerStrategies";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

vi.mock("server-only", () => ({}));

const [distance, skippedPrime] = M1_PRIME_POWERS_LOWER_STRATEGIES_MCQ;

function readAnswer(content: string, answer: string) {
  const { choices } = parseProblemContent(content);
  const index = CHOICE_MARKS.findIndex((mark) => mark === answer);
  return Number(choices[index].replaceAll("$", ""));
}

describe("J10101 prime numbers and powers, lower challenge", () => {
  it("measures the same distance in ticks for every initial exponent", () => {
    for (let seed = 0; seed < 48; seed++) {
      const item = distance.generate(seed, seed % 7);
      const { base, inner, outer, ticks } = item.parameters as Record<
        string,
        number
      >;
      const answer = readAnswer(item.content, item.answer);
      for (const n of [1, 7, 25]) {
        const power = (offset: number) => BigInt(base) ** BigInt(n + offset);
        const a = power(0);
        const b = power(inner);
        const c = power(outer);
        expect((b - a) * BigInt(ticks)).toBe((c - a) * BigInt(answer));
        const movedB = power(inner === 1 ? 2 : 1);
        const movedC = power(outer + 1);
        expect((movedB - a) * BigInt(ticks)).not.toBe((c - a) * BigInt(answer));
        expect((b - a) * BigInt(ticks)).not.toBe((movedC - a) * BigInt(answer));
      }
      expect(verifyDraft(distance, item).valid).toBe(true);
    }
  });

  it("finds both branches by performing the stated sieve on actual integers", () => {
    const composite = new Uint8Array(10_001);
    for (let p = 2; p * p < composite.length; p++) {
      if (composite[p]) continue;
      for (let n = p * p; n < composite.length; n += p) composite[n] = 1;
    }
    const survivingComposites = (cutoff: number, skip: number) => {
      const keep = composite.slice();
      for (let p = 2; p <= cutoff; p++) {
        if (p === skip || composite[p]) continue;
        for (let n = 2 * p; n < keep.length; n += p) keep[n] = 0;
      }
      return [keep.indexOf(1), keep.indexOf(1, keep.indexOf(1) + 1)];
    };
    const branches = new Set<string>();
    for (let seed = 0; seed < 64; seed++) {
      const item = skippedPrime.generate(seed, seed % 7);
      const { cutoff, skip } = item.parameters as Record<string, number>;
      const answer = readAnswer(item.content, item.answer);
      const [first, second] = survivingComposites(cutoff, skip);
      expect(first).toBe(skip ** 2);
      expect(second).toBe(answer);
      expect(survivingComposites(cutoff, 0)[1]).toBeGreaterThan(answer);
      expect(survivingComposites(skip, skip)[1]).not.toBe(answer);
      branches.add(second === skip ** 3 ? "cube" : "mixed");
      expect(verifyDraft(skippedPrime, item).valid).toBe(true);
    }
    expect(branches).toEqual(new Set(["cube", "mixed"]));
  });

  it("delivers ten questions across three families and replays the recipes", async () => {
    const course = "중1";
    const difficulty = "심화하";
    const format = "객관식";
    const { families } = await loadStudyCatalog(course);
    const familyIds = families
      .filter(
        (family) =>
          family.unitSections.includes("소수와 거듭제곱") &&
          family.formats.includes(format) &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)),
      )
      .map(({ id }) => id);
    const old = familyIds.filter(
      (id) => id !== distance.id && id !== skippedPrime.id,
    );
    const legacy = old.find((id) => id.endsWith("|17"));
    expect(legacy).toBeDefined();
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
        new Set([legacy, distance.id, skippedPrime.id]),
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
