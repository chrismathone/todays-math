import { describe, expect, it, vi } from "vitest";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { M1_EQUALITY_PROPERTIES_MEDIUM_STRATEGIES_MCQ } from "@/lib/examStudy/families/multipleChoice/m1EqualityPropertiesMediumStrategies";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

vi.mock("server-only", () => ({}));

const [elimination, quotientRecords] =
  M1_EQUALITY_PROPERTIES_MEDIUM_STRATEGIES_MCQ;

function choicesOf(content: string, answer: string) {
  const choices = parseProblemContent(content).choices.map((choice) =>
    Number(choice.replaceAll("$", "")),
  );
  const correct = CHOICE_MARKS.findIndex((mark) => mark === answer);
  return {
    answer: choices[correct],
    wrong: choices.filter((_, i) => i !== correct),
  };
}

describe("J10305 equality properties, medium challenge", () => {
  it("determines one universal equality from two admissible triples", () => {
    for (let seed = 0; seed < 48; seed++) {
      const draft = elimination.generate(seed, seed % 7);
      const { p, q, r, s } = draft.parameters as Record<string, number>;
      const z = r - q;
      const w = p - s;
      const { answer, wrong } = choicesOf(draft.content, draft.answer);
      // The choices encode k+n. At c=0, n=kr-qs; infer k from each choice.
      const candidateK = (total: number) => (total + q * s) / (r + 1);
      for (const total of [answer, ...wrong]) {
        const k = candidateK(total);
        const isValid = Number.isInteger(k) && k * z + q * w === k * r - q * s;
        expect(isValid).toBe(total === answer);
      }
      const k = candidateK(answer);
      const n = answer - k;
      // At c=0, changing either a or b alone keeps the other equality.
      expect(k * (r + 1) - q * s).not.toBe(n);
      expect(k * r + q * (1 - s)).not.toBe(n);
      // A condition on one triple permits additional integer k and n.
      expect((k + 1) * r - q * s).toBe(n + r);
      expect(verifyDraft(elimination, draft).valid).toBe(true);
    }
  });

  it("finds the exact hidden gap and requires all three quotient records", () => {
    for (let seed = 0; seed < 48; seed++) {
      const draft = quotientRecords.generate(seed, seed % 7);
      const { divisor, shift1, shift2 } = draft.parameters as Record<
        string,
        number
      >;
      const { answer, wrong } = choicesOf(draft.content, draft.answer);
      const [all, ...omissions] = [
        [0, shift1, shift2],
        [shift1, shift2],
        [0, shift2],
        [0, shift1],
      ].map((shifts) => {
        let best = 0;
        // Include internal block boundaries to test omission of the first record.
        for (let a = 0; a < 2 * divisor; a++) {
          for (let b = a + 1; b < 2 * divisor; b++) {
            const same = (shift: number) =>
              Math.trunc((a + shift) / divisor) ===
              Math.trunc((b + shift) / divisor);
            if (shifts.every(same)) best = Math.max(best, b - a);
          }
        }
        return best;
      });
      expect(answer).toBe(all);
      expect(new Set(wrong)).toEqual(new Set([answer + 1, ...omissions]));
      expect(omissions.every((maximum) => maximum > answer)).toBe(true);
      expect(verifyDraft(quotientRecords, draft).valid).toBe(true);
    }
  });

  it("delivers ten across three families and replays both earlier and current sheets", async () => {
    const course = "중1";
    const difficulty = "심화중";
    const format = "객관식";
    const { families } = await loadStudyCatalog(course);
    const familyIds = families
      .filter(
        (family) =>
          family.unitSections.includes("등식의 성질") &&
          (!family.difficulties.length ||
            family.difficulties.includes(difficulty)) &&
          family.formats.includes(format),
      )
      .map(({ id }) => id);
    const old = familyIds.filter(
      (id) => id !== elimination.id && id !== quotientRecords.id,
    );
    expect(familyIds).toEqual(
      expect.arrayContaining([elimination.id, quotientRecords.id]),
    );
    const legacy = old.find((id) => id.endsWith("|96X"));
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
    expect(new Set(earlier.questions.map(({ familyId }) => familyId))).toEqual(
      new Set([legacy]),
    );
    expect(await generate(request, earlier.recipe)).toEqual(earlier);
    for (const preferDistinctFamilies of [false, true]) {
      const sheet = await generate(request, {
        ...base,
        familyIds,
        ...(preferDistinctFamilies && { preferDistinctFamilies: true }),
      });
      expect(sheet.deliveredCount).toBe(10);
      expect(
        new Set(sheet.questions.map(({ contentDigest }) => contentDigest)).size,
      ).toBe(10);
      const groups = Map.groupBy(sheet.questions, ({ familyId }) => familyId);
      expect(new Set(groups.keys())).toEqual(
        new Set([legacy, elimination.id, quotientRecords.id]),
      );
      const counts = [...groups.values()]
        .map((questions) => questions.length)
        .sort();
      expect(counts).toEqual(preferDistinctFamilies ? [3, 3, 4] : [2, 4, 4]);
      expect(await generate(request, sheet.recipe)).toEqual(sheet);
    }
  }, 45_000);
});
