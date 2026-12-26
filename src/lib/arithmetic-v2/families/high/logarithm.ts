import type { ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  frac,
  given,
  numberAnswer,
  numberValue,
  poly,
  readFraction,
  shown,
} from "./algebraShared";
import { baseText, root } from "./exponent";
import { defineHigh, nonzero, range, tuples, once } from "./core";
import {
  agreesOnLine,
  intersect,
  oneIn,
  outsideOrBetween,
  point,
  rangeAnswer,
  ray,
  type Piece,
} from "./solutions";

const base = {
  grade: "대수" as const,
  strand: "지수·로그" as const,
  unit: "로그",
};
const VALUE = "값을 구하시오.";
const CALCULATE = "계산하시오.";

/** log_b x. 밑이 "10" 이면 밑을 적지 않는다(상용로그). */
export const log = (b: string, x: string, latex: boolean) =>
  latex
    ? `\\log${b === "10" ? "" : `_{${b}}`}{${x}}`
    : `log${b === "10" ? "" : `_(${b})`} ${x}`;
/** c^(n/d) 를 수 · 분수 · 근호로 적는다. */
export function powerText(c: number, n: number, d: number, latex: boolean) {
  const size = Math.abs(n);
  const body = d === 1 ? String(c ** size) : root(d, String(c ** size), latex);
  return n >= 0 ? body : latex ? `\\frac{1}{${body}}` : `1/${body}`;
}

const logDefinition = defineHigh({
  ...base,
  id: "alg-log-definition",
  title: "로그의 정의로 미지수 구하기",
  description: "로그를 지수로 고쳐 진수나 밑을 구합니다.",
  // [0, c, i, n, d] = log_(cⁱ) x = n/d · [1, c, j, n, d] = log_x cʲ = n/d
  domain: () =>
    tuples(
      [2, 3, 5, 6, 7, 10].flatMap((c) =>
        nonzero(4).flatMap((i) =>
          nonzero(4).flatMap((n) =>
            [1, 2, 3].flatMap((d) => {
              if (!coprime(n, d) || c ** Math.abs(i) > 1000) return [];
              // 정의를 한 번 읽으면 끝나는 것(값이 1)은 뺀다.
              if (n === d) return [];
              const rows: number[][] = [];
              const x = (i * n) / d;
              if (
                Number.isInteger(x) &&
                c ** Math.abs(x) <= 1000 &&
                c ** Math.abs(i) <= 100
              )
                rows.push([0, c, i, n, d]);
              const b = (i * d) / n;
              if (Number.isInteger(b) && c ** Math.abs(b) <= 125)
                rows.push([1, c, i, n, d]);
              return rows;
            }),
          ),
        ),
      ),
    ),
  prompt: ([mode, c, i, n, d]) =>
    both((t) => {
      const known = powerText(c, i, 1, t);
      const left = mode ? log("x", known, t) : log(known, "x", t);
      return `${left}=${frac(n, d, t)}`;
    }, "다음 등식을 만족시키는 $x$의 값을 구하시오."),
  solve([mode, c, i, n, d]) {
    const e = mode ? (i * d) / n : (i * n) / d;
    return e >= 0 ? numberAnswer(c ** e) : numberAnswer(1, c ** -e);
  },
  // 지수로 고친 등식을 정수로 견준다: x^d = 밑^n, 또는 x^n = 진수^d.
  check([mode, c, i, n, d], answer) {
    const v = readFraction(answer);
    if (!v || v[0] <= BigInt(0) || v[0] === v[1]) return false;
    const up = ([a, b]: readonly [bigint, bigint], e: number) =>
      e >= 0
        ? ([a ** BigInt(e), b ** BigInt(e)] as const)
        : ([b ** BigInt(-e), a ** BigInt(-e)] as const);
    const given = up([BigInt(c), BigInt(1)], i);
    const [l, r] = mode ? [up(v, n), up(given, d)] : [up(v, d), up(given, n)];
    return l[0] * r[1] === l[1] * r[0];
  },
});

const logValue = defineHigh({
  ...base,
  id: "alg-log-value",
  title: "로그의 값",
  description: "밑과 진수를 같은 수의 거듭제곱으로 나타냅니다.",
  // log_(c^(i/s)) c^(j/r)
  domain: () =>
    tuples(
      [2, 3, 5, 6, 7].flatMap((c) =>
        nonzero(4).flatMap((i) =>
          [1, 2].flatMap((s) =>
            nonzero(6).flatMap((j) =>
              [1, 2, 3]
                .filter(
                  (r) =>
                    coprime(i, s) &&
                    coprime(j, r) &&
                    c ** Math.abs(i) <= 36 &&
                    c ** Math.abs(j) <= 256 &&
                    (s === 1 || i > 0) &&
                    !(i === j && s === r) &&
                    // 근호가 두 곳에 있는 것과 싱거운 것은 줄인다.
                    (s === 1 || r === 1 || oneIn(3, c, i, j, r)),
                )
                .map((r) => [c, i, s, j, r]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([c, i, s, j, r]) =>
    both(
      (t) =>
        t
          ? `\\log_{${powerText(c, i, s, t)}}{${powerText(c, j, r, t)}}`
          : `log_(${powerText(c, i, s, t)}) ${powerText(c, j, r, t)}`,
      VALUE,
    ),
  solve: ([, i, s, j, r]) => numberAnswer(j * s, r * i),
  check: ([c, i, s, j, r], answer) =>
    close(numberValue(answer), Math.log(c ** (j / r)) / Math.log(c ** (i / s))),
});

const logDomain = defineHigh({
  ...base,
  id: "alg-log-domain",
  title: "로그가 정의될 조건",
  description: "밑은 1이 아닌 양수, 진수는 양수입니다.",
  // [0, c, p, q] = log_c (x−p)(x−q) · [1, a, p, q] = log_(x−a) (x−p)(q−x) · [2, a, q, 0] = log_(x−a) (q−x)
  domain: () =>
    tuples([
      ...[2, 3, 5].flatMap((c) =>
        range(-6, 5).flatMap((p) =>
          range(p + 1, 7)
            .filter((r) => oneIn(3, c, p, r))
            .map((r) => [0, c, p, r]),
        ),
      ),
      ...range(-4, 5).flatMap((a) => [
        ...range(-5, 5).flatMap((p) =>
          range(p + 2, 8)
            .filter(
              (r) =>
                r > a + 1 &&
                r - p <= 7 &&
                // 밑의 조건이 답을 바꾸는 것을 앞세운다.
                (a > p || a + 1 > p || oneIn(5, a, p, r)),
            )
            .map((r) => [1, a, p, r]),
        ),
        ...range(a + 2, 9).map((r) => [2, a, r, 0]),
      ]),
    ]),
  prompt: ([mode, a, p, r]) =>
    both((t) => {
      const write = (b: string, x: string) =>
        t ? `\\log_{${b}}{(${x})}` : `log_(${b}) (${x})`;
      if (mode === 0) return write(String(a), poly([1, -p - r, p * r], t));
      const shifted = poly([1, -a], t);
      return mode === 1
        ? write(shifted, poly([-1, p + r, -p * r], t))
        : write(shifted, poly([-1, p], t));
    }, "다음 로그가 정의되도록 하는 실수 $x$의 값의 범위를 구하시오."),
  solve([mode, a, p, r]) {
    if (mode === 0) return rangeAnswer(outsideOrBetween(2, point(p), point(r)));
    const inside: Piece[] =
      mode === 1 ? outsideOrBetween(0, point(p), point(r)) : [ray(0, point(p))];
    const baseOk: Piece[] = [
      [point(a), false, point(a + 1), false],
      ray(2, point(a + 1)),
    ];
    return rangeAnswer(intersect(inside, baseOk));
  },
  check: ([mode, a, p, r], answer) =>
    agreesOnLine(answer, (x, m) => {
      if (mode === 0) return (x - p * m) * (x - r * m) > 0;
      const b = x - a * m;
      if (b <= 0 || b === m) return false;
      return mode === 1 ? (x - p * m) * (r * m - x) > 0 : p * m - x > 0;
    }),
});

/** [밑, 2·계수, 진수, …] — 계수는 1/2 · 1 · 2 · 3, 부호는 앞에 쓴다. */
const twice = (k: number) => 2 * k;
const LAW_SHAPES = [
  [1, 1],
  [1, -1],
  [2, -1],
  [1, -2],
  [2, 1],
  [0.5, 1],
  [0.5, -1],
  [1, -0.5],
  [3, -1],
];
const isPowerOf = (n: number, b: number): boolean =>
  n === 1 || (n % b === 0 && isPowerOf(n / b, b));
/** Π 진수^(2·계수) = b^e 인 e. 아니면 null. */
function lawExponent(b: number, terms: readonly number[]): number | null {
  let v = 1;
  for (let i = 0; i < terms.length; i += 2) v *= terms[i + 1] ** terms[i];
  const e = Math.round(Math.log(v) / Math.log(b));
  return Math.abs(v / b ** e - 1) < 1e-9 ? e : null;
}
const LAW_ROWS: () => number[][] = once(() =>
  [2, 3, 5, 6, 10].flatMap((b) => {
    const rows: number[][] = [];
    const numbers = range(2, 100).filter((n) => !isPowerOf(n, b));
    for (const [i, shape] of LAW_SHAPES.entries())
      for (const x of numbers)
        for (const y of numbers) {
          if (x === y || (shape[0] === shape[1] && x > y)) continue;
          if (shape[0] === 3 && x > 12) continue;
          if (Math.abs(shape[0]) === 2 && x > 20) continue;
          const terms = [twice(shape[0]), x, twice(shape[1]), y];
          const e = lawExponent(b, terms);
          if (e === null || e < -4 || !oneIn(2, b, i, x, y)) continue;
          rows.push([b, ...terms]);
        }
    const small = numbers.filter((n) => n <= 60);
    for (const x of small)
      for (const y of small)
        for (const z of small)
          for (const shape of [
            [1, 1, -1],
            [1, -1, 1],
            [1, 1, -2],
            [2, 1, -1],
            [1, -2, 1],
          ]) {
            if (
              x === y ||
              y === z ||
              x === z ||
              !oneIn(9, b, x, y, z, shape[1])
            )
              continue;
            if (shape.some((k, i) => Math.abs(k) === 2 && [x, y, z][i] > 12))
              continue;
            const terms = [x, y, z].flatMap((n, i) => [twice(shape[i]), n]);
            const e = lawExponent(b, terms);
            if (e !== null && e >= -4) rows.push([b, ...terms]);
          }
    return rows;
  }),
);
const logLaws = defineHigh({
  ...base,
  id: "alg-log-laws",
  title: "로그의 성질을 이용한 계산",
  description: "계수를 진수의 지수로 옮기고 하나의 로그로 모읍니다.",
  domain: () => tuples(LAW_ROWS()),
  prompt: ([b, ...terms]) =>
    both((t) => {
      let out = "";
      for (let i = 0; i < terms.length; i += 2) {
        const [k, x] = [terms[i], terms[i + 1]];
        const size = Math.abs(k);
        const c = size === 2 ? "" : frac(size, 2, t);
        const sign = k < 0 ? (out ? " - " : "-") : out ? " + " : "";
        out += `${sign}${size === 1 && !t ? `(${c})` : c}${log(String(b), String(x), t)}`;
      }
      return out;
    }, CALCULATE),
  solve: ([b, ...terms]) => numberAnswer(lawExponent(b, terms)!, 2),
  // 진수의 거듭제곱을 정수로 곱해 b 의 거듭제곱과 견준다.
  check([b, ...terms], answer) {
    const v = readFraction(answer);
    if (!v) return false;
    const e = (v[0] * BigInt(2)) / v[1];
    if (e * v[1] !== v[0] * BigInt(2)) return false;
    let [top, bottom] = [BigInt(1), BigInt(1)];
    const put = (n: number, k: bigint) => {
      if (k > BigInt(0)) top *= BigInt(n) ** k;
      else bottom *= BigInt(n) ** -k;
    };
    for (let i = 0; i < terms.length; i += 2)
      put(terms[i + 1], BigInt(terms[i]));
    put(b, -e);
    return top === bottom;
  },
});

const PRIMES = [2, 3, 5, 7];
const plainLog = (b: number, x: number, t: boolean) =>
  t ? `\\log_{${b}}{${x}}` : `log_(${b}) ${x}`;
const baseChange = defineHigh({
  ...base,
  id: "alg-log-base-change",
  title: "밑의 변환으로 로그의 곱 계산하기",
  description: "밑을 같게 고치면 분자와 분모가 약분됩니다.",
  // [0, p, i, j, r, k, l] = log_(pⁱ) rʲ · log_(rᵏ) pˡ
  // [1, p, r, s, i, j, k] = log_p rⁱ · log_r sʲ · log_s pᵏ · [2, p, i, j, b, 0, 0] = log_b pⁱ / log_b pʲ
  domain: () =>
    tuples([
      ...PRIMES.flatMap((p) =>
        PRIMES.flatMap((r) =>
          [1, 2, 3].flatMap((i) =>
            [1, 2, 3].flatMap((j) =>
              [1, 2, 3].flatMap((k) =>
                [1, 2, 3, 4]
                  .filter(
                    (l) =>
                      p !== r &&
                      [p ** i, r ** j, r ** k, p ** l].every((n) => n <= 81) &&
                      j * l !== i * k &&
                      oneIn(2, p, r, i, j, k, l),
                  )
                  .map((l) => [0, p, i, j, r, k, l]),
              ),
            ),
          ),
        ),
      ),
      ...PRIMES.flatMap((p) =>
        PRIMES.flatMap((r) =>
          PRIMES.flatMap((s) =>
            [1, 2, 3].flatMap((i) =>
              [1, 2, 3].flatMap((j) =>
                [1, 2, 3, 4]
                  .filter(
                    (k) =>
                      new Set([p, r, s]).size === 3 &&
                      [r ** i, s ** j, p ** k].every((n) => n <= 64) &&
                      i * j * k > 1 &&
                      oneIn(2, p, r, s, i, j, k),
                  )
                  .map((k) => [1, p, r, s, i, j, k]),
              ),
            ),
          ),
        ),
      ),
      ...PRIMES.flatMap((p) =>
        range(1, 6).flatMap((i) =>
          range(1, 4).flatMap((j) =>
            PRIMES.filter(
              (b) =>
                b !== p &&
                i !== j &&
                p ** i <= 128 &&
                p ** j <= 64 &&
                oneIn(2, p, i, j, b),
            ).map((b) => [2, p, i, j, b, 0, 0]),
          ),
        ),
      ),
    ]),
  prompt: ([mode, ...v]) =>
    both((t) => {
      const mul = t ? " \\times " : "×";
      if (mode === 0) {
        const [p, i, j, r, k, l] = v;
        return `${plainLog(p ** i, r ** j, t)}${mul}${plainLog(r ** k, p ** l, t)}`;
      }
      if (mode === 1) {
        const [p, r, s, i, j, k] = v;
        return [
          plainLog(p, r ** i, t),
          plainLog(r, s ** j, t),
          plainLog(s, p ** k, t),
        ].join(mul);
      }
      const [p, i, j, b] = v;
      const [top, bottom] = [plainLog(b, p ** i, t), plainLog(b, p ** j, t)];
      return t ? `\\frac{${top}}{${bottom}}` : `(${top})/(${bottom})`;
    }, CALCULATE),
  solve([mode, ...v]) {
    if (mode === 0) return numberAnswer(v[2] * v[5], v[1] * v[4]);
    if (mode === 1) return numberAnswer(v[3] * v[4] * v[5]);
    return numberAnswer(v[1], v[2]);
  },
  check([mode, ...v], answer) {
    const lg = (b: number, x: number) => Math.log(x) / Math.log(b);
    const [a, b, c, d, e, f] = v;
    const value =
      mode === 0
        ? lg(a ** b, d ** c) * lg(d ** e, a ** f)
        : mode === 1
          ? lg(a, b ** d) * lg(b, c ** e) * lg(c, a ** f)
          : lg(d, a ** b) / lg(d, a ** c);
    return close(numberValue(answer), value);
  },
});

const logMixed = defineHigh({
  ...base,
  id: "alg-log-mixed-bases",
  title: "밑이 다른 로그의 합과 곱",
  description: "밑의 지수를 앞으로 꺼내 같은 로그로 모읍니다.",
  // (log_p rᵃ ± log_(pᵐ) rᵇ)(log_r pᶜ ± log_(rⁿ) pᵈ)
  domain: () =>
    tuples(
      [
        [2, 3],
        [3, 2],
        [2, 5],
        [5, 2],
        [3, 5],
        [2, 7],
      ].flatMap(([p, r]) =>
        [1, 2].flatMap((a) =>
          [2, 3].flatMap((m) =>
            [1, -1].flatMap((s) =>
              [1, 2, 3].flatMap((b) =>
                [1, 2, 3].flatMap((c) =>
                  [2, 3].flatMap((n) =>
                    [1, -1].flatMap((u) =>
                      [1, 2, 3]
                        .filter(
                          (d) =>
                            [
                              r ** a,
                              p ** m,
                              r ** b,
                              p ** c,
                              r ** n,
                              p ** d,
                            ].every((x) => x <= 32) &&
                            a * m + s * b !== 0 &&
                            c * n + u * d !== 0 &&
                            oneIn(2, p, a, m, s, b, c, n, u, d),
                        )
                        .map((d) => [p, r, a, m, s, b, c, n, u, d]),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([p, r, a, m, s, b, c, n, u, d]) =>
    both((t) => {
      const pair = (x: string, sign: number, y: string) => {
        const body = `${x} ${sign > 0 ? "+" : "-"} ${y}`;
        return t ? `{\\left(${body}\\right)}` : `(${body})`;
      };
      return (
        pair(plainLog(p, r ** a, t), s, plainLog(p ** m, r ** b, t)) +
        (t ? "\\allowbreak " : "") +
        pair(plainLog(r, p ** c, t), u, plainLog(r ** n, p ** d, t))
      );
    }, CALCULATE),
  solve: ([, , a, m, s, b, c, n, u, d]) =>
    numberAnswer((a * m + s * b) * (c * n + u * d), m * n),
  check([p, r, a, m, s, b, c, n, u, d], answer) {
    const lg = (x: number, y: number) => Math.log(y) / Math.log(x);
    return close(
      numberValue(answer),
      (lg(p, r ** a) + s * lg(p ** m, r ** b)) *
        (lg(r, p ** c) + u * lg(r ** n, p ** d)),
    );
  },
});

const logInExponent = defineHigh({
  ...base,
  id: "alg-log-in-exponent",
  title: "지수에 로그가 있는 식의 값",
  description: "밑과 로그의 밑을 같게 고칩니다.",
  // [0, c, i, j, k] = (cⁱ)^(log_(cʲ) k) · [1, c, m, k, 0] = c^(m log_c k)
  // [2, c, n, k, 0] = c^(n + log_c k) · [3, c, s, x, y] = c^(log_c x ± log_c y)
  domain: () =>
    tuples(
      [2, 3, 5, 7].flatMap((c) => [
        ...[1, 2, 3].flatMap((i) =>
          [1, 2, 3].flatMap((j) =>
            range(2, 27)
              .filter((k) => {
                const v = k ** (i / j);
                return (
                  !(i === 1 && j === 1) &&
                  !(i === j && k > 7) &&
                  Math.abs(v - Math.round(v)) < 1e-9 &&
                  v <= 125 &&
                  c ** Math.max(i, j) <= 64 &&
                  k % c !== 0
                );
              })
              .map((k) => [0, c, i, j, k]),
          ),
        ),
        ...[-2, -1, 2, 3].flatMap((m) =>
          [2, 3, 4, 5, 6, 7]
            .filter((k) => k % c !== 0 && k ** Math.abs(m) <= 125)
            .map((k) => [1, c, m, k, 0]),
        ),
        ...[1, 2, 3, -1].flatMap((n) =>
          [2, 3, 5, 7, 11]
            .filter((k) => k !== c && c ** Math.abs(n) * k <= 100)
            .map((k) => [2, c, n, k, 0]),
        ),
        ...[1, -1].flatMap((s) =>
          range(2, 12).flatMap((x) =>
            range(2, 6)
              .filter(
                (y) =>
                  x !== y &&
                  // 진수가 밑의 거듭제곱이면 로그가 바로 정수가 된다.
                  ![x, y].some((n) => [c, c * c, c ** 3].includes(n)) &&
                  oneIn(3, c, s, x, y),
              )
              .map((y) => [3, c, s, x, y]),
          ),
        ),
      ]),
    ),
  prompt: ([mode, c, a, b, k]) =>
    both((t) => {
      const e =
        mode === 0
          ? plainLog(c ** b, k, t)
          : mode === 1
            ? `${a === -1 ? "-" : a}${plainLog(c, b, t)}`
            : mode === 2
              ? `${a} + ${plainLog(c, b, t)}`
              : `${plainLog(c, b, t)} ${a > 0 ? "+" : "-"} ${plainLog(c, k, t)}`;
      const bottom = mode === 0 ? c ** a : c;
      return t ? `${bottom}^{${e}}` : `${bottom}^(${e})`;
    }, VALUE),
  solve([mode, c, a, b, k]) {
    if (mode === 0) return numberAnswer(Math.round(k ** (a / b)));
    if (mode === 1)
      return a > 0 ? numberAnswer(b ** a) : numberAnswer(1, b ** -a);
    if (mode === 2)
      return a > 0 ? numberAnswer(c ** a * b) : numberAnswer(b, c ** -a);
    return a > 0 ? numberAnswer(b * k) : numberAnswer(b, k);
  },
  check([mode, c, a, b, k], answer) {
    const lg = (x: number, y: number) => Math.log(y) / Math.log(x);
    const value =
      mode === 0
        ? (c ** a) ** lg(c ** b, k)
        : mode === 1
          ? c ** (a * lg(c, b))
          : mode === 2
            ? c ** (a + lg(c, b))
            : c ** (lg(c, b) + a * lg(c, k));
    return close(numberValue(answer), value);
  },
});

// ───────────────────────── 로그를 문자로 나타내기 ─────────────────────────

/** x a + y b + z. 앞이 음수이고 상수가 양수면 상수를 앞에 쓴다(1 − a). */
function combination(x: number, y: number, z: number): string {
  const parts: [number, string][] = [
    [x, "a"],
    [y, "b"],
    [z, ""],
  ];
  const used = parts.filter(([k]) => k !== 0);
  if (!used.length) return "0";
  if (used[0][0] < 0) {
    const at = used.findIndex(([k]) => k > 0);
    if (at > 0) used.unshift(...used.splice(at, 1));
  }
  return used
    .map(([k, name], i) => {
      const size = Math.abs(k);
      const body = name && size === 1 ? name : `${size}${name}`;
      return `${k < 0 ? (i ? " - " : "-") : i ? " + " : ""}${body}`;
    })
    .join("");
}
/** 2ⁱ3ʲ5ᵏ 의 상용로그의 a, b, 1 의 계수. log 5 = 1 − a. */
const smooth = (n: number) => {
  const e = [2, 3, 5].map((p) => {
    let k = 0;
    while (n % p === 0) {
      n /= p;
      k++;
    }
    return k;
  });
  return n === 1 ? [e[0] - e[2], e[1], e[2]] : null;
};
const A = Math.log10(2);
const B = Math.log10(3);
const combined = shown("expression", ([x, y, z]) => combination(x, y, z));
const logInTerms = defineHigh({
  ...base,
  id: "alg-log-in-terms",
  title: "상용로그를 문자로 나타내기",
  description: "진수를 소인수분해하고, 5는 10을 2로 나눈 것으로 봅니다.",
  // log (n/d)
  domain: () =>
    tuples(
      range(2, 200).flatMap((n) =>
        range(1, 25)
          .filter((d) => {
            const [x, y] = [smooth(n), smooth(d)];
            if (!x || !y || !coprime(n, d) || n === d) return false;
            if (d > 1 && !oneIn(3, n, d)) return false;
            const v = x.map((e, i) => e - y[i]);
            return v.filter((e) => e !== 0).length >= 2;
          })
          .map((d) => [n, d]),
      ),
    ),
  prompt: ([n, d]) =>
    both(
      (t) => log("10", frac(n, d, t), t),
      "$\\log{2}=a$, $\\log{3}=b$일 때, 다음 로그를 $a$, $b$로 나타내시오.",
    ),
  solve([n, d]) {
    const [x, y] = [smooth(n)!, smooth(d)!];
    return combined.write(...x.map((e, i) => e - y[i]));
  },
  check([n, d], answer) {
    const v = combined.read(answer);
    return (
      v !== null &&
      v.length === 3 &&
      close(v[0] * A + v[1] * B + v[2], Math.log10(n) - Math.log10(d))
    );
  },
});

const quotient = shown(
  "expression",
  (v, latex) => {
    const [top, bottom] = [
      combination(v[0], v[1], v[2]),
      combination(v[3], v[4], v[5]),
    ];
    return latex ? `\\frac{${top}}{${bottom}}` : `(${top})/(${bottom})`;
  },
  (v) => v.length === 6 && coprime(...v),
);
const logQuotient = defineHigh({
  ...base,
  id: "alg-log-in-terms-quotient",
  title: "밑을 바꾸어 로그를 문자로 나타내기",
  description: "밑을 10으로 바꾼 뒤 분자와 분모를 문자로 나타냅니다.",
  domain: () =>
    tuples(
      range(2, 60).flatMap((b) =>
        range(2, 100)
          .filter((x) => {
            const [u, v] = [smooth(b), smooth(x)];
            if (!u || !v || b === x || b % 10 === 0 || b > 25) return false;
            // 분자와 분모가 비례하면 수가 된다.
            const parallel = [0, 1, 2].every((i) =>
              [0, 1, 2].every((j) => u[i] * v[j] === u[j] * v[i]),
            );
            return !parallel && oneIn(2, b, x);
          })
          .map((x) => [b, x]),
      ),
    ),
  prompt: ([b, x]) =>
    both(
      (t) => plainLog(b, x, t),
      "$\\log{2}=a$, $\\log{3}=b$일 때, 다음 로그를 $a$, $b$로 나타내시오.",
    ),
  solve([b, x]) {
    const v = [...smooth(x)!, ...smooth(b)!];
    let g = v.reduce((m, n) => {
      let [s, t] = [Math.abs(m), Math.abs(n)];
      while (t) [s, t] = [t, s % t];
      return s;
    }, 0);
    // 분모의 첫 글자가 음수로만 되어 있을 일은 없다(밑이 1 보다 크다).
    g ||= 1;
    return quotient.write(...v.map((n) => n / g));
  },
  check([b, x], answer) {
    const v = quotient.read(answer);
    if (!v) return false;
    const at = (i: number) => v[i] * A + v[i + 1] * B + v[i + 2];
    return at(3) > 0 && close(at(0) / at(3), Math.log(x) / Math.log(b));
  },
});

// ───────────────────────── 상용로그 ─────────────────────────

const commonLog = defineHigh({
  ...base,
  id: "alg-common-log-value",
  title: "상용로그의 값",
  description: "진수를 10의 거듭제곱으로 나타냅니다.",
  // [w, n, d, 꼴] = 10^(w + n/d) — 꼴 0: 수 · 분수, 1: 소수
  domain: () =>
    tuples([
      ...[1, 2, 3, 4, 5].map((w) => [w, 0, 1, 0]),
      ...[-1, -2, -3, -4, -5].flatMap((w) => [
        [w, 0, 1, 0],
        [w, 0, 1, 1],
      ]),
      ...range(-3, 3).flatMap((w) =>
        [2, 3, 4, 5].flatMap((d) =>
          range(1, d - 1)
            .filter((n) => coprime(n, d))
            .map((n) => [w, n, d, 0]),
        ),
      ),
    ]),
  prompt: ([w, n, d, style]) =>
    both((t) => {
      const zeros = "0".repeat(Math.abs(w));
      if (style) return log("10", `0.${zeros.slice(1)}1`, t);
      const radical = n ? root(d, String(10 ** n), t) : "";
      if (w === 0) return log("10", radical, t);
      const whole = `1${zeros}`;
      if (w > 0) return log("10", `${whole}${radical}`, t);
      const top = radical || "1";
      return log("10", t ? `\\frac{${top}}{${whole}}` : `(${top}/${whole})`, t);
    }, VALUE),
  solve: ([w, n, d]) => numberAnswer(w * d + n, d),
  check: ([w, n, d], answer) =>
    close(numberValue(answer), Math.log10(10 ** w * 10 ** (n / d))),
});

/** v/10^s 를 소수로. */
const decimal = (v: number, s: number) => {
  const size = String(Math.abs(v)).padStart(s + 1, "0");
  const body =
    s > 0
      ? `${size.slice(0, -s)}.${size.slice(-s)}`.replace(/\.?0+$/, "")
      : size;
  return `${v < 0 ? "-" : ""}${body}`;
};
/** 정규형 [수, 소수 자릿수]. */
const decimalShown = shown(
  "decimal",
  ([v, s]) => decimal(v, s),
  ([, s]) => s >= 0 && s <= 8,
);
const table = (v: number) => Math.round(Math.log10(v / 100) * 10000);
const logTable = defineHigh({
  ...base,
  id: "alg-common-log-table",
  title: "상용로그표의 값을 이용한 계산",
  description: "진수를 주어진 수와 10의 거듭제곱의 곱으로 나타냅니다.",
  // [0, v, m] = log(v/100) 로 log(v/100 · 10ᵐ) · [1, v, m] = 거꾸로 진수
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        range(101, 999)
          .filter(
            (v) => v % 10 !== 0 && table(v) % 10 !== 0 && oneIn(7, mode, v),
          )
          .flatMap((v) =>
            [-3, -2, -1, 1, 2, 3, 4]
              .filter((m) => oneIn(3, v, m, mode))
              .map((m) => [mode, v, m]),
          ),
      ),
    ),
  prompt: ([mode, v, m]) =>
    both(
      (t) => {
        const x = m >= 2 ? String(v * 10 ** (m - 2)) : decimal(v, 2 - m);
        return mode
          ? `${log("10", "x", t)}=${decimal(table(v) + m * 10000, 4)}`
          : log("10", x, t);
      },
      `${given(`${log("10", decimal(v, 2), true)}=${decimal(table(v), 4)}`)}일 때, ${
        mode
          ? "다음 등식을 만족시키는 $x$의 값을 구하시오."
          : "다음 로그의 값을 구하시오."
      }`,
    ),
  solve: ([mode, v, m]) =>
    mode
      ? m >= 2
        ? decimalShown.write(v * 10 ** (m - 2), 0)
        : decimalShown.write(v, 2 - m)
      : decimalShown.write(table(v) + m * 10000, 4),
  // 실제 상용로그와 소수 넷째 자리까지 견준다.
  check([mode, v, m], answer) {
    const read = decimalShown.read(answer);
    if (!read) return false;
    const value = read[0] / 10 ** read[1];
    return mode
      ? read[1] === Math.max(0, 2 - m) &&
          close(value * 100, v * 10 ** m) &&
          Math.abs(Math.log10(value) - (table(v) / 10000 + m)) < 6e-5
      : read[1] === 4 &&
          Math.abs(value - Math.log10((v / 100) * 10 ** m)) < 6e-5;
  },
});

const digitCount = shown("expression", ([n], latex) =>
  latex ? `${n}\\text{자리}` : `${n}자리`,
);
const digitPlace = shown("expression", ([n], latex) =>
  latex ? `\\text{소수점 아래 }${n}\\text{째 자리}` : `소수점 아래 ${n}째 자리`,
);
/** log 2 = 0.3010, log 3 = 0.4771 로 구한 상용로그의 10000 배. */
const roughLog = (b: number) => {
  const [x, y, z] = smooth(b)!;
  return x * 3010 + y * 4771 + z * 10000;
};
const GIVEN_LOGS = "(단, $\\log{2}=0.3010$, $\\log{3}=0.4771$)";
const digits = defineHigh({
  ...base,
  id: "alg-common-log-digits",
  title: "상용로그로 자릿수 구하기",
  description: "상용로그의 값에서 자릿수를 읽습니다.",
  // [0, b, n] = bⁿ 의 자릿수 · [1, b, n] = (1/b)ⁿ 의 처음으로 0 이 아닌 자리
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [2, 3, 5, 6, 12, 15, 18].flatMap((b) =>
          range(10, 60)
            .filter((n) => {
              const rough = Math.floor((roughLog(b) * n) / 10000) + 1;
              const real = String(BigInt(b) ** BigInt(n)).length;
              return (
                rough === real &&
                real >= 7 &&
                real <= 40 &&
                oneIn(2, mode, b, n)
              );
            })
            .map((n) => [mode, b, n]),
        ),
      ),
    ),
  prompt: ([mode, b, n]) =>
    both(
      (t) => {
        const body = mode ? baseText(1, b, t) : String(b);
        return t ? `${body}^{${n}}` : `${body}^${n}`;
      },
      mode
        ? `다음 수를 소수로 나타낼 때, 소수점 아래 몇째 자리에서 처음으로 0이 아닌 숫자가 나타나는지 구하시오. ${GIVEN_LOGS}`
        : `다음 수가 몇 자리의 정수인지 구하시오. ${GIVEN_LOGS}`,
    ),
  solve([mode, b, n]) {
    const count = Math.floor((roughLog(b) * n) / 10000) + 1;
    return mode ? digitPlace.write(count) : digitCount.write(count);
  },
  // 거듭제곱을 실제로 곱해 10 의 거듭제곱과 견준다.
  check([mode, b, n], answer) {
    const v = (mode ? digitPlace : digitCount).read(answer);
    if (!v || v.length !== 1 || v[0] < 1) return false;
    const value = BigInt(b) ** BigInt(n);
    const ten = BigInt(10);
    return ten ** BigInt(v[0] - 1) <= value && value < ten ** BigInt(v[0]);
  },
});

const logRoots = defineHigh({
  ...base,
  id: "alg-log-quadratic-roots",
  title: "이차방정식의 근이 로그일 때의 식의 값",
  description: "근과 계수의 관계로 로그의 합과 곱을 구합니다.",
  // x² − px + r = 0 의 두 근이 log_c α, log_c β
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [2, 3, 5, 10].flatMap((c) =>
          range(mode ? -7 : 1, 7).flatMap((p) =>
            nonzero(7)
              .filter(
                (r) =>
                  p !== 0 &&
                  p * p > 4 * r &&
                  (mode ? c === 10 : c ** p <= 1000) &&
                  (mode || oneIn(5, c, p, r)),
              )
              .map((r) => [mode, c, p, r]),
          ),
        ),
      ),
    ),
  prompt([mode, c, p, r]) {
    const name = (x: string) => `$${log(String(c), `\\${x}`, true)}$`;
    return both(
      (t) =>
        mode
          ? t
            ? "\\log_{\\alpha}{\\beta} + \\log_{\\beta}{\\alpha}"
            : "log_α β + log_β α"
          : t
            ? "\\alpha\\beta"
            : "αβ",
      `이차방정식 $${poly([1, -p, r], true)}=0$의 두 근이 ${name("alpha")}, ${name("beta")}일 때, 다음 식의 값을 구하시오.`,
    );
  },
  solve: ([mode, c, p, r]) =>
    mode ? numberAnswer(p * p - 2 * r, r) : numberAnswer(c ** p),
  // 근의 공식으로 두 근을 구해 α, β 를 직접 만든다.
  check([mode, c, p, r], answer) {
    const s = Math.sqrt(p * p - 4 * r);
    const [u, v] = [(p + s) / 2, (p - s) / 2];
    const [alpha, beta] = [c ** u, c ** v];
    const value = mode
      ? Math.log(beta) / Math.log(alpha) + Math.log(alpha) / Math.log(beta)
      : alpha * beta;
    return close(numberValue(answer), value);
  },
});

export const HIGH_LOGARITHM_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  logDefinition,
  logValue,
  logDomain,
  logLaws,
  baseChange,
  logMixed,
  logInExponent,
  logInTerms,
  logQuotient,
  commonLog,
  logTable,
  digits,
  logRoots,
];
