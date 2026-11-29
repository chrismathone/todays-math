import { describe, expect, it } from "vitest";
import { q } from "@/lib/middle/textbookArithmetic";
import {
  addQ,
  subQ,
  mulQ,
  divQ,
  addPoly,
  scalePoly,
  evaluatePoly,
  renderPoly,
  solveLinear,
} from "@/lib/middle/textbookAlgebra";

describe("textbook rational coefficient vectors", () => {
  it("reduces exact rational operations and refuses zero division", () => {
    expect(addQ(q(1, 3), q(1, 6))).toEqual(q(1, 2));
    expect(subQ(q(-1, 2), q(3, 4))).toEqual(q(-5, 4));
    expect(mulQ(q(-6, 5), q(5, 9))).toEqual(q(-2, 3));
    expect(divQ(q(2, 3), q(-4, 5))).toEqual(q(-5, 6));
    expect(() => divQ(q(1), q(0))).toThrow();
  });
  it("combines coefficients without mutating inputs and renders normalized notation", () => {
    const p = [q(3), q(-1), q(1)];
    expect(renderPoly(p)).toBe("x^{2}-x+3");
    expect(renderPoly(addPoly(p, [q(-3), q(1), q(-1)]))).toBe("0");
    expect(renderPoly(scalePoly(p, q(-1, 2)), "a")).toBe(
      "-\\dfrac{1}{2}a^{2}+\\dfrac{1}{2}a-\\dfrac{3}{2}",
    );
    expect(p).toEqual([q(3), q(-1), q(1)]);
    expect(renderPoly([q(0), q(1)], "b")).toBe("b");
  });
  it("evaluates negative fractional substitutions independently checked by cross multiplication", () => {
    for (let n = -8; n <= 8; n++) {
      const value = evaluatePoly([q(3, 2), q(-2, 3), q(1, 4)], q(n, 5));
      // 3/2 - 2n/15 + n²/100 = (450 - 40n + 3n²)/300.
      expect(BigInt(value.n) * BigInt(300)).toBe(
        BigInt(450 - 40 * n + 3 * n * n) * BigInt(value.d),
      );
    }
  });
  it("solves only unique linear equations, including cancellation of equal higher terms", () => {
    expect(solveLinear([q(2), q(3, 2)], [q(-1), q(1, 2)])).toEqual(q(-3));
    expect(solveLinear([q(2), q(3), q(4)], [q(8), q(1), q(4)])).toEqual(q(3));
    expect(() => solveLinear([q(1)], [q(1)])).toThrow();
    expect(() => solveLinear([q(1)], [q(2)])).toThrow();
    expect(() => solveLinear([q(1), q(0), q(1)], [q(0)])).toThrow();
  });
});
