// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  sameExpression,
  sameMatrices,
  sameRange,
} from "@/lib/examStudy/families/reasoning/high/equivalence";

describe("다항식 · 분수 · 근호", () => {
  it.each([
    ["4x^2+9x+2", "(4x+1)(x+2)"],
    ["$2x(x-1)(x-2)$", "2x^3-6x^2+4x"],
    ["\\dfrac{2}{4}x", "\\frac{x}{2}"],
    ["-\\dfrac{1}{2}(x-1)", "\\dfrac{1-x}{2}"],
    ["\\sqrt{12}", "2\\sqrt{3}"],
    ["\\dfrac{1}{\\sqrt{2}}", "\\dfrac{\\sqrt{2}}{2}"],
    ["\\dfrac{1}{1+\\sqrt{2}}", "\\sqrt{2}-1"],
    ["(1+\\sqrt{3})^2", "4+2\\sqrt{3}"],
    ["\\sqrt{6}\\times\\sqrt{10}", "2\\sqrt{15}"],
    ["(x+1)^{2}-x^2", "2x+1"],
    ["x^{12}-1", "(x^6-1)(x^6+1)"],
    ["A(B+1)", "AB+A"],
  ])("%s = %s", (a, b) => expect(sameExpression(a, b)).toBe(true));
  it.each([
    ["4x^2+9x+2", "4x^2+9x-2"],
    ["\\sqrt{12}", "3\\sqrt{2}"],
    ["\\dfrac{1}{3}", "0"],
    ["x^2", "y^2"],
    // 소수로는 열다섯 자리까지 같은 두 수
    ["1000001\\sqrt{2}", "\\dfrac{1414214976583}{1000000}"],
  ])("%s ≠ %s", (a, b) => expect(sameExpression(a, b)).toBe(false));
  it.each([
    "",
    "x+",
    "\\dfrac{1}{x}",
    "\\dfrac{1}{0}",
    "0.5",
    "\\sin x",
    "x^{100}",
    "x^10",
  ])("읽지 못하는 표기는 같다고도 다르다고도 하지 않는다 %s", (bad) =>
    expect(() => sameExpression(bad, "1")).toThrow(),
  );
});

describe("범위와 빠진 점", () => {
  it.each([
    ["$-5\\le a<-4$ 또는 $7<a\\le 8$", "$8\\ge a>7$ 또는 $-4>a\\geq -5$"],
    ["$a<3$ 또는 $a>3$", "$a\\ne 3$"],
    ["$a\\le 1$ 또는 $a>1$", "모든 실수"],
    ["$1<a<2$ 또는 $a=2$", "$1<a\\le 2$"],
    ["$a>1$ 이고 $a<3$", "$1<a<3$"],
    ["$a>1$ 이고 $a\\ne 2$", "$1<a<2$ 또는 $a>2$"],
    ["$a>1$ 이고 $a<0$", "없다"],
    ["$a<\\sqrt{8}$", "$a<2\\sqrt{2}$"],
    ["$0<a<4$ 또는 $1<a<2$", "$0<a<4$"],
  ])("%s = %s", (a, b) => expect(sameRange(a, b, "a")).toBe(true));
  it.each([
    ["$1<a<2$", "$1\\le a<2$"],
    ["$a>1$", "$a>1$ 이고 $a\\ne 2$"],
    ["$a>1$", "$a<1$"],
    ["$a=2$", "$a\\ne 2$"],
    ["$a<\\sqrt{2}$", "$a<\\dfrac{7}{5}$"],
  ])("%s ≠ %s", (a, b) => expect(sameRange(a, b, "a")).toBe(false));
  it("다른 문자나 읽지 못하는 범위는 오류이다", () => {
    expect(() => sameRange("$x<1$", "$a<1$", "a")).toThrow();
    expect(() => sameRange("$a$", "$a<1$", "a")).toThrow();
  });
});

it("행렬 모음은 차례와 표기를 보지 않고 빠진 해와 더한 해를 가린다", () => {
  const E2 = "\\begin{pmatrix}2&0\\\\0&2\\end{pmatrix}";
  const M = "\\begin{pmatrix}\\dfrac{2}{4}&1\\\\0&3\\end{pmatrix}";
  const N = "\\begin{pmatrix}\\dfrac{1}{2}&1\\\\0&3\\end{pmatrix}";
  expect(sameMatrices(["2E", M], [N, E2])).toBe(true);
  expect(sameMatrices(["-E", "O"], ["O", "-E", "-E"])).toBe(true);
  expect(sameMatrices(["2E", M], [E2])).toBe(false);
  expect(sameMatrices(["2E"], ["-2E"])).toBe(false);
  expect(() => sameMatrices(["A"], ["E"])).toThrow();
});
