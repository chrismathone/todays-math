import type {
  ArithmeticGrade,
  ArithmeticStrand,
  ArithmeticV2Answer,
  ArithmeticV2Definition,
} from "../../types";
import { both, lowest, numberAnswer, q, shown } from "./algebraShared";
import { legible } from "./calculusShared";
import { defineHigh, tuples } from "./core";

/**
 * e · π · ln · 삼각함수가 섞인 식. 식 하나에서 지면 글 · 조판 · 저장 꼴(정수 목록) · 값이 모두 나온다.
 * 발문의 식과 답의 식을 같은 부품으로 적고, 검산은 두 식의 «값»만 견준다.
 */
export type E = {
  readonly op: Op;
  readonly a: readonly number[];
  readonly c: readonly E[];
};
/** 저장 꼴의 번호. 이미 낸 번호는 바꾸지 않는다. */
type Op = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
const NUMBER = 1; // [n, d]
const LETTER = 2; // [글자 번호]
const SUM = 3; // [개수]
const PRODUCT = 4; // [개수]
const POWER = 5; // [n, d] 밑
const RADICAL = 6; // [k] 속
const FRACTION = 7; // 분자 분모
const EXPONENTIAL = 8; // 지수 (밑은 e)
const BASED = 9; // [a] 지수 (밑은 a)
const FUNCTION = 10; // [함수 번호, 거듭제곱] 속
const LOGARITHM = 11; // [밑] 속
const ABSOLUTE = 12; // 속
const CIRCLE = 13; // π
const CONSTANT = 14; // 적분상수 C
const TOWER = 15; // 밑 지수 (밑이 분수 · 음수 · 식)
/** 정수 칸의 수 · 자식의 수(−1 은 앞에 적은 개수만큼). */
const SHAPE: Readonly<Record<number, readonly [number, number]>> = {
  [NUMBER]: [2, 0],
  [LETTER]: [1, 0],
  [SUM]: [1, -1],
  [PRODUCT]: [1, -1],
  [POWER]: [2, 1],
  [RADICAL]: [1, 1],
  [FRACTION]: [0, 2],
  [EXPONENTIAL]: [0, 1],
  [BASED]: [1, 1],
  [FUNCTION]: [2, 1],
  [LOGARITHM]: [1, 1],
  [ABSOLUTE]: [0, 1],
  [CIRCLE]: [0, 0],
  [CONSTANT]: [0, 0],
  [TOWER]: [0, 2],
};
const LETTERS = [
  "x",
  "y",
  "t",
  "n",
  "k",
  "θ",
  "h",
  "a",
  "a_n",
  "b_n",
  "α",
  "β",
];
const LETTERS_TEX: Readonly<Record<number, string>> = {
  5: "\\theta",
  8: "a_{n}",
  9: "b_{n}",
  10: "\\alpha",
  11: "\\beta",
};
const FUNCTIONS = ["sin", "cos", "tan", "sec", "csc", "cot", "ln"];
const LN = 6;

const node = (op: Op, a: readonly number[], c: readonly E[] = []): E => ({
  op,
  a,
  c,
});
const code = (e: E): number[] => [e.op, ...e.a, ...e.c.flatMap(code)];
const same = (a: E, b: E) => code(a).join() === code(b).join();

// ───────────────────────── 만들기 ─────────────────────────

export const num = (n: number, d = 1): E => node(NUMBER, q(n, d));
type Part = E | number;
export const ex = (p: Part): E => (typeof p === "number" ? num(p) : p);
export const [X, Y, T, N, K, THETA, H, A, AN, BN, ALPHA, BETA] = LETTERS.map(
  (_, i) => node(LETTER, [i]),
);
export const PI = node(CIRCLE, []);
export const C = node(CONSTANT, []);
const isNumber = (e: E) => e.op === NUMBER;
const isZero = (e: E) => isNumber(e) && e.a[0] === 0;
const isOne = (e: E) => isNumber(e) && e.a[0] === 1 && e.a[1] === 1;

/** 계수와 나머지. */
function split(e: E): readonly [readonly [number, number], E | null] {
  if (isNumber(e)) return [[e.a[0], e.a[1]], null];
  if (e.op !== PRODUCT || !isNumber(e.c[0])) return [[1, 1], e];
  const rest = e.c.slice(1);
  return [
    [e.c[0].a[0], e.c[0].a[1]],
    rest.length === 1 ? rest[0] : node(PRODUCT, [rest.length], rest),
  ];
}
const isConstant = (e: E): boolean =>
  e.op !== LETTER && e.op !== CONSTANT && e.c.every(isConstant);
const isPolynomial = (e: E): boolean =>
  [NUMBER, LETTER].includes(e.op) ||
  (e.op === POWER && e.a[1] === 1 && e.a[0] > 0 && e.c[0].op === LETTER) ||
  (e.op === PRODUCT && e.c.every(isPolynomial));

/** −2√3x 처럼 상수가 붙은 다항식의 항. */
const isScaled = (e: E) =>
  e.op === PRODUCT &&
  !isConstant(e) &&
  e.c.every((c) => isConstant(c) || isPolynomial(c));
/** 합. 같은 항을 모으고 수는 뒤에 둔다. 앞이 음수인 비다항식이면 양수를 앞에 둔다(1 − 2/e). */
export function add(...parts: readonly Part[]): E {
  // 2 − (√3 − 1) 처럼 상수인 묶음은 풀어 더한다.
  const open = (e: E): readonly E[] => {
    if (e.op === SUM) return e.c.flatMap(open);
    const [k, rest] = split(e);
    return rest?.op === SUM && rest !== e && isConstant(rest)
      ? rest.c.flatMap((c) => open(mul(num(...k), c)))
      : [e];
  };
  const flat = parts.map(ex).flatMap(open);
  let number: readonly [number, number] = [0, 1];
  const terms: { k: readonly [number, number]; e: E }[] = [];
  let hasC = false;
  for (const e of flat) {
    const [k, rest] = split(e);
    const plus = (a: readonly [number, number]) =>
      q(a[0] * k[1] + k[0] * a[1], a[1] * k[1]);
    if (!rest) number = plus(number);
    else if (rest.op === CONSTANT) hasC = true;
    else {
      const old = terms.find((t) => same(t.e, rest));
      if (old) old.k = plus(old.k);
      else terms.push({ k, e: rest });
    }
  }
  const kept = terms.filter((t) => t.k[0] !== 0);
  const body = kept.map((t) => mul(num(...t.k), t.e));
  const tail = number[0] === 0 ? [] : [num(...number)];
  // 2 + √3
  const surdOnly =
    number[0] > 0 &&
    kept.length > 0 &&
    kept.every((t) => t.e.op === RADICAL && isConstant(t.e));
  const front =
    kept.length > 0 &&
    kept[0].k[0] < 0 &&
    number[0] > 0 &&
    !body.every((e) => isPolynomial(e) || isScaled(e)) &&
    // 2 − 2xⁿ 처럼 거듭제곱이 앞서는 식은 차례를 지킨다.
    !body.some((e) => code(e).includes(TOWER));
  const all = [
    ...(front || surdOnly ? [...tail, ...body] : [...body, ...tail]),
    ...(hasC ? [C] : []),
  ];
  return all.length === 0
    ? num(0)
    : all.length === 1
      ? all[0]
      : node(SUM, [all.length], all);
}
/** 곱에서 놓이는 차례: 수 · 근호 · π · 글자 · 묶음 · 지수 · ln 2 · 함수. */
const rank = (e: E): number => {
  if (isNumber(e)) return 0;
  if (e.op === RADICAL) return isConstant(e) ? 1 : 6;
  if (e.op === EXPONENTIAL) return isConstant(e) ? 2 : 8;
  if (e.op === CIRCLE || (e.op === POWER && e.c[0].op === CIRCLE)) return 3;
  if (e.op === LETTER && e.a[0] >= 8) return 5.5;
  if (e.op === LETTER || (e.op === POWER && e.c[0].op === LETTER)) return 4;
  if (e.op === POWER && e.c[0].op === FUNCTION) return rank(e.c[0]);
  // (ln 2 + 1)x
  if (e.op === SUM) return isConstant(e) ? 3.5 : 5;
  if (e.op === POWER) return 5;
  if (e.op === FRACTION) return 6;
  if (e.op === BASED || e.op === TOWER) return 7;
  if (e.op === FUNCTION) return isConstant(e) ? 9 : 10;
  return 11;
};
/** 항이 모두 음수인 합이면 부호를 바꾼 합: −x − 3 → x + 3. */
const flipped = (e: E | null): E | null =>
  e?.op === SUM && e.c.every((c) => c.op !== CONSTANT && split(c)[0][0] < 0)
    ? add(...e.c.map((c) => mul(-1, c)))
    : null;
export function mul(...parts: readonly Part[]): E {
  const flat = parts
    .map(ex)
    .flatMap((e) => (e.op === PRODUCT ? [...e.c] : [e]));
  let k = q(1);
  const powers = new Map<string, { base: E; n: number }>();
  const others: E[] = [];
  for (const e of flat) {
    const base = e.op === POWER && e.a[1] === 1 ? e.c[0] : e;
    if (isNumber(e)) k = q(k[0] * e.a[0], k[1] * e.a[1]);
    else if (
      base.op === LETTER ||
      base.op === CIRCLE ||
      // ln 3 · ln 3 = (ln 3)²
      (base.op === FUNCTION && base.a[0] === LN && base.a[1] === 1)
    ) {
      const key = code(base).join();
      const old = powers.get(key) ?? { base, n: 0 };
      old.n += e === base ? 1 : e.a[0];
      powers.set(key, old);
    } else others.push(e);
  }
  if (k[0] === 0) return num(0);
  // (−x − 3)eˣ 는 −(x + 3)eˣ 로 적는다.
  if (others.length + powers.size > 1 || k[0] !== k[1])
    others.forEach((e, i) => {
      const f = flipped(e);
      if (f) [others[i], k] = [f, q(-k[0], k[1])];
    });
  const rest = [
    ...[...powers.values()].map(({ base, n }) => pow(base, n)),
    ...others,
  ].filter((e) => !isOne(e));
  rest.sort((a, b) => rank(a) - rank(b));
  const all = [...(k[0] === 1 && k[1] === 1 ? [] : [num(...k)]), ...rest];
  return all.length === 0
    ? num(1)
    : all.length === 1
      ? all[0]
      : node(PRODUCT, [all.length], all);
}
export const neg = (e: Part) => mul(-1, e);
export const sub = (a: Part, b: Part) => add(a, neg(b));
/** 합의 항마다 곱한다. */
export const spread = (k: Part, e: E): E =>
  e.op === SUM ? add(...e.c.map((x) => mul(k, x))) : mul(k, e);
export function pow(base: Part, n: number, d = 1): E {
  const b = ex(base);
  const [p, r] = q(n, d);
  if (p === 0) return num(1);
  if (p === 1 && r === 1) return b;
  if (isNumber(b) && r === 1)
    return p > 0
      ? num(b.a[0] ** p, b.a[1] ** p)
      : num(b.a[1] ** -p, b.a[0] ** -p);
  return node(POWER, [p, r], [b]);
}
/** 근호. 수는 제곱인수를 꺼낸다. */
export function root(inside: Part, k = 2): E {
  const e = ex(inside);
  if (isNumber(e)) {
    if (e.a[1] !== 1)
      return mul(num(1, e.a[1]), root(e.a[0] * e.a[1] ** (k - 1), k));
    let [outer, free] = [1, e.a[0]];
    for (let f = 2; f ** k <= free; f++)
      while (free % f ** k === 0) [outer, free] = [outer * f, free / f ** k];
    return free === 1
      ? num(outer)
      : mul(outer, node(RADICAL, [k], [num(free)]));
  }
  return node(RADICAL, [k], [e]);
}
const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);
/** 합의 항마다 들어 있는 정수 인수. */
const content = (e: E | null): number =>
  e?.op !== SUM
    ? 1
    : e.c.reduce((g, term) => {
        const [k, rest] = split(term);
        return k[1] !== 1 || rest?.op === CONSTANT ? 1 : gcd(g, k[0]);
      }, 0);
/** 분수. 수 인수는 약분하고 부호는 분수 앞에 둔다. */
export const over = (top: Part, bottom: Part): E => {
  const [a, b] = [ex(top), ex(bottom)];
  if (isNumber(b)) return mul(num(b.a[1], b.a[0]), a);
  if (isZero(a)) return a;
  const [[k, up], [m, down]] = [split(a), split(b)];
  // (6t² + 2)/(4t) 는 (3t² + 1)/(2t) 로 항마다 약분한다.
  const [s, r] = [content(up), content(down)];
  const shared = gcd(k[0] * s, m[0] * r);
  if (shared > gcd(k[0], m[0]) && k[1] === 1 && m[1] === 1) {
    const reduce = (c: number, e: E | null, own: number): E => {
      const left = e ? spread(num(1, own), e) : num(1);
      const times = (c * own) / shared;
      return own > 1 && Math.abs(c) === 1
        ? spread(times, left)
        : mul(times, left);
    };
    return over(reduce(k[0], up, s), reduce(m[0], down, r));
  }
  const f = flipped(up);
  if (f) return mul(-1, over(mul(num(...k), f), b));
  const [n, d] = q(k[0] * m[1], k[1] * m[0]);
  const e = node(
    FRACTION,
    [],
    [up ? mul(Math.abs(n), up) : num(Math.abs(n)), mul(d, down!)],
  );
  return n < 0 ? mul(-1, e) : e;
};
/** 적은 차례를 지키는 합: ln(1 + 3x). 발문에만 쓴다. */
export const ordered = (...parts: readonly Part[]): E =>
  node(SUM, [parts.length], parts.map(ex));
/** 적은 차례를 지키는 곱: kπ. 발문에만 쓴다. */
export const product = (...parts: readonly Part[]): E =>
  node(PRODUCT, [parts.length], parts.map(ex));
/** 발문에서 (x + 1)/4 처럼 분모가 수인 분수를 그대로 적는다. 답에는 쓰지 않는다. */
export const written = (top: Part, bottom: Part): E =>
  node(FRACTION, [], [ex(top), ex(bottom)]);
/** 발문에서 ln e³ 처럼 고치지 않은 로그를 적는다. */
export const writtenLn = (inside: Part): E =>
  node(FUNCTION, [LN, 1], [ex(inside)]);
export const exp = (p: Part): E => {
  const e = ex(p);
  return isZero(e) ? num(1) : node(EXPONENTIAL, [], [e]);
};
export const based = (a: number, p: Part): E => node(BASED, [a], [ex(p)]);
/** 밑이 분수 · 음수 · 식인 거듭제곱. */
export const tower = (base: Part, p: Part): E =>
  node(TOWER, [], [ex(base), ex(p)]);
const fn =
  (i: number) =>
  (inside: Part, power = 1) =>
    node(FUNCTION, [i, power], [ex(inside)]);
export const [sin, cos, tan, sec, csc, cot] = [0, 1, 2, 3, 4, 5].map(fn);
export const TRIG = [sin, cos, tan, sec, csc, cot];
/** 자연로그. 수는 ln 8 을 3 ln 2 로 고친다. */
export function ln(inside: Part): E {
  const e = ex(inside);
  if (e.op === EXPONENTIAL) return e.c[0];
  if (isNumber(e)) {
    if (e.a[1] !== 1)
      return e.a[0] === 1 ? neg(ln(e.a[1])) : node(FUNCTION, [LN, 1], [e]);
    if (e.a[0] === 1) return num(0);
    for (let b = 2; b * b <= e.a[0]; b++)
      for (let p = 2; b ** p <= e.a[0]; p++)
        if (b ** p === e.a[0]) {
          const inner = split(ln(b));
          return mul(p * inner[0][0], inner[1]!);
        }
  }
  return node(FUNCTION, [LN, 1], [e]);
}
export const log = (a: number, inside: Part): E =>
  node(LOGARITHM, [a], [ex(inside)]);
export const abs = (inside: Part): E => node(ABSOLUTE, [], [ex(inside)]);
/** 높은 차수부터의 계수로 다항식. */
export const polynomial = (c: readonly number[], x: E = X): E =>
  add(...c.map((a, i) => mul(a, pow(x, c.length - 1 - i))));
/** (n/d)π */
export const pi = (n: number, d = 1) => mul(num(n, d), PI);
/** (n + k√r)/d */
export const surdOf = (n: number, k: number, r: number, d = 1) =>
  add(num(n, d), mul(num(k, d), root(r)));

// ───────────────────────── 넣은 값 ─────────────────────────

/** 0° ~ 90° 의 사인. */
const SINES: Readonly<Record<number, () => E>> = {
  0: () => num(0),
  30: () => num(1, 2),
  45: () => surdOf(0, 1, 2, 2),
  60: () => surdOf(0, 1, 3, 2),
  90: () => num(1),
};
function sineAt(degree: number): E {
  const d = ((degree % 360) + 360) % 360;
  if (d > 180) return neg(sineAt(d - 180));
  return SINES[d > 90 ? 180 - d : d]();
}
/** 상수끼리의 곱: 근호는 근호끼리, e 의 거듭제곱은 지수끼리 모은다. 합이면 항마다 곱한다. */
export function times(...parts: readonly E[]): E {
  const i = parts.findIndex((p) => p.op === SUM);
  if (i >= 0)
    return add(
      ...parts[i].c.map((term) =>
        times(...parts.slice(0, i), term, ...parts.slice(i + 1)),
      ),
    );
  const flat = parts.flatMap((p) => (p.op === PRODUCT ? [...p.c] : [p]));
  const isSquareRoot = (f: E) =>
    f.op === RADICAL && f.a[0] === 2 && isNumber(f.c[0]);
  const powers = flat.filter((f) => f.op === EXPONENTIAL);
  const rest = flat.filter((f) => !isSquareRoot(f) && f.op !== EXPONENTIAL);
  const inside = flat.filter(isSquareRoot).reduce((k, f) => k * f.c[0].a[0], 1);
  return mul(...rest, root(inside), exp(add(...powers.map((f) => f.c[0]))));
}
/** 1/e, 1/√3 의 분모를 정리한다. */
function inverseOf(e: E): E {
  if (e.op === PRODUCT) return times(...e.c.map(inverseOf));
  if (isNumber(e)) return num(e.a[1], e.a[0]);
  if (e.op === EXPONENTIAL) return exp(neg(e.c[0]));
  if (e.op === RADICAL && e.a[0] === 2 && isNumber(e.c[0]))
    return mul(num(1, e.c[0].a[0]), e);
  return over(1, e);
}
/** x 에 상수를 넣어 정리한 정확한 값: sin (π/3) = √3/2, ln √2 = (1/2) ln 2, e^(2 ln 3) = 9. */
export function put(e: E, x: Part): E {
  const go = (c: E) => put(c, x);
  const power = (b: E, n: number): E =>
    n === 0 ? num(1) : isNumber(b) ? pow(b, n) : times(...Array<E>(n).fill(b));
  switch (e.op) {
    case LETTER:
      return ex(x);
    case SUM:
      return add(...e.c.map(go));
    case PRODUCT:
      return times(...e.c.map(go));
    case POWER:
      return e.a[1] === 1 && e.a[0] > 0
        ? power(go(e.c[0]), e.a[0])
        : pow(go(e.c[0]), e.a[0], e.a[1]);
    case RADICAL: {
      const b = go(e.c[0]);
      return b.op === EXPONENTIAL
        ? exp(mul(num(1, e.a[0]), b.c[0]))
        : root(b, e.a[0]);
    }
    case FRACTION:
      return times(go(e.c[0]), inverseOf(go(e.c[1])));
    case EXPONENTIAL: {
      const p = go(e.c[0]);
      const [k, rest] = split(p);
      return rest?.op === FUNCTION &&
        rest.a[0] === LN &&
        isNumber(rest.c[0]) &&
        k[1] === 1
        ? pow(rest.c[0], k[0])
        : exp(p);
    }
    case BASED: {
      const p = go(e.c[0]);
      return isNumber(p) && p.a[1] === 1
        ? pow(e.a[0], p.a[0])
        : based(e.a[0], p);
    }
    case ABSOLUTE: {
      const b = go(e.c[0]);
      return value(b) < 0 ? neg(b) : b;
    }
    case FUNCTION: {
      const [i, n] = e.a;
      const b = go(e.c[0]);
      if (i === LN) {
        const [k, rest] = split(b);
        const v =
          rest?.op === RADICAL && isNumber(rest.c[0])
            ? add(ln(num(...k)), mul(num(1, rest.a[0]), ln(rest.c[0])))
            : rest?.op === EXPONENTIAL
              ? add(ln(num(...k)), rest.c[0])
              : ln(b);
        return power(v, n);
      }
      const [k, rest] = split(b);
      if (rest && rest.op !== CIRCLE) return node(FUNCTION, e.a, [b]);
      const degree = (180 * k[0]) / k[1];
      const [s, c] = [sineAt(degree), sineAt(degree + 90)];
      return power(
        [
          () => s,
          () => c,
          () => times(s, inverseOf(c)),
          () => inverseOf(c),
          () => inverseOf(s),
          () => times(c, inverseOf(s)),
        ][i](),
        n,
      );
    }
    default:
      return e;
  }
}
/** ln 3 − ln 2 를 ln (3/2) 로 모은다. */
export function gather(e: E): E {
  const all = e.op === SUM ? e.c : [e];
  const isLog = (term: E) => {
    const rest = split(term)[1];
    return (
      rest?.op === FUNCTION &&
      rest.a[0] === LN &&
      rest.a[1] === 1 &&
      isNumber(rest.c[0])
    );
  };
  const logs = all.filter(isLog);
  if (logs.length < 2) return e;
  const parts = logs.map((term) => {
    const [k, rest] = split(term);
    return { k, n: rest!.c[0].a };
  });
  const d = parts.reduce((m, p) => (m * p.k[1]) / gcd(m, p.k[1]), 1);
  const g = parts.reduce((m, p) => gcd(m, (p.k[0] * d) / p.k[1]), 0);
  let [up, down] = [1, 1];
  for (const { k, n } of parts) {
    const p = (k[0] * d) / k[1] / g;
    up *= p > 0 ? n[0] ** p : n[1] ** -p;
    down *= p > 0 ? n[1] ** p : n[0] ** -p;
  }
  if (up > 400 || down > 400) return e;
  const sign = up > down ? 1 : -1;
  return add(
    ...all.filter((term) => !isLog(term)),
    mul(num(sign * g, d), ln(sign > 0 ? num(up, down) : num(down, up))),
  );
}
/** 답이 얼마나 긴가. 지면의 칸에 드는 것만 고를 때 쓴다. */
export const weight = (e: E): number =>
  1 + e.c.reduce((sum, c) => sum + weight(c), 0);

// ───────────────────────── 적기 ─────────────────────────

const paren = (s: string, t: boolean) => (t ? `\\left(${s}\\right)` : `(${s})`);
const fraction = (a: string, b: string, t: boolean) =>
  t
    ? `\\frac{${a}}{${b}}`
    : `${/^(\d+|\w|\d*π)$/.test(a) ? a : `(${a})`}/${/^(\d+|\w)$/.test(b) ? b : `(${b})`}`;
const raised = (body: string, p: string, t: boolean) =>
  t
    ? `${body}^{${legible(p)}}`
    : `${body}^${/^(\d+|\w)$/.test(p) ? p : `(${p})`}`;
const quotient = (n: number, d: number, t: boolean) =>
  d === 1
    ? String(n)
    : `${n < 0 ? "-" : ""}${t ? `\\frac{${Math.abs(n)}}{${d}}` : `${Math.abs(n)}/${d}`}`;
const radical = (body: string, k: number, t: boolean) =>
  t
    ? `\\sqrt${k > 2 ? `[${k}]` : ""}{${body}}`
    : `${k === 3 ? "∛" : k === 4 ? "∜" : k > 4 ? `${k}√` : "√"}${/^\w+$/.test(body) ? body : `(${body})`}`;
/** 단순한 인수: 뒤에 다른 것이 붙어도 헷갈리지 않는다. */
const needsParen = (e: E) =>
  e.op === SUM ||
  e.op === PRODUCT ||
  e.op === FRACTION ||
  (e.op === NUMBER && (e.a[0] < 0 || e.a[1] !== 1));
const wrapE = (e: E, t: boolean) =>
  needsParen(e) ? paren(render(e, t), t) : render(e, t);

/** 1/e² 처럼 분모로 내려 적는 상수. */
const isDown = (f: E) =>
  f.op === EXPONENTIAL && f.c[0].op === NUMBER && f.c[0].a[0] < 0;
/** 상수만의 곱: √3/2, (3/2)π, 2/e², (π/4) ln 2 를 교과서처럼 적는다. */
function constantProduct(e: E, t: boolean): string {
  const [[n, d], rest] = split(e);
  const factors = rest!.op === PRODUCT ? rest!.c : [rest!];
  const down = factors.filter(isDown);
  const up = factors.filter((f) => !isDown(f));
  const late = up.filter((f) =>
    [f.op, f.op === POWER ? f.c[0].op : 0].some((op) =>
      [FUNCTION, LOGARITHM].includes(op),
    ),
  );
  const early = up.filter((f) => !late.includes(f));
  const size = Math.abs(n);
  const bottom = `${d === 1 && down.length ? "" : d}${down.map((f) => render(exp(num(-f.c[0].a[0], f.c[0].a[1])), t)).join("")}`;
  const sign = n < 0 ? "-" : "";
  const show = (list: readonly E[]) =>
    list.map((f) => (f.op === SUM ? wrapE(f, t) : render(f, t))).join("");
  const gap = (s: string, u: string) => (s && u && !t ? `${s} ${u}` : s + u);
  const lateText = late.map((f) => render(f, t)).join(t ? "" : " ");
  if (bottom === "1")
    return `${sign}${gap(`${size === 1 ? "" : size}${show(early)}`, lateText)}`;
  const onlyPi = early.length === 1 && rank(early[0]) === 3 && !down.length;
  if (onlyPi && size !== 1)
    return `${sign}${gap(`${t ? `\\frac{${size}}{${bottom}}` : `(${size}/${bottom})`}${show(early)}`, lateText)}`;
  const top = `${size === 1 && early.length ? "" : size}${show(early)}`;
  return `${sign}${gap(t || !late.length ? fraction(top, bottom, t) : `(${fraction(top, bottom, t)})`, lateText)}`;
}

/** 함수의 속과 지수에서는 (1/2)x 를 x/2 로 적는다. */
function renderInside(e: E, t: boolean): string {
  const [[n, d], rest] = split(e);
  if (d === 1 || !rest || ![LETTER, PRODUCT].includes(rest.op) || isConstant(e))
    return render(e, t);
  const s = fraction(render(mul(Math.abs(n), rest), t), String(d), t);
  return n < 0 ? `-${s}` : s;
}
function render(e: E, t: boolean): string {
  switch (e.op) {
    case NUMBER:
      return quotient(e.a[0], e.a[1], t);
    case LETTER:
      return (t && LETTERS_TEX[e.a[0]]) || LETTERS[e.a[0]];
    case CIRCLE:
      return t ? "\\pi" : "π";
    case CONSTANT:
      return "C";
    case SUM:
      return e.c.reduce((out, term) => {
        const s = render(term, t);
        return !out
          ? s
          : s.startsWith("-")
            ? `${out} - ${s.slice(1)}`
            : `${out} + ${s}`;
      }, "");
    case PRODUCT: {
      if (isConstant(e) && e.c.every((f) => f.op !== SUM && f.op !== FRACTION))
        return constantProduct(e, t);
      const [[n, d], rest] = split(e);
      const factors = rest!.op === PRODUCT ? rest!.c : [rest!];
      // (2/e)x — 분모로 내려가는 상수가 있으면 계수로 묶어 적는다.
      // (2√3/3)x 도 마찬가지다.
      const surd = (f: E) => f.op === RADICAL && isConstant(f);
      if (
        (factors.some(isDown) || (d > 1 && factors.some(surd))) &&
        !isConstant(e)
      ) {
        const fixed = factors.filter(isConstant);
        const free = factors.filter((f) => !isConstant(f));
        const s = constantProduct(mul(num(n, d), ...fixed), t);
        const k = t ? s : s.startsWith("-") ? `-(${s.slice(1)})` : `(${s})`;
        const body = render(mul(...free), t);
        return `${k}${free.length === 1 && needsParen(free[0]) ? paren(body, t) : body}`;
      }
      // (√6 + √2)/4, (e² − 1)/2
      if (
        d > 1 &&
        isConstant(e) &&
        factors.length === 1 &&
        factors[0].op === SUM
      ) {
        const top = render(factors[0], t);
        const size = Math.abs(n);
        return `${n < 0 ? "-" : ""}${fraction(size === 1 ? top : `${size}${paren(top, t)}`, String(d), t)}`;
      }
      const head =
        Math.abs(n) === 1 && d === 1
          ? n < 0
            ? "-"
            : ""
          : d === 1 || t
            ? quotient(n, d, t)
            : `${n < 0 ? "-" : ""}(${Math.abs(n)}/${d})`;
      return factors.reduce((out, f) => {
        const s = f.op === SUM || f.op === PRODUCT ? wrapE(f, t) : render(f, t);
        const digits = /^[-\d]/.test(s) && /[\w})]$/.test(out);
        // 글에서만 함수 이름 앞을 띄운다. 조판은 스스로 띄운다.
        const space = !t && /^[a-z]{2,}/.test(s) && out && out !== "-";
        // \pi 뒤의 글자는 띄워야 다른 명령이 되지 않는다.
        const command = t && /\\[a-z]+$/.test(out) && /^[a-z]/i.test(s);
        return `${out}${digits ? (t ? " \\cdot " : "·") : space || command ? " " : ""}${s}`;
      }, head);
    }
    case POWER: {
      const [n, d] = e.a;
      const b = e.c[0];
      const base =
        needsParen(b) ||
        [EXPONENTIAL, FUNCTION, LOGARITHM, BASED].includes(b.op)
          ? paren(render(b, t), t)
          : render(b, t);
      return raised(base, quotient(n, d, t), t);
    }
    case RADICAL:
      return radical(render(e.c[0], t), e.a[0], t);
    case FRACTION: {
      const [a, b] = e.c;
      const s = render(a, t);
      return s.startsWith("-") && a.op !== SUM
        ? `-${fraction(s.slice(1), render(b, t), t)}`
        : fraction(s, render(b, t), t);
    }
    case EXPONENTIAL: {
      const p = e.c[0];
      if (isNumber(p)) {
        if (p.a[0] < 0)
          return fraction("1", render(exp(num(-p.a[0], p.a[1])), t), t);
        if (p.a[1] === 1)
          return p.a[0] === 1 ? "e" : raised("e", String(p.a[0]), t);
        // √(e³) 은 e√e 로 꺼낸다.
        if (p.a[1] === 2 && p.a[0] > 2)
          return `${render(exp((p.a[0] - 1) / 2), t)}${radical("e", 2, t)}`;
        return radical(
          p.a[0] === 1 ? "e" : raised("e", String(p.a[0]), t),
          p.a[1],
          t,
        );
      }
      return raised("e", renderInside(p, t), t);
    }
    case TOWER: {
      const b = e.c[0];
      return raised(
        b.op === LETTER ? render(b, t) : paren(render(b, t), t),
        render(e.c[1], t),
        t,
      );
    }
    case BASED:
      return raised(String(e.a[0]), renderInside(e.c[0], t), t);
    case FUNCTION: {
      const [i, p] = e.a;
      const inside = e.c[0];
      const name = `${t ? "\\" : ""}${FUNCTIONS[i]}${p > 1 ? (t ? `^{${p}}` : `^${p}`) : ""}`;
      const s =
        inside.op === SUM || (!t && isNumber(inside) && inside.a[1] !== 1)
          ? paren(render(inside, t), t)
          : renderInside(inside, t);
      return t ? `${name}{${s}}` : `${name} ${s}`;
    }
    case LOGARITHM: {
      const inside = e.c[0];
      const s =
        inside.op === SUM ? paren(render(inside, t), t) : render(inside, t);
      // 상용로그는 밑을 적지 않는다.
      const name = e.a[0] === 10 ? "" : t ? `_{${e.a[0]}}` : `_(${e.a[0]})`;
      return t ? `\\log${name}{${s}}` : `log${name} ${s}`;
    }
    case ABSOLUTE: {
      const s = render(e.c[0], t);
      return t ? `\\left|${s}\\right|` : `|${s}|`;
    }
  }
}
export const show = (e: Part, t: boolean) => render(ex(e), t);

// ───────────────────────── 값 ─────────────────────────

/** 글자의 값: 차례는 `LETTERS`. */
export type Place = readonly number[] | number;
const CALC = [
  Math.sin,
  Math.cos,
  Math.tan,
  (x: number) => 1 / Math.cos(x),
  (x: number) => 1 / Math.sin(x),
  (x: number) => 1 / Math.tan(x),
  Math.log,
];
const CUBE = (x: number, k: number) =>
  k % 2 && x < 0 ? -((-x) ** (1 / k)) : k === 2 ? Math.sqrt(x) : x ** (1 / k);
/** 수 하나를 주면 모든 글자에 넣는다. */
export function value(e: E, place: Place = NaN): number {
  const go = (c: E) => value(c, place);
  const [a, b] = e.a;
  switch (e.op) {
    case NUMBER:
      return a / b;
    case LETTER:
      return typeof place === "number" ? place : (place[a] ?? NaN);
    case SUM:
      return e.c.reduce((s, c) => s + go(c), 0);
    case PRODUCT:
      return e.c.reduce((s, c) => s * go(c), 1);
    case POWER: {
      const base = go(e.c[0]);
      return b % 2 && base < 0
        ? (a % 2 ? -1 : 1) * (-base) ** (a / b)
        : base ** (a / b);
    }
    case RADICAL:
      return CUBE(go(e.c[0]), a);
    case FRACTION:
      return go(e.c[0]) / go(e.c[1]);
    case EXPONENTIAL:
      return Math.exp(go(e.c[0]));
    case BASED:
      return a ** go(e.c[0]);
    case TOWER:
      return go(e.c[0]) ** go(e.c[1]);
    case FUNCTION:
      return CALC[a](go(e.c[0])) ** b;
    case LOGARITHM:
      return Math.log(go(e.c[0])) / Math.log(a);
    case ABSOLUTE:
      return Math.abs(go(e.c[0]));
    case CIRCLE:
      return Math.PI;
    case CONSTANT:
      return 0;
  }
}
export const hasConstant = (e: E): boolean =>
  e.op === CONSTANT || e.c.some(hasConstant);

// ───────────────────────── 답 ─────────────────────────

/** 만들기를 다시 지나도 그대로인 식만 정규형이다. */
function rebuild(e: E): E {
  const c = e.c.map(rebuild);
  switch (e.op) {
    case SUM:
      return add(...c);
    case PRODUCT:
      return mul(...c);
    case POWER:
      return pow(c[0], e.a[0], e.a[1]);
    case RADICAL:
      return root(c[0], e.a[0]);
    case FRACTION:
      return over(c[0], c[1]);
    case EXPONENTIAL:
      return exp(c[0]);
    case FUNCTION:
      return e.a[0] === LN && e.a[1] === 1 ? ln(c[0]) : node(e.op, e.a, c);
    default:
      return node(e.op, e.a, c);
  }
}
function decode(v: readonly number[]): E[] | null {
  let i = 0;
  const next = (depth: number): E | null => {
    const op = v[i++] as Op;
    const shape = SHAPE[op];
    if (!shape || depth > 12 || i + shape[0] > v.length) return null;
    const a = v.slice(i, i + shape[0]);
    i += shape[0];
    if (op === NUMBER && !lowest(a[0], a[1])) return null;
    if (op === LETTER && !LETTERS[a[0]]) return null;
    if (op === FUNCTION && (!FUNCTIONS[a[0]] || a[1] < 1)) return null;
    if ((op === BASED || op === LOGARITHM || op === RADICAL) && a[0] < 2)
      return null;
    if (op === POWER && a[1] < 1) return null;
    const count = shape[1] < 0 ? a[0] : shape[1];
    if (count < 0 || count > 20) return null;
    const c: E[] = [];
    for (let k = 0; k < count; k++) {
      const child = next(depth + 1);
      if (!child) return null;
      c.push(child);
    }
    return node(op, a, c);
  };
  const out: E[] = [];
  while (i < v.length) {
    const e = next(0);
    if (!e || !same(rebuild(e), e)) return null;
    out.push(e);
  }
  return out;
}

export type Form = {
  write(...parts: readonly Part[]): ArithmeticV2Answer;
  read(answer: ArithmeticV2Answer): E[] | null;
};
/** 식 몇 개를 정해진 틀에 넣어 적는 답. */
export function form(
  count: number | null,
  layout: (parts: readonly string[], t: boolean) => string,
): Form {
  const kind = shown(
    "expression",
    (v, t) =>
      layout(
        decode(v)!.map((e) => render(e, t)),
        t,
      ),
    (v) => {
      const list = decode(v);
      return list !== null && (count === null || list.length === count);
    },
  );
  return {
    write: (...parts) => kind.write(...parts.flatMap((p) => code(ex(p)))),
    read: (answer) => {
      const v = kind.read(answer);
      return v && decode(v);
    },
  };
}
const words = (s: string, t: boolean) => (t ? `\\text{${s}}` : s);
export const headed = (head: string) => form(1, ([s]) => `${head}${s}`);
const plain = headed("");
export const DERIVATIVE = headed("y'=");
export const SECOND = headed("y''=");
export const FUNCTION_F = headed("f(x)=");
export const LINE = headed("y=");
/** 12 · 1/ln 3 은 12/ln 3 으로 적는다. */
const folded = (e: E): E => {
  if (e.op === SUM) return node(SUM, e.a, e.c.map(folded));
  const [k, rest] = split(e);
  return rest?.op === FRACTION && isNumber(rest.c[0]) && Math.abs(k[0]) > 1
    ? over(num(k[0] * rest.c[0].a[0], k[1] * rest.c[0].a[1]), rest.c[1])
    : e;
};
/** 값 하나. 유리수면 수의 답으로 적는다. */
export const valueAnswer = (e: Part): ArithmeticV2Answer => {
  const x = folded(ex(e));
  return isNumber(x) ? numberAnswer(x.a[0], x.a[1]) : plain.write(x);
};
export function readValue(answer: ArithmeticV2Answer): E | null {
  if (answer.kind === "expression") {
    const e = plain.read(answer)?.[0];
    return e && !isNumber(e) ? e : null;
  }
  if (answer.exact.length > 2) return null;
  const e = num(Number(answer.exact[0]), Number(answer.exact[1] ?? 1));
  const again = numberAnswer(e.a[0], e.a[1]);
  return JSON.stringify([again.kind, again.exact, again.text, again.latex]) ===
    JSON.stringify([answer.kind, answer.exact, answer.text, answer.latex])
    ? e
    : null;
}
/** 값 하나인 답의 크기. 꼴이 어긋나면 NaN 이라 어떤 비교도 거짓이 된다. */
export const amount = (answer: ArithmeticV2Answer): number => {
  const e = readValue(answer);
  return e ? value(e) : NaN;
};
const SPACE = ",\\ \\allowbreak ";
/** «극댓값: 3, 극솟값: 1/e» */
export const labels = (...names: readonly string[]) =>
  form(names.length, (parts, t) =>
    parts
      .map((s, i) =>
        t ? `{\\text{${names[i]}: }{${s}}}` : `${names[i]}: ${s}`,
      )
      .join(t ? SPACE : ", "),
  );
/** «a=2, b=e» */
export const named = (...names: readonly string[]) =>
  form(names.length, (parts, t) =>
    parts
      .map((s, i) => (t ? `{${names[i]}=${s}}` : `${names[i]}=${s}`))
      .join(t ? SPACE : ", "),
  );
/** «x=0 또는 x=ln 2» */
export const either = (name: string) =>
  form(null, (parts, t) =>
    parts
      .map((s) => (t ? `{${name}=${s}}` : `${name}=${s}`))
      .join(t ? "\\ \\text{또는}\\ \\allowbreak " : " 또는 "),
  );
/** 점 하나 또는 여럿의 좌표. */
export const POINTS = form(null, (parts, t) =>
  Array.from({ length: Math.ceil(parts.length / 2) }, (_, i) => {
    const [a, b] = [parts[2 * i], parts[2 * i + 1] ?? ""];
    return t ? `{\\left(${a},\\ ${b}\\right)}` : `(${a}, ${b})`;
  }).join(t ? SPACE : ", "),
);
export { words };

// ───────────────────────── 수치 검산 ─────────────────────────

/** 다섯 점 차분. */
export function differ(f: (x: number) => number, x: number, h = 1e-3) {
  return (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);
}
export const differ2 = (f: (x: number) => number, x: number, h = 4e-3) =>
  (-f(x - 2 * h) + 16 * f(x - h) - 30 * f(x) + 16 * f(x + h) - f(x + 2 * h)) /
  (12 * h * h);
export const nearly = (a: number, b: number, e = 1e-6) =>
  // 한쪽이 무한대면 «무한대 ≤ 무한대» 가 참이 되므로 먼저 거른다.
  Number.isFinite(a - b) &&
  Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
/** 걸음을 줄여도 그대로인 값만 믿는다. 끊긴 자리 곁은 NaN 이라 `agree` 가 건너뛴다. */
const steady = (f: (h: number) => number) =>
  nearly(f(1e-3), f(4e-4), 1e-7) ? f(4e-4) : NaN;
/** 두 함수가 자리마다 같은가. 정의되지 않은 자리는 건너뛰되 셋은 견준다. */
export function agree(
  f: (x: number) => number,
  g: (x: number) => number,
  points: readonly number[] = POINTS_WIDE,
  e = 1e-6,
): boolean {
  let seen = 0;
  for (const x of points) {
    const [a, b] = [f(x), g(x)];
    if (!Number.isFinite(b)) continue;
    if (!nearly(a, b, e)) return false;
    seen++;
  }
  return seen >= 3;
}
const POINTS_WIDE = [-2.3, -1.37, -0.61, 0.29, 0.83, 1.19, 1.71, 2.43, 3.3];
/** 가우스 – 르장드르 구적(칸마다 다섯 점). 끝점은 밟지 않는다. */
const NODES = [
  [0, 128 / 225],
  [Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
];
export function quadrature(
  f: (x: number) => number,
  a: number,
  b: number,
  cells = 64,
): number {
  const h = (b - a) / cells / 2;
  let sum = 0;
  for (let i = 0; i < cells; i++) {
    const m = a + h * (2 * i + 1);
    for (const [x, w] of NODES)
      sum += w * (x === 0 ? f(m) : f(m - h * x) + f(m + h * x));
  }
  return sum * h;
}
/** 끝에서 근호처럼 가파른 함수: x = a + (b − a)s²(3 − 2s) 로 바꿔 적분한다. */
export const smoothArea = (
  f: (x: number) => number,
  a: number,
  b: number,
  cells = 64,
) =>
  quadrature(
    (s) => f(a + (b - a) * s * s * (3 - 2 * s)) * (b - a) * 6 * s * (1 - s),
    0,
    1,
    cells,
  );
/** h → 0 의 값(1, h, h² … 로 펼쳐지는 것)을 리처드슨 외삽으로. */
export function settle(
  f: (h: number) => number,
  start = 1 / 8,
  rows = 7,
): number {
  let row: number[] = [];
  for (let i = 0; i < rows; i++) {
    const next = [f(start / 2 ** i)];
    for (let j = 0; j < row.length; j++)
      next.push(next[j] + (next[j] - row[j]) / (2 ** (j + 1) - 1));
    row = next;
  }
  return row[rows - 1];
}
/** x → c 의 극한. 양쪽이 같아야 한다. */
export function limitAt(f: (x: number) => number, c: number, start = 1 / 16) {
  const right = settle((h) => f(c + h), start);
  const left = settle((h) => f(c - h), start);
  return nearly(left, right, 1e-5) ? (left + right) / 2 : NaN;
}

// ───────────────────────── 유형 하나 ─────────────────────────

export type View = {
  /** 지시문. */
  ask: string;
  /** 발문의 식. */
  body: (t: boolean) => string;
  answer: () => ArithmeticV2Answer;
  /** `answer` 를 부르지 않고 발문의 식에서 확인한다. */
  check: (answer: ArithmeticV2Answer) => boolean;
};
type Rows = readonly number[][];
export const typesOf =
  (grade: ArithmeticGrade, strand: ArithmeticStrand, unit: string) =>
  (
    id: string,
    title: string,
    description: string,
    /** 조합을 거르는 목록은 함수로 적는다 — 처음 낼 때 한 번만 센다. */
    rows: Rows | (() => Rows),
    view: (p: readonly number[]) => View,
  ): ArithmeticV2Definition =>
    defineHigh({
      grade,
      strand,
      unit,
      id,
      title,
      description,
      domain: () => tuples(typeof rows === "function" ? rows() : rows),
      prompt: (p) => {
        const v = view(p);
        return both(v.body, v.ask);
      },
      solve: (p) => view(p).answer(),
      check: (p, answer) => view(p).check(answer),
    });
/** 함수를 미분하는 유형: 답은 손으로 적고, 발문의 함수를 차분해 견준다. */
export const derivativeView = (
  f: E,
  derivative: () => E,
  points?: readonly number[],
): View => ({
  ask: "함수를 미분하시오.",
  body: (t) => `y=${show(f, t)}`,
  answer: () => DERIVATIVE.write(derivative()),
  check(answer) {
    const v = DERIVATIVE.read(answer);
    return (
      v !== null &&
      agree(
        (x) => value(v[0], x),
        (x) => steady((h) => differ((s) => value(f, s), x, h)),
        points,
      )
    );
  },
});
