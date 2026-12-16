// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bank as m1 } from "@/lib/concept-blank/bank/m1";
import { bank as m2 } from "@/lib/concept-blank/bank/m2";
import { bank } from "@/lib/concept-blank/bank/m3";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2FifthFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Fifth";
import { m3WrittenPhase2FifthTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Fifth/targets";
import { polynomial } from "@/lib/examStudy/reinforcementMath";

function integers(text: string, pattern: RegExp) {
  const match = pattern.exec(text);
  if (!match) throw Error(`Printed values cannot be read: ${text}`);
  return match.slice(1).map(Number);
}

function expressions(text: string) {
  return [...text.matchAll(/\$([^$]+)\$/g)].map((match) => match[1]);
}

function equation(text: string) {
  const formula = expressions(text).find((part) => part.startsWith("y="));
  if (!formula) throw Error("The answer needs an equation");
  return polynomial(formula.slice(2)).map(({ n, d }) => n / d);
}

function evaluate(coefficients: readonly number[], x: number) {
  return coefficients.reduceRight(
    (value, coefficient) => value * x + coefficient,
    0,
  );
}

type IndependentCheck = (question: string, answer: string) => void;

const checks: Record<string, IndependentCheck> = {
  "reasoning-m3-lower-application-capped-ticket-discount"(question, answer) {
    const [price, cap, , setDiscount, total] =
      expressions(question).map(Number);
    expect(price - setDiscount).toBeGreaterThan(0);
    const orders = [];
    for (let count = 1; count <= total; count++) {
      const discount = count > cap ? setDiscount : count;
      if (price * count - discount * count === total) orders.push(count);
    }
    expect(expressions(answer)[0].split(",").map(Number)).toEqual(orders);
  },
  "reasoning-m3-lower-application-diagonal-tile-count"(question, answer) {
    const [remaining] = expressions(question).map(Number);
    const solutions = [];
    // Beyond this bound, even coloring two tiles per row leaves too many.
    for (let size = 3; size <= remaining + 2; size++) {
      let colored = 0;
      for (let row = 1; row <= size; row++) {
        for (let column = 1; column <= size; column++) {
          if (row === column || row + column === size + 1) colored++;
        }
      }
      if (size ** 2 - colored === remaining) solutions.push([size, colored]);
    }
    expect([expressions(answer).map(Number)]).toEqual(solutions);
  },
  "reasoning-m3-lower-graph-reflection-order"(question, answer) {
    const [a] = integers(question, /y=(\d+)\(x-p\)/);
    const [lift, firstX, firstY, secondX, secondY] = integers(
      question,
      /위로 \$(\d+)\$만큼.*\$\((-?\d+),(-?\d+)\)\$.*\$\((-?\d+),(-?\d+)\)\$/,
    );
    const [shift] = integers(answer, /\$d=(-?\d+)\$/);
    const coefficients = equation(answer);
    expect(coefficients[2]).toBe(a);
    for (const x of [-9, -2, 0, 3, 11]) {
      // Undo the reported operations on an arbitrary result point.
      expect(evaluate(coefficients, shift - x) + lift).toBe(
        a * (x - firstX) ** 2 + firstY,
      );
      expect(evaluate(coefficients, -x - shift) + lift).toBe(
        a * (x - secondX) ** 2 + secondY,
      );
    }
    expect(answer.endsWith("일치한다.")).toBe(firstX === secondX);
  },
  "reasoning-m3-lower-graph-opposite-parabola-midpoints"(question, answer) {
    const [first, second, , gapText, , , levelText] = expressions(question);
    const f = polynomial(first.split("=")[1]).map(({ n, d }) => n / d);
    const g = polynomial(second.split("=")[1]).map(({ n, d }) => n / d);
    const gap = Number(gapText);
    const level = Number(levelText.split("=")[1]);
    const line = equation(answer);
    expect(line.length).toBeLessThanOrEqual(2);
    for (const t of [-5, -2, 0, 7, 12]) {
      expect(evaluate(line, (t + (t + gap)) / 2)).toBe(
        (evaluate(f, t) + evaluate(g, t + gap)) / 2,
      );
    }
    if (line.length === 1) {
      expect(answer.includes("모든 점이 찍힌다")).toBe(line[0] === level);
      expect(answer.includes("찍히는 점은 없다")).toBe(line[0] !== level);
    } else {
      const [point] = expressions(answer).filter((part) =>
        part.startsWith("("),
      );
      const [x, y] = point
        .slice(1, -1)
        .split(",")
        .map((value) => polynomial(value)[0]);
      expect(y.n / y.d).toBe(level);
      expect(evaluate(line, x.n / x.d)).toBeCloseTo(level, 10);
    }
  },
  "reasoning-m3-lower-general-quadratic-crossing-before-axis"(
    question,
    answer,
  ) {
    const [f, g] = expressions(question);
    const coefficients = polynomial(f.split("=")[1]).map(({ n, d }) => n / d);
    const [c, b, a] = coefficients;
    const [otherA, otherC] = integers(g, /g\(x\)=(\d+)x\^2\+kx\+(\d+)/);
    expect(otherC).toBe(c);
    const axis = -b / (2 * a);
    expect(evaluate(coefficients, axis - 2)).toBe(
      evaluate(coefficients, axis + 2),
    );
    const [lo, hi] = integers(answer, /\$(-?\d+)<k<(-?\d+)\$/);
    // At every nonzero x, the coefficient k that makes g meet f is
    // (f(x)-g(x) at k=0) divided by x. It is affine in x.
    for (const x of [-1, 0.25, axis / 2, axis, axis + 0.5]) {
      const k =
        (evaluate(coefficients, x) - evaluate([otherC, 0, otherA], x)) / x;
      expect(lo < k && k < hi).toBe(x > 0 && x < axis);
    }
    expect([lo, hi]).toEqual(
      [
        b,
        (evaluate(coefficients, axis) - evaluate([otherC, 0, otherA], axis)) /
          axis,
      ].sort((x, y) => x - y),
    );
  },
  "reasoning-m3-lower-general-quadratic-preserved-intercept"(question, answer) {
    const [original, , shift, , nextConstant] = expressions(question);
    const before = polynomial(original.slice(2)).map(({ n, d }) => n / d);
    const [, kept, , moved] = expressions(answer).map(Number);
    const after = equation(answer);
    expect(after[0]).toBe(Number(nextConstant));
    expect(after[2]).toBe(before[2]);
    expect(evaluate(before, kept)).toBe(0);
    expect(evaluate(before, moved)).not.toBe(0);
    expect(evaluate(after, kept)).toBe(0);
    expect(evaluate(after, moved)).toBe(0);
    expect(moved).not.toBe(kept);
    const nextAxis = -before[1] / (2 * before[2]) + Number(shift);
    expect(evaluate(after, nextAxis - 1)).toBe(evaluate(after, nextAxis + 1));
  },
};

describe.each(m3WrittenPhase2FifthFamilies)("$id", (author) => {
  const family = createReasoningFamily(author);

  it("keeps the target concepts in the exact lesson and uses earlier prerequisites", () => {
    const targets = m3WrittenPhase2FifthTargets[author.id];
    expect(targets.length).toBeGreaterThan(0);
    for (const id of targets) {
      expect(
        bank.concepts
          .find((concept) => concept.id === id)
          ?.section.split("::")
          .at(-1),
      ).toBe(author.section);
    }
    for (const id of author.prerequisites ?? []) {
      expect(id < targets[0]).toBe(true);
      expect(
        [m1, m2, bank].some(({ concepts }) =>
          concepts.some((concept) => concept.id === id),
        ),
      ).toBe(true);
    }
    expect(family.directSelectionOnly).toBe(true);
  });

  it("solves each printed variant independently and renders its complete rubric", () => {
    expect(family.paramDomain.kind).toBe("finite");
    if (family.paramDomain.kind !== "finite")
      throw Error("Expected a finite domain");
    expect(family.paramDomain.size).toBe(8);
    for (const [index, parameters] of family.paramDomain
      .enumerate()
      .entries()) {
      const draft = family.generate(0, index);
      expect(draft.parameters).toEqual(parameters);
      expect(family.verify(draft)).toMatchObject({ valid: true });
      checks[author.id](draft.content, draft.answer);
      expect(draft.solution?.split("\n")).toHaveLength(5);
      const rubric = draft.rubric;
      if (rubric?.revision !== 2) throw Error("Expected a revision 2 rubric");
      const displayed = [draft.content, draft.answer, draft.solution ?? ""];
      for (const row of rubric.criteria) {
        displayed.push(row.expected, ...row.alternatives, ...row.errors);
        if (row.role === "method")
          expect(row.scoring?.partial[0]?.points).toBe(1);
        for (const partial of row.scoring?.partial ?? [])
          displayed.push(partial.condition);
      }
      for (const part of displayed) {
        for (const expression of expressions(part)) {
          expect(() =>
            katex.renderToString(expression, {
              strict: "error",
              throwOnError: true,
            }),
          ).not.toThrow();
        }
      }
    }
  });
});
