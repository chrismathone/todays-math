import { fracText } from "@/lib/middle/judge/texArith";
import { rat, type Rat } from "@/lib/stepwise/rational";

import {
  compactTwinMath,
  gcd,
  ratKey,
  readTwinScalar,
  singleTwinAnswer,
  type VerifiedTwinTask,
} from "./retryTwinMath";

// A monomial is indexed by 4 * degree(x) + degree(y). All registered
// products have total degree <= 3, so multiplication just adds these indices.
type Polynomial = Map<number, number>;
const X = 4;
const Y = 1;
const X2 = 8;
const XY = 5;
const Y2 = 2;

const FACTOR_FRAME = /^(?:다음)?식을인수분해하시오@$/u;
const QUADRATIC_FRAME =
  /^(?:다음이차방정식을푸시오@|이차방정식@[을를](?:(근의공식을이용하여|완전제곱식을이용하여))?푸시오)$/u;
const EXTREME_FRAME = /^이차방정식@의두근중(큰|작은)근을구하시오$/u;

function monomial(text: string, scale: number): [number, number] | null {
  const match =
    /^([+-]?)(\d{1,4}(?:\.\d{1,3})?)?(x(?:\^([23]))?)?(y(?:\^([23]))?)?$/.exec(
      text,
    );
  if (!match) return null;
  const [, sign, coefficient, x, xPower, y, yPower] = match;
  if (!coefficient && !x && !y) return null;
  const xd = x ? Number(xPower ?? 1) : 0;
  const yd = y ? Number(yPower ?? 1) : 0;
  const [whole, fraction = ""] = (coefficient ?? "1").split(".");
  const value = Number(whole + fraction) * (scale / 10 ** fraction.length);
  if (xd + yd > 3 || !Number.isInteger(value) || (!value && (x || y)))
    return null;
  return [xd * X + yd, sign === "-" ? -value : value];
}

function expanded(text: string, scale = 1): Polynomial | null {
  const terms = text.match(/[+-]?[^+-]+/g);
  if (!terms || terms.length > 6 || terms.join("") !== text) return null;
  const result: Polynomial = new Map();
  for (const term of terms) {
    const entry = monomial(term, scale);
    if (!entry || result.has(entry[0]) || (!entry[1] && terms.length > 1))
      return null;
    result.set(...entry);
  }
  return result;
}

function multiply(a: Polynomial, b: Polynomial): Polynomial {
  const product: Polynomial = new Map();
  for (const [i, n] of a) {
    for (const [j, m] of b)
      product.set(i + j, (product.get(i + j) ?? 0) + n * m);
  }
  return product;
}

function sum(a: Polynomial, b: Polynomial, sign = 1): Polynomial {
  const result = new Map(a);
  for (const [i, n] of b) result.set(i, (result.get(i) ?? 0) + sign * n);
  return result;
}

/** Read a polynomial in the same printed affine quantity U = x + k.
 * A backreference ensures the linear and squared terms use the same U. */
function shiftedQuadratic(text: string) {
  const match =
    /^([+-]?\d{0,4})\((x[+-][1-9]\d{0,2})\)\^2(?:([+-]\d{0,4})\(\2\))?([+-]\d{1,4})?$/.exec(
      text,
    );
  if (!match) return null;
  const [, lead, group, middle, constant] = match;
  const integer = (value: string) =>
    Number(value === "-" ? "-1" : value === "+" || value === "" ? "1" : value);
  const a = integer(lead);
  const b = middle === undefined ? 0 : integer(middle);
  const c = Number(constant ?? 0);
  if (!a || (middle !== undefined && !b) || (constant !== undefined && !c))
    return null;
  const k = Number(group.slice(1));
  return {
    a,
    b,
    c,
    polynomial: new Map([
      [X2, a],
      [X, 2 * a * k + b],
      [0, a * k * k + b * k + c],
    ]),
  };
}

function entries(poly: Polynomial): [number, number][] {
  return [...poly].filter(([, n]) => n !== 0).sort(([a], [b]) => b - a);
}

function polynomialKey(poly: Polynomial): string {
  return JSON.stringify(entries(poly));
}

function factoringIdentity(poly: Polynomial): string {
  const key = polynomialKey(poly);
  const swapped = polynomialKey(
    new Map([...poly].map(([i, n]) => [(i % X) * X + Math.floor(i / X), n])),
  );
  return key < swapped ? key : swapped;
}

function contentOf(poly: Polynomial): number {
  return entries(poly).reduce((common, [, n]) => gcd(common, n), 0);
}

function product(
  text: string,
): { polynomial: Polynomial; factors: Polynomial[] } | null {
  const match = /^([^()]*)(\([^()]+\))(?:(\([^()]+\))|(\^2))?$/.exec(text);
  if (!match) return null;
  const prefix =
    match[1] === "-" ? ([0, -1] as const) : monomial(match[1] || "1", 1);
  if (!prefix || !prefix[1]) return null;
  const first = expanded(match[2].slice(1, -1));
  const second = match[3]
    ? expanded(match[3].slice(1, -1))
    : match[4]
      ? first
      : null;
  const factors = second ? [first, second] : [first];
  if (
    (match[3] && !second) ||
    factors.some(
      (factor) =>
        !factor ||
        [...factor.keys()].some((i) => i !== X && i !== Y && i !== 0) ||
        !(factor.get(X) || factor.get(Y)),
    )
  )
    return null;
  const [degree] = prefix;
  if (Math.floor(degree / X) + (degree % X) + factors.length > 3) return null;
  const linear = factors as Polynomial[];
  return {
    factors: linear,
    polynomial: linear.reduce(multiply, new Map([prefix])),
  };
}

function stripped(poly: Polynomial) {
  const terms = entries(poly);
  const x = Math.min(...terms.map(([i]) => Math.floor(i / X)));
  const y = Math.min(...terms.map(([i]) => i % X));
  const common = contentOf(poly);
  return {
    poly: new Map(terms.map(([i, n]) => [i - x * X - y, n / common])),
    monomial: [x, y],
    common: common > 1,
  };
}

function factoringTask(text: string): VerifiedTwinTask | null {
  const shifted = shiftedQuadratic(text);
  if (shifted && !shifted.b && !shifted.c) return null;
  const given = shifted?.polynomial ?? expanded(text);
  if (!given || entries(given).length < 2) return null;
  const {
    poly,
    monomial: powers,
    common,
  } = stripped(
    shifted
      ? new Map([
          [X2, shifted.a],
          [X, shifted.b],
          [0, shifted.c],
        ])
      : given,
  );
  const a = poly.get(X2) ?? 0;
  const homogeneous =
    poly.has(Y2) && [...poly.keys()].every((i) => [X2, XY, Y2].includes(i));
  const univariate =
    poly.has(0) && [...poly.keys()].every((i) => [X2, X, 0].includes(i));
  let method: string;
  let shape: string;
  if ([...poly.keys()].every((i) => [X, Y, 0].includes(i))) {
    if (!common && powers.every((power) => power === 0)) return null;
    method = "common-factor";
    shape = [...poly.keys()].sort().join(",");
  } else {
    if (!a || (!homogeneous && !univariate)) return null;
    const b = poly.get(homogeneous ? XY : X) ?? 0;
    const c = poly.get(homogeneous ? Y2 : 0)!;
    const disc = b * b - 4 * a * c;
    if (disc < 0 || !Number.isInteger(Math.sqrt(disc))) return null;
    method =
      disc === 0
        ? "perfect-square"
        : b === 0
          ? "difference-of-squares"
          : Math.abs(a) === 1
            ? "monic-trinomial"
            : "nonmonic-trinomial";
    shape = [
      homogeneous ? "homogeneous" : "univariate",
      Math.abs(a) === 1 ? "monic" : "nonmonic",
    ].join(":");
  }
  return {
    method: "factor:" + (shifted ? "substitute:" : "") + method,
    topology: JSON.stringify([
      shape,
      powers,
      common,
      shifted ? Boolean(shifted.b && shifted.c) : null,
    ]),
    identity: factoringIdentity(given),
    answer: polynomialKey(given),
    readAnswer: (text) => {
      const value = singleTwinAnswer(text);
      const parsed = value && product(normalizePolynomial(value));
      return parsed && parsed.factors.every((factor) => contentOf(factor) === 1)
        ? polynomialKey(parsed.polynomial)
        : null;
    },
  };
}

function normalizePolynomial(text: string): string {
  return compactTwinMath(text)
    .replace(/\\(?:left|right|bigl|bigr)(?=[()])/g, "")
    .replace(/\^\{([23])\}/g, "^$1");
}

/** The center and squared half-gap identify a real root set exactly.
 * This also equates simplified and unsimplified radical answers. */
function rootKey(
  centerN: number,
  centerD: number,
  halfGapN: number,
  halfGapD: number,
  radicand = 1,
) {
  const n = BigInt(halfGapN);
  const d = BigInt(halfGapD);
  return (
    fracText({ n: BigInt(centerN), d: BigInt(centerD) }) +
    "," +
    fracText({ n: n * n * BigInt(radicand), d: d * d })
  );
}

function rootAnswer(text: string): string | null {
  if (/\d\s+\d/.test(text)) return null;
  const compact = compactTwinMath(text);
  const pair =
    /^\$x=([^$]+)\$또는\$x=([^$]+)\$$/.exec(compact) ??
    /^\$x=([^$]+?)(?:,|또는)x=([^$]+)\$$/.exec(compact);
  if (pair) {
    const a = readTwinScalar(pair[1]);
    const b = readTwinScalar(pair[2]);
    // Read bounded fractions before cross-products, then square with BigInt.
    if (!a || !b || [a.n, a.d, b.n, b.d].some((n) => Math.abs(n) > 1_000_000))
      return null;
    const first = a.n * b.d;
    const second = b.n * a.d;
    const denominator = 2 * a.d * b.d;
    return rootKey(first + second, denominator, first - second, denominator);
  }
  const single = singleTwinAnswer(text)?.replace(/^x=/, "");
  if (!single) return null;
  const scalar = readTwinScalar(single);
  if (scalar) return rootKey(scalar.n, scalar.d, 0, 1);
  const fraction = /^\\[dt]?frac\{(.+)\}\{([1-9]\d{0,5})\}$/.exec(single);
  const radical = /^([+-]?\d{0,6})\\pm(\d{0,6})\\sqrt\{(\d{1,9})\}$/.exec(
    fraction?.[1] ?? single,
  );
  if (!radical || radical[1] === "+" || radical[1] === "-") return null;
  const denominator = Number(fraction?.[2] ?? 1);
  return rootKey(
    Number(radical[1]),
    denominator,
    Number(radical[2] || "1"),
    denominator,
    Number(radical[3]),
  );
}

function rootScalar(text: string): string | null {
  const value = singleTwinAnswer(text);
  const scalar =
    value === null ? null : readTwinScalar(value.replace(/^x=/, ""));
  return scalar && ratKey(scalar);
}

function quadraticTask(
  request: RegExpExecArray | null,
  extreme: RegExpExecArray | null,
  text: string,
): VerifiedTwinTask | null {
  const sides = text.split("=");
  if (sides.length !== 2) return null;
  const [left, right] = sides;
  const decimals = text.includes(".");
  const scale = decimals ? 1000 : 1;
  // A pre-factored square equal to zero belongs to the zero-product path.
  const shifted = !decimals && right !== "0" ? shiftedQuadratic(left) : null;
  const givenProduct = decimals ? null : product(left);
  const givenShift =
    shifted ?? (!givenProduct && !decimals ? shiftedQuadratic(left) : null);
  const lhs =
    givenShift?.polynomial ?? givenProduct?.polynomial ?? expanded(left, scale);
  const rhs = expanded(right, scale);
  if (
    !lhs ||
    !rhs ||
    [...lhs.keys(), ...rhs.keys()].some((i) => i !== 0 && i !== X && i !== X2)
  )
    return null;
  const poly = sum(lhs, rhs, -1);
  const divisor = contentOf(poly);
  if (!divisor || !poly.get(X2)) return null;
  const [a, b, c] = [X2, X, 0].map((i) => (poly.get(i) ?? 0) / divisor);
  const discriminant = b * b - 4 * a * c;
  if (!Number.isSafeInteger(discriminant) || discriminant < 0) return null;
  const delta = Math.sqrt(discriminant);
  const rational = Number.isInteger(delta);
  const target = extreme?.[1];
  let selected: Rat | undefined;
  if (target) {
    if (!rational || !delta) return null;
    const direction = (target === "큰" ? 1 : -1) * Math.sign(a);
    selected = rat(-b + direction * delta, 2 * a);
  }
  let method: string;
  let shape: string;
  if (
    request?.[1] === "근의공식을이용하여" ||
    request?.[1] === "완전제곱식을이용하여"
  ) {
    if (givenProduct || givenShift || decimals) return null;
    method =
      request[1] === "근의공식을이용하여" ? "formula" : "complete-square";
    shape = [Math.abs(lhs.get(X2) ?? 0) === 1, rhs.get(0) !== 0, rational].join(
      ",",
    );
  } else if (givenShift) {
    if (rhs.has(X) || rhs.has(X2)) return null;
    const uConstant = givenShift.c - (rhs.get(0) ?? 0);
    method = !givenShift.b
      ? "isolate-square-root"
      : rational
        ? "substitute-factor"
        : "substitute-formula";
    shape = [
      Math.abs(givenShift.a) === 1,
      Boolean(uConstant),
      Boolean(delta),
    ].join(",");
  } else if (givenProduct && right === "0") {
    if (givenProduct.factors.length !== 2) return null;
    method = "zero-product";
    shape = String(
      givenProduct.factors.filter(
        (factor) => Math.abs(factor.get(X)!) > contentOf(factor),
      ).length,
    );
  } else if (rational) {
    const preparation = decimals
      ? "clear-decimals:"
      : givenProduct
        ? "expand:"
        : "";
    const strategy =
      c === 0
        ? "common-x"
        : b === 0
          ? "difference-of-squares"
          : delta === 0
            ? "perfect-square"
            : "trinomial";
    method = preparation + "factor:" + strategy;
    shape = [Math.abs(a) === 1, rhs.get(0) !== 0].join(",");
  } else {
    if (givenProduct || decimals) return null;
    method = "formula";
    shape = [Math.abs(a) === 1, rhs.get(0) !== 0, rational].join(",");
  }
  return {
    method: `quadratic:${method}:${target ?? "all"}`,
    topology: shape,
    identity: JSON.stringify([
      target ?? "all",
      ratKey(rat(b, a)),
      ratKey(rat(c, a)),
    ]),
    answer: selected
      ? ratKey(selected)
      : rootKey(-b, 2 * a, 1, 2 * a, discriminant),
    readAnswer: selected ? rootScalar : rootAnswer,
  };
}

export function quadraticTwinTask(
  frame: string,
  math: string,
): VerifiedTwinTask | null {
  const text = normalizePolynomial(math);
  if (FACTOR_FRAME.test(frame)) return factoringTask(text);
  const request = QUADRATIC_FRAME.exec(frame);
  const extreme = EXTREME_FRAME.exec(frame);
  return request || extreme ? quadraticTask(request, extreme, text) : null;
}
