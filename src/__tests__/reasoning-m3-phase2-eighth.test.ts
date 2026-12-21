// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bank as m1 } from "@/lib/concept-blank/bank/m1";
import { bank as m2 } from "@/lib/concept-blank/bank/m2";
import { bank as m3 } from "@/lib/concept-blank/bank/m3";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2EighthFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Eighth";
import { m3WrittenPhase2EighthTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Eighth/targets";
import { polynomial } from "@/lib/examStudy/reinforcementMath";

function numbers(text: string, pattern: RegExp) {
  const match = pattern.exec(text);
  if (!match) throw Error(`Cannot read the displayed expression: ${text}`);
  return match.slice(1).map(Number);
}

function mathSpans(text: string) {
  return [...text.matchAll(/\$([^$]+)\$/g)].map((match) => match[1]);
}

function fractionParts(text: string) {
  return numbers(text, /^\\frac\{(\d+)\}\{(\d+)\}$/);
}

const checks: Record<string, (content: string, answer: string) => void> = {
  "reasoning-m3-medium-quadratic-two-stage-squares"(content, answer) {
    const [shift, subtract, add, final] = mathSpans(content).map(Number);
    const candidates = mathSpans(answer)[0].split(",").map(Number);
    for (const candidate of candidates) {
      const intermediate = (candidate - shift) ** 2 - subtract;
      expect((intermediate + add) ** 2).toBe(final);
    }
    // Each allowable squared distance contributes exactly two values,
    // except zero, which contributes one, and a negative value gives none.
    const distances = [-Math.sqrt(final), Math.sqrt(final)].map(
      (value) => value - add + subtract,
    );
    const count = distances.reduce(
      (total, distance) => total + (distance > 0 ? 2 : Number(distance === 0)),
      0,
    );
    expect(new Set(candidates).size).toBe(count);
    expect(candidates).toEqual([...new Set(candidates)].sort((a, b) => a - b));
  },
  "reasoning-m3-medium-quadratic-positive-root-order"(content, answer) {
    const [first, , second] = mathSpans(content);
    const [u, v, order] = mathSpans(answer);
    const approximate = [first, second].map((equation, index) => {
      const [c, b, a] = polynomial(equation.split("=")[0]).map(
        ({ n, d }) => n / d,
      );
      const [constant, radicand, denominator] = numbers(
        index === 0 ? u : v,
        /^[uv]=\\frac\{(-?\d+)\+\\sqrt\{(\d+)\}\}\{(\d+)\}$/,
      );
      // Check exact substitution after multiplying by the displayed denominator squared.
      expect(
        a * (constant ** 2 + radicand) +
          b * denominator * constant +
          c * denominator ** 2,
      ).toBe(0);
      expect(2 * a * constant + b * denominator).toBe(0);
      expect(radicand).toBeGreaterThan(constant ** 2);
      expect(denominator).toBeGreaterThan(0);

      // Independently bracket the unique positive zero by bisection.
      let lower = 0;
      let upper = 100;
      for (let i = 0; i < 40; i++) {
        const mid = (lower + upper) / 2;
        if ((a * mid + b) * mid + c < 0) lower = mid;
        else upper = mid;
      }
      expect((constant + Math.sqrt(radicand)) / denominator).toBeCloseTo(
        lower,
        8,
      );
      return lower;
    });
    expect(Math.abs(approximate[0] - approximate[1])).toBeGreaterThan(0.01);
    expect(order).toBe(approximate[0] < approximate[1] ? "u<v" : "u>v");
  },
  "reasoning-m3-medium-application-salt-transfer"(content, answer) {
    const given = mathSpans(content);
    const water = numbers(given[1], /^(\d+)\\,\\mathrm\{g\}$/)[0];
    const brine = numbers(given[3], /^(\d+)\\,\\mathrm\{g\}$/)[0];
    const [n, d] = fractionParts(given.at(-1)!);
    const mass = numbers(mathSpans(answer)[0], /^(\d+)\\,\\mathrm\{g\}$/)[0];

    // Start with a 10% brine. Account separately for plain water and salt.
    const aWaterBeforeReturn = water - mass;
    const bWaterBeforeReturn = (9 * brine) / 10 + mass;
    const bSaltBeforeReturn = brine / 10;
    const returnFraction =
      (2 * mass) / (bWaterBeforeReturn + bSaltBeforeReturn);
    const aSalt = bSaltBeforeReturn * returnFraction;
    const aWater = aWaterBeforeReturn + bWaterBeforeReturn * returnFraction;
    expect(aWaterBeforeReturn).toBeGreaterThanOrEqual(0);
    expect(returnFraction).toBeLessThanOrEqual(1);
    expect(mass).toBeGreaterThan(0);
    expect((10 * aSalt) / (aWater + aSalt)).toBeCloseTo(n / d, 12);

    // Find every real candidate by solving the concentration equation numerically.
    const sum = (2 * brine * d) / n - brine - water;
    const delta = sum ** 2 - 4 * water * brine;
    const feasible = [
      (sum - Math.sqrt(delta)) / 2,
      (sum + Math.sqrt(delta)) / 2,
    ].filter((x) => x > 0 && x <= water && 2 * x <= brine + x);
    expect([...new Set(feasible)]).toEqual([mass]);
  },
  "reasoning-m3-medium-application-card-probability-difference"(
    content,
    answer,
  ) {
    const [totalText, minimumText, difference] = mathSpans(content);
    const total = Number(totalText);
    const [n, d] = fractionParts(difference);
    const counts = [];
    for (let red = 0; red <= total - Number(minimumText); red++) {
      const blue = total - red;
      // Use a probability tree with conditional second draws given the first color.
      const redThenBlue = (red / total) * (blue / (total - 1));
      const blueThenRed = (blue / total) * (red / (total - 1));
      const redThenRed = (red / total) * ((red - 1) / (total - 1));
      if (Math.abs(redThenBlue + blueThenRed - redThenRed - n / d) < 1e-12)
        counts.push(red);
    }
    expect(mathSpans(answer)[0].split(",").map(Number)).toEqual(counts);
  },
};

describe.each(m3WrittenPhase2EighthFamilies)("$id", (author) => {
  const family = createReasoningFamily(author);

  it("links the exact lesson and valid earlier prerequisites", () => {
    const targets = m3WrittenPhase2EighthTargets[author.id];
    expect(targets.length).toBeGreaterThan(0);
    for (const id of targets) {
      expect(
        m3.concepts
          .find((concept) => concept.id === id)
          ?.section.split("::")
          .at(-1),
      ).toBe(author.section);
    }
    for (const id of author.prerequisites ?? []) {
      expect(id.slice(0, 8) < targets[0].slice(0, 8)).toBe(true);
      expect(
        [m1, m2, m3].some(({ concepts }) =>
          concepts.some((concept) => concept.id === id),
        ),
      ).toBe(true);
    }
    expect(family.directSelectionOnly).toBe(true);
  });

  it("solves every printed case and strictly renders the native partial rubric", () => {
    if (family.paramDomain.kind !== "finite")
      throw Error("Expected a finite domain");
    const size =
      author.id === "reasoning-m3-medium-application-salt-transfer" ? 12 : 8;
    expect(family.paramDomain.size).toBe(size);
    const prompts = new Set<string>();
    for (const [index, parameters] of family.paramDomain
      .enumerate()
      .entries()) {
      const draft = family.generate(0, index);
      expect(draft.parameters).toEqual(parameters);
      expect(draft.figureSpec).toBeNull();
      expect(family.verify(draft)).toMatchObject({ valid: true });
      checks[author.id](draft.content, draft.answer);
      prompts.add(draft.content);
      expect(() =>
        author.solve(draft.content + " 조건 추가", undefined),
      ).toThrow();
      const rubric = draft.rubric;
      if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
      expect(
        rubric.criteria.filter((row) => row.role === "method"),
      ).toHaveLength(3);
      const displayed = [draft.content, draft.answer, draft.solution ?? ""];
      for (const row of rubric.criteria) {
        displayed.push(row.expected, ...row.alternatives, ...row.errors);
        if (row.role === "method")
          expect(row.scoring?.partial[0]?.points).toBe(1);
        for (const partial of row.scoring?.partial ?? [])
          displayed.push(partial.condition);
      }
      for (const text of displayed) {
        for (const expression of mathSpans(text))
          katex.renderToString(expression, {
            strict: "error",
            throwOnError: true,
          });
      }
    }
    expect(prompts.size).toBe(size);
  });
});
