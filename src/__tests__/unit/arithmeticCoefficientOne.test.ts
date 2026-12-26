import { describe, expect, it } from "vitest";
import { arithmeticPromptForDisplay } from "@/lib/arithmetic-v2/presentation/text";
import {
  getArithmeticV2Definition,
  listArithmeticV2Types,
} from "@/lib/arithmetic-v2";

/** Owner found «y=1x» in 연산대장 (2026-10-16). A coefficient of ±1 before a
 * variable is never printed as a digit. Mixed numbers like 1\frac{1}{2} are
 * fine — the regex only matches a digit 1 directly before a letter.
 */
// No whitespace between the 1 and the letter: «1 t» and «1 m» are units.
const DIGIT_ONE_COEFFICIENT =
  /(^|[^\d.])[-−]?1\\?[a-z](?![a-z])|(^|[^\d.])[-−]?1\\(?:frac|sqrt)\{[^}]*\}\s*[a-z]/;

describe("no ±1 printed as a coefficient", () => {
  it("두 주사위의 115번은 발문과 답을 보존하고 수식에서만 계수 1을 생략한다", () => {
    const definition = getArithmeticV2Definition("ps-probability-two-dice");
    const original = definition.problemAt(115);
    const saved = structuredClone(original);
    expect(original.prompt).toMatchObject({ text: "a=1b", latex: "a=1b" });
    expect(arithmeticPromptForDisplay(original.prompt)).toEqual({
      ...saved.prompt,
      text: "a=b",
      latex: "a=b",
    });
    expect(original).toEqual(saved);
    expect(definition.verify(saved)).toBe(true);
  });

  it("across every type's domain (strided), prompt and answer", () => {
    const hits: string[] = [];
    for (const type of listArithmeticV2Types()) {
      const definition = getArithmeticV2Definition(type.id);
      const step = Math.max(1, Math.floor(definition.domainSize / 3000));
      for (let i = 0; i < definition.domainSize; i += step) {
        const candidate = definition.problemAt(i);
        const prompt = arithmeticPromptForDisplay(candidate.prompt);
        const { answer } = candidate;
        const texts =
          prompt.layout === "math"
            ? [prompt.text, prompt.latex, answer.text, answer.latex]
            : [answer.text, answer.latex];
        const bad = texts.find(
          (text) =>
            DIGIT_ONE_COEFFICIENT.test(text) &&
            !/1\\frac\{\d+\}\{\d+\}(?!\s*[a-z])/.test(text),
        );
        if (bad) {
          hits.push(`${type.id} #${i}: ${bad}`);
          break;
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
