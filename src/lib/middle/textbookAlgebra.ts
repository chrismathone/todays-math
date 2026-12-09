/** Exact coefficient vectors, constant term first. No existing generator uses this
 * module: adding T2 families must preserve every previously published seed. */
import {
  evaluate,
  q,
  texQ,
  type Expr,
  type Rational,
} from "./textbookArithmetic";

export type Polynomial = readonly Rational[];
const value = (v: Rational): Expr => ({ kind: "value", value: v });
const operation = (
  kind: "add" | "sub" | "mul" | "div",
  a: Rational,
  b: Rational,
) => evaluate({ kind, left: value(a), right: value(b) });
export const addQ = (a: Rational, b: Rational) => operation("add", a, b);
export const subQ = (a: Rational, b: Rational) => operation("sub", a, b);
export const mulQ = (a: Rational, b: Rational) => operation("mul", a, b);
export const divQ = (a: Rational, b: Rational) => operation("div", a, b);

function normalize(p: Polynomial): Rational[] {
  const out = p.map((v) => q(v.n, v.d));
  while (out.length > 1 && out.at(-1)!.n === 0) out.pop();
  return out.length ? out : [q(0)];
}
export function addPoly(a: Polynomial, b: Polynomial): Rational[] {
  return normalize(
    Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
      addQ(a[i] ?? q(0), b[i] ?? q(0)),
    ),
  );
}
export function scalePoly(p: Polynomial, factor: Rational): Rational[] {
  return normalize(p.map((coefficient) => mulQ(coefficient, factor)));
}
export function evaluatePoly(p: Polynomial, x: Rational): Rational {
  return p.reduceRight(
    (sum, coefficient) => addQ(mulQ(sum, x), coefficient),
    q(0),
  );
}
export function renderPoly(p: Polynomial, variable = "x"): string {
  if (!/^[a-z]$/.test(variable))
    throw new Error("문자는 영문 소문자 하나여야 합니다");
  const parts: string[] = [];
  normalize(p).forEach((v, power) => {
    if (!v.n) return;
    const symbol =
      power === 0 ? "" : power === 1 ? variable : `${variable}^{${power}}`;
    const magnitude =
      power && Math.abs(v.n) === v.d ? "" : texQ(q(Math.abs(v.n), v.d));
    parts.unshift(`${v.n < 0 ? "-" : "+"}${magnitude}${symbol}`);
  });
  return parts.join("").replace(/^\+/, "") || "0";
}
/** Reject identities, contradictions and higher degree equations. */
export function solveLinear(left: Polynomial, right: Polynomial): Rational {
  const delta = addPoly(left, scalePoly(right, q(-1)));
  if (delta.length !== 2 || !delta[1]!.n)
    throw new Error("해가 하나인 일차방정식이 아닙니다");
  return divQ(q(-delta[0]!.n, delta[0]!.d), delta[1]!);
}
