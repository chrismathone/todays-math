import { expect } from "vitest";
import {
  evalTex,
  sameFrac,
  fracText,
  type Env,
  type Frac,
} from "@/lib/middle/judge/texArith";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";

// Only the printed prompt and answer enter this reader. Exact differences at
// 0 and 1 recover affine coefficients, including dependence on a parameter.
const I = (n: number): Frac => ({ n: BigInt(n), d: BigInt(1) });
const zero = I(0),
  one = I(1);
const sub = (l: Frac, r: Frac): Frac => ({
  n: l.n * r.d - r.n * l.d,
  d: l.d * r.d,
});
const mul = (l: Frac, r: Frac): Frac => ({ n: l.n * r.n, d: l.d * r.d });
function div(l: Frac, r: Frac): Frac {
  if (!r.n) throw Error("Singular printed equation");
  return { n: l.n * r.d, d: l.d * r.n };
}
const math = (s: string) => [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);
function value(s: string, env: Env = {}): Frac {
  const normalized = s
    .replace(/\\left|\\right/g, "")
    .replace(/\d+\.\d+/g, (m) => {
      const [w, f] = m.split(".");
      return "\\dfrac{" + w + f + "}{" + 10 ** f!.length + "}";
    })
    .replace(/([xab\d})])(?=[xab(])/g, "$1\\times");
  const result = evalTex(normalized, env);
  if (!result) throw Error("Unreadable printed expression " + s);
  return result;
}
function residual(eq: string, env: Env) {
  const [l, r, ...rest] = eq.split("=");
  if (!l || !r || rest.length) throw Error("Expected two sides " + eq);
  return sub(value(l, env), value(r, env));
}
function root(eq: string, variable: string, env: Env = {}): Frac {
  const at = (v: Frac) => residual(eq, { ...env, [variable]: v });
  const solution = div(sub(zero, at(zero)), sub(at(one), at(zero)));
  expect(at(solution).n).toBe(BigInt(0));
  return solution;
}
function small(v: Frac) {
  const [n, d = "1"] = fracText(v).split("/");
  expect(Math.abs(Number(n))).toBeLessThanOrEqual(160);
  expect(Number(d)).toBeLessThanOrEqual(30);
}
function canonical(v: Frac) {
  const [n, d] = fracText(v).split("/");
  return d
    ? (n!.startsWith("-") ? "-" : "") +
        "\\dfrac{" +
        n!.replace("-", "") +
        "}{" +
        d +
        "}"
    : n!;
}
function expectPair(a: Frac, b: Frac, answer: string) {
  small(a);
  small(b);
  expect(math(answer)).toEqual(["a=" + canonical(a), "b=" + canonical(b)]);
}
function expectNumber(v: Frac, answer: string, prefix = "") {
  small(v);
  expect(math(answer)).toEqual([prefix + canonical(v)]);
}
function idParameters(eq: string, stem: string, answer: string) {
  const two = eq.includes("b");
  const row = (x: Frac) => {
    const f = (a: Frac, b: Frac) => residual(eq, { x, a, b });
    const c = f(zero, zero);
    return {
      u: sub(f(one, zero), c),
      v: sub(f(zero, one), c),
      k: sub(zero, c),
    };
  };
  const p = row(zero),
    r = row(one);
  const det = sub(mul(p.u, r.v), mul(r.u, p.v));
  const a = two
    ? div(sub(mul(p.k, r.v), mul(r.k, p.v)), det)
    : p.u.n
      ? div(p.k, p.u)
      : div(r.k, r.u);
  const b = two ? div(sub(mul(p.u, r.k), mul(r.u, p.k)), det) : zero;
  for (const x of [-9, 0, 1, 7])
    expect(residual(eq, { a, b, x: I(x) }).n).toBe(BigInt(0));
  if (stem.includes("각각")) return expectPair(a, b, answer);
  const goal = math(stem).at(-1)!;
  expectNumber(value(goal, { a, b }), answer);
}
function inverse(eqs: string[], stem: string, answer: string) {
  const given = stem.match(/\$x=([^$]+)\$/);
  const base = given ? value(given[1]!) : root(eqs[0]!, "x");
  const factor = Number(stem.match(/\$(\d+)\$배/)?.[1] ?? 1);
  const x = mul(base, I(factor));
  const constraint = eqs[given ? 0 : 1]!;
  const a = root(constraint, "a", { x });
  expect(sameFrac(root(constraint, "x", { a }), x)).toBe(true);
  if (stem.includes("둘째 방정식의 해를"))
    return expectNumber(root(eqs[1]!, "x", { a }), answer, "x=");
  if (stem.includes("각각"))
    return expectPair(a, root(eqs[1]!, "x", { a }), answer);
  return expectNumber(stem.includes("$b-a$") ? sub(base, a) : a, answer);
}
function selection(expected: boolean[], answer: string, stem: string) {
  if (stem.includes("개수"))
    return expect(answer).toBe("$" + expected.filter(Boolean).length + "$개");
  if (stem.includes("○"))
    return expect(answer.split("\n")).toEqual(
      expected.map((b, i) => "(" + (i + 1) + ") " + (b ? "○" : "×")),
    );
  expect(answer).toBe(CHOICE_MARKS.filter((_, i) => expected[i]).join(", "));
}
function isIdentity(eq: string) {
  // Every choice is at most quadratic in x and y. A 3-by-3 grid
  // determines the zero polynomial even when the two sides share an x² term.
  if (!eq.includes("=")) return false;
  return [-1, 0, 1].every((x) =>
    [-1, 0, 1].every((y) => residual(eq, { x: I(x), y: I(y) }).n === BigInt(0)),
  );
}
function isLinear(eq: string) {
  if (!eq.includes("=")) return false;
  const dif = (x: number) => residual(eq, { x: I(x) });
  const slope = sub(dif(1), dif(0));
  return !!slope.n && sameFrac(slope, sub(dif(0), dif(-1)));
}
export function checkEquationAnswer(
  id: string,
  content: string,
  answer: string,
) {
  const [stem, ...lines] = content.split("\n");
  const exprs = lines.map((l) => math(l)[0]!);
  if (id === "Q01") return idParameters(exprs[0]!, stem!, answer);
  if (id === "Q02") return inverse(exprs, stem!, answer);
  if (id === "Q03")
    return selection(
      exprs.map((eq) =>
        stem!.includes("항등식")
          ? isIdentity(eq)
          : stem!.includes("일차방정식")
            ? isLinear(eq)
            : eq.includes("="),
      ),
      answer,
      stem!,
    );
  if (id === "Q04") {
    if (stem!.includes("서로 같은")) {
      const roots = exprs.map((s) => root(s, "x"));
      const yes = roots.map((r, i) =>
        roots.some((other, j) => i !== j && sameFrac(r, other)),
      );
      expect(yes.filter(Boolean)).toHaveLength(2);
      return selection(yes, answer, stem!);
    }
    const common = stem!.match(/\$x=([^$]+)\$/)?.[1];
    const yes = lines.map((l) => {
      const [eq, perItem] = math(l);
      const x = value(common ?? perItem!);
      return sameFrac(root(eq!, "x"), x);
    });
    return selection(yes, answer, stem!);
  }
  if (id === "Q05") {
    const shared = math(stem!).find((m) => m.includes("="));
    const yes = lines.map((l) => {
      const eq = math(l),
        premise = shared ?? eq[0]!,
        claim = eq.at(-1)!;
      return [-5, 0, 3].every((k) => {
        const b = I(k),
          a = root(premise, "a", { b });
        return residual(claim, { a, b }).n === BigInt(0);
      });
    });
    return selection(yes, answer, stem!);
  }
  if (id === "Q06") {
    const eq = exprs[0]!;
    if (lines.length > 1) {
      const yes = exprs.slice(1).map((t) => {
        const r = root(eq, "x", { a: value(t) });
        return r.n * r.d > BigInt(0);
      });
      expect(yes.filter(Boolean)).toHaveLength(1);
      return selection(yes, answer, stem!);
    }
    // The printed solution x(a) decreases strictly; after the first
    // nonpositive root no further natural parameter can work.
    const x = (a: number) => root(eq, "x", { a: I(a) });
    expect(sub(x(1), x(0)).n * sub(x(1), x(0)).d).toBeLessThan(BigInt(0));
    let count = 0,
      a = 1;
    for (; a <= 300; a++) {
      const r = x(a);
      if (r.n * r.d <= BigInt(0)) break;
      if (r.n % r.d === BigInt(0)) count++;
    }
    expect(a).toBeLessThanOrEqual(300);
    expect(answer).toBe("$" + count + "$개");
    return;
  }
  if (id === "Q07") {
    if (!exprs[0]!.includes(":"))
      return expectNumber(root(exprs[0]!, "x"), answer, "x=");
    const [left, right] = exprs[0]!.split("=");
    const [l, m] = left!.split(":"),
      [r, n] = right!.split(":");
    const product = (a: string, b: string) => "(" + a + ")(" + b + ")";
    const x = root(product(l!, n!) + "=" + product(r!, m!), "x");
    for (const denominator of [m, n])
      expect(value(denominator!, { x }).n).not.toBe(BigInt(0));
    if (stem!.includes("$b-a$")) {
      const [num, den] = fracText(x).split("/");
      expect(den).toBeDefined();
      return expectNumber(sub(I(Number(den)), I(Number(num))), answer);
    }
    return expectNumber(x, answer, "x=");
  }
  if (id === "Q09") {
    const roots = exprs.map((s) => root(s, "x"));
    const changes = roots
      .slice(1)
      .flatMap((v, i) => (sameFrac(roots[i]!, v) ? [] : [i + 1]));
    expect(changes).toHaveLength(1);
    expect(answer).toBe(
      "(" + changes[0] + "), $x=" + canonical(roots[0]!) + "$",
    );
    return;
  }
  // Monthly payments are checked by reconstructing the original price
  // from the printed payment, months, coupon rate and redeemed credit.
  const [price, credit, rate, months] = math(content).map((v) =>
    Number(v.replace("\\%", "")),
  );
  const payment = Number(math(answer)[0]);
  expect(payment).toBeGreaterThan(0);
  expect(BigInt(payment) * BigInt(months!) * BigInt(100)).toBe(
    BigInt(price! - credit!) * BigInt(100 - rate!),
  );
  expect(answer).toBe("$" + payment + "$원");
}

export function checkLegacyEquationSample(
  id: string,
  content: string,
  answer: string,
) {
  const expressions = math(content);
  const equations = expressions.filter((s) => s.includes("="));
  if (id === "05" || id === "31")
    return idParameters(equations[0]!, id === "05" ? "$a+b$" : "$a$", answer);
  if (id === "10") return expectNumber(root(equations[0]!, "x"), answer, "x=");
  const given = id === "15";
  const x = given ? value(equations[1]!.slice(2)) : root(equations[0]!, "x");
  const condition = equations[given ? 0 : 1]!;
  const name = condition.includes("b") ? "b" : "a";
  const a = root(condition, name, { x });
  expect(sameFrac(root(condition, "x", { [name]: a }), x)).toBe(true);
  expectNumber(a, answer);
}
