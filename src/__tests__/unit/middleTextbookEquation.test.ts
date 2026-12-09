import { describe, expect, it } from "vitest";
import review from "../../../docs/planning/tracks/reports/textbook-engine-t2/equation-review.json";
import { generateMiddleProblem, registeredTypes } from "@/lib/middle/generate";
import { createRng } from "@/lib/elementary/rng";
import { M1_TEXTBOOK_EQUATION } from "@/lib/middle/m1TextbookEquation";
import {
  assertChoiceCount,
  assertChoiceMarks,
  CHOICE_MARKS,
} from "@/lib/problem/choiceCountRule";
import { assertChooseAllAnswerCount } from "@/lib/problem/chooseAllRule";
import {
  checkEquationAnswer,
  checkLegacyEquationSample,
} from "./middleTextbookEquationOracle";

describe("textbook equations from the printed problem", () => {
  it("exports the nine equation families under the textbook source", () => {
    expect(M1_TEXTBOOK_EQUATION.map((e) => e.key)).toEqual(
      Array.from(
        { length: 9 },
        (_, i) => `textbook-20261125|교과서 문자와 식|Q0${i + 1}`,
      ),
    );
  });
  it("recalculates each reviewed witness at its public seed and variant", () => {
    const registered = new Set(registeredTypes().map((entry) => entry.key));
    for (const row of review.rows) {
      const entry = M1_TEXTBOOK_EQUATION.find((e) => e.key === row.typeKey);
      if (!entry) {
        const p = generateMiddleProblem(
          row.typeKey,
          row.sampleSeed,
          row.sampleVariant,
        );
        checkLegacyEquationSample(p.rpmType, p.content, p.answer);
        continue;
      }
      // The coordinator registers these handlers in generate.ts after the family lands.
      const salt = Array.from(row.typeKey).reduce(
        (h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0,
        0,
      );
      const p = entry.handler(
        createRng(row.sampleSeed + salt + row.sampleVariant * 0x9e37),
      );
      if (registered.has(entry.key)) {
        const publicSample = generateMiddleProblem(
          entry.key,
          row.sampleSeed,
          row.sampleVariant,
        );
        expect(publicSample.content).toBe(p.content);
        expect(publicSample.answer).toBe(p.answer);
      }
      checkEquationAnswer(entry.rpmType, p.content, p.answer);
      expect(row.reason).toContain(
        p.answer.replace(/\$/g, "").replace(/\s+/g, " "),
      );
    }
  });
  for (const id of [
    "Q01",
    "Q02",
    "Q03",
    "Q04",
    "Q05",
    "Q06",
    "Q07",
    "Q08",
    "Q09",
  ]) {
    it(`${id} has reproducible, varied problems with independently verified answers`, () => {
      const entry = M1_TEXTBOOK_EQUATION.find((e) => e.rpmType === id)!;
      const seen = new Set<string>();
      const shapes = new Set<number>();
      for (let seed = 0; seed < 200; seed++) {
        const p = entry.handler(createRng(seed));
        expect(p).toEqual(entry.handler(createRng(seed)));
        seen.add(p.content);
        shapes.add(p.facts.mode!);
        expect(p.content + "\n" + p.solution).not.toMatch(
          /(?:^|[^\d.])(?:1|0)[xab](?![a-z])|\+[-+]|--|\$\s+(?:의|를|을|가|이 )|\\dfrac\{[^{}]*\}\{0\}/,
        );
        assertChooseAllAnswerCount(p.content, p.answer, entry.key);
        assertChoiceCount(p.content, entry.key);
        assertChoiceMarks(p.content, entry.key);
        checkEquationAnswer(id, p.content, p.answer);
        if (p.answer.match(/^[①-⑤]/))
          expect(CHOICE_MARKS).toContain(p.answer[0]);
      }
      expect(seen.size).toBeGreaterThan(120);
      if (id !== "Q08") expect(shapes.size).toBeGreaterThan(1);
    });
  }
});
