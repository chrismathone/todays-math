import type { ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  frac,
  given,
  lowest,
  numberAnswer,
  numberValue,
  plus,
  q,
  type Q,
  readFraction,
  shown,
  times,
} from "./algebraShared";
import { defineHigh, nonzero, range, tuples, once } from "./core";
import { oneIn } from "./solutions";

const base = {
  grade: "대수" as const,
  strand: "지수·로그" as const,
  unit: "지수",
};
const VALUE = "값을 구하시오.";
const CALCULATE = "계산하시오.";
const ONE = BigInt(1);
const pow = (n: number | bigint, e: number) => BigInt(n) ** BigInt(e);
const isPower = (n: number, e: number) => Math.round(n ** (1 / e)) ** e === n;

/** ⁿ√(안) */
export const root = (n: number, inside: string, latex: boolean) =>
  latex
    ? `\\sqrt${n === 2 ? "" : `[${n}]`}{${inside}}`
    : n === 2
      ? `√(${inside})`
      : `${n}√(${inside})`;
/** 밑^(n/d). 지수가 1 이면 밑만. */
export const power = (name: string, n: number, d: number, latex: boolean) =>
  n === d
    ? name
    : latex
      ? `${name}^{${frac(n, d, true)}}`
      : `${name}^${d === 1 && n > 0 ? n : `(${frac(n, d, false)})`}`;
/** 거듭제곱할 수: 음수 · 분수면 괄호를 두른다. */
export const baseText = (n: number, d: number, latex: boolean) => {
  const body = frac(n, d, latex);
  if (d === 1 && n >= 0) return body;
  return latex ? `\\left(${body}\\right)` : `(${body})`;
};

// ───────────────────────── 거듭제곱근 ─────────────────────────

/** [앞 부호, n, 안의 부호, p, q] = ±ⁿ√(±pⁿ/qⁿ) */
const ROOTS = once(() =>
  [3, 4, 5, 6].flatMap((n) =>
    range(1, 10).flatMap((p) =>
      range(1, 5).flatMap((den) =>
        [1, -1].flatMap((front) =>
          (n % 2 ? [1, -1] : [1])
            .filter(
              () =>
                p !== den &&
                coprime(p, den) &&
                p ** n <= 1024 &&
                den ** n <= 1024 &&
                // 앞의 − 는 짝수 제곱근에서만 둔다.
                (front > 0 || n % 2 === 0),
            )
            .map((inner) => [front, n, inner, p, den]),
        ),
      ),
    ),
  ),
);
const rootValue = defineHigh({
  ...base,
  id: "alg-root-value",
  title: "거듭제곱근의 값",
  description: "어떤 수를 거듭제곱해야 근호 안의 수가 되는지 찾습니다.",
  domain: () => tuples(ROOTS()),
  prompt: ([front, n, inner, p, den]) =>
    both(
      (t) =>
        `${front < 0 ? "-" : ""}${root(n, frac(inner * p ** n, den ** n, t), t)}`,
      VALUE,
    ),
  solve: ([front, , inner, p, den]) => numberAnswer(front * inner * p, den),
  // 앞의 부호를 떼고 n 제곱한다. 짝수 제곱근은 양수여야 한다.
  check([front, n, inner, p, den], answer) {
    const v = readFraction(answer);
    if (!v) return false;
    const top = BigInt(front) * v[0];
    return (
      (n % 2 === 1 || top > BigInt(0)) &&
      top ** BigInt(n) * pow(den, n) ===
        BigInt(inner) * pow(p, n) * v[1] ** BigInt(n)
    );
  },
});

const NAMES = [
  "",
  "",
  "제곱근",
  "세제곱근",
  "네제곱근",
  "다섯제곱근",
  "여섯제곱근",
];
/** 정규형 [개수, 분자, 분모]. 없으면 [0, 0, 1]. */
const realRoots = shown(
  "expression",
  ([count, n, d], latex) =>
    count === 0
      ? latex
        ? "\\text{없다.}"
        : "없다."
      : `${count === 2 ? (latex ? "\\pm " : "±") : ""}${frac(n, d, latex)}`,
  ([count, n, d]) =>
    lowest(n, d) &&
    (count === 0
      ? n === 0 && d === 1
      : count === 1
        ? n !== 0
        : count === 2 && n > 0),
);
const realRootsType = defineHigh({
  ...base,
  id: "alg-root-real",
  title: "거듭제곱근 중 실수인 것",
  description:
    "몇 제곱근인지가 짝수이면 양수는 2개, 0은 1개, 음수는 없고, 홀수이면 언제나 1개입니다.",
  // [n, 부호, p, q]
  domain: () =>
    tuples(
      [2, 3, 4, 5, 6].flatMap((n) =>
        range(1, 9).flatMap((p) =>
          range(1, 3).flatMap((den) =>
            [1, -1]
              .filter(
                (s) =>
                  p !== den &&
                  coprime(p, den) &&
                  p ** n <= 1024 &&
                  (n > 2 || s > 0) &&
                  (n % 2 === 1 || s > 0 || den === 1),
              )
              .map((s) => [n, s, p, den]),
          ),
        ),
      ),
    ),
  prompt: ([n, s, p, den]) =>
    both(
      (t) => frac(s * p ** n, den ** n, t),
      `다음 수의 ${NAMES[n]} 중 실수인 것을 모두 구하시오.`,
    ),
  solve: ([n, s, p, den]) =>
    n % 2
      ? realRoots.write(1, s * p, den)
      : s < 0
        ? realRoots.write(0, 0, 1)
        : realRoots.write(2, p, den),
  // ±10 까지의 분수를 모두 n 제곱해 본다.
  check([n, s, p, den], answer) {
    const v = realRoots.read(answer);
    if (!v) return false;
    const works = [1, 2, 3].flatMap((d) =>
      range(-10 * d, 10 * d)
        .filter(
          (m) => coprime(m, d) && m ** n * den ** n === s * p ** n * d ** n,
        )
        .map((m) => `${m}/${d}`),
    );
    const [count, a, d] = v;
    const given =
      count === 0
        ? []
        : count === 1
          ? [`${a}/${d}`]
          : [`${-a}/${d}`, `${a}/${d}`];
    return works.join() === given.join();
  },
});

/** [꼴, n, a, b, 값] */
const LAWS: number[][] = [
  // ⁿ√a × ⁿ√b, ab = vⁿ
  ...[3, 4, 5].flatMap((n) =>
    range(2, n === 3 ? 6 : n === 4 ? 4 : 3).flatMap((v) =>
      range(2, v ** n / 2)
        .filter(
          (a) =>
            v ** n % a === 0 &&
            a * a <= v ** n &&
            !isPower(a, n) &&
            !isPower(v ** n / a, n),
        )
        .map((a) => [0, n, a, v ** n / a, v]),
    ),
  ),
  // ⁿ√a ÷ ⁿ√b, a = b·vⁿ
  ...[3, 4, 5].flatMap((n) =>
    range(2, n === 3 ? 5 : 3).flatMap((v) =>
      range(2, 7)
        .filter((b) => !isPower(b, n) && b * v ** n <= 500)
        .map((b) => [1, n, b * v ** n, b, v]),
    ),
  ),
  // ᵐ√(ⁿ√a), a = v^(mn) — b 자리에 m
  ...[2, 3, 4].flatMap((n) =>
    [2, 3, 4].flatMap((m) =>
      [2, 3, 5]
        .filter((v) => v ** (m * n) <= 5000)
        .map((v) => [2, n, v ** (m * n), m, v]),
    ),
  ),
  // (ⁿ√a)ᵐ, aᵐ = vⁿ — b 자리에 m
  ...[3, 4, 6, 8].flatMap((n) =>
    [2, 3, 4, 6, 9, 12].flatMap((m) =>
      range(2, 125)
        .filter(
          (a) =>
            m !== n && a ** m <= 1e6 && !isPower(a, n) && isPower(a ** m, n),
        )
        .map((a) => [3, n, a, m, Math.round(a ** (m / n))]),
    ),
  ),
];
const rootLaws = defineHigh({
  ...base,
  id: "alg-root-laws",
  title: "거듭제곱근의 성질을 이용한 계산",
  description: "하나의 근호로 모으거나 지수를 약분합니다.",
  domain: () => tuples(LAWS),
  prompt: ([mode, n, a, b]) =>
    both((t) => {
      const first = root(n, String(a), t);
      if (mode === 0)
        return `${first}${t ? " \\times " : "×"}${root(n, String(b), t)}`;
      if (mode === 1)
        return t
          ? `\\frac{${first}}{${root(n, String(b), t)}}`
          : `${first}/${root(n, String(b), t)}`;
      if (mode === 2) return root(b, first, t);
      return t ? `\\left(${first}\\right)^{${b}}` : `(${first})^${b}`;
    }, CALCULATE),
  solve: ([, , , , v]) => numberAnswer(v),
  check([mode, n, a, b], answer) {
    const v = readFraction(answer);
    if (!v || v[1] !== ONE || v[0] <= BigInt(0)) return false;
    if (mode === 0) return pow(v[0], n) === BigInt(a) * BigInt(b);
    if (mode === 1) return pow(v[0], n) * BigInt(b) === BigInt(a);
    if (mode === 2) return pow(v[0], n * b) === BigInt(a);
    return pow(v[0], n) === pow(a, b);
  },
});

const FREE: Record<number, number[]> = { 3: [2, 3, 4, 5, 6, 7], 4: [2, 3, 5] };
/** 정규형 [k, n, r] = k ⁿ√r */
const rootMultiple = shown(
  "surd",
  ([k, n, r], latex) =>
    `${k === 1 ? "" : k === -1 ? "-" : k}${root(n, String(r), latex)}`,
);
const rootSum = defineHigh({
  ...base,
  id: "alg-root-sum",
  title: "거듭제곱근의 덧셈과 뺄셈",
  description: "근호 안의 수를 같게 만든 뒤 계수끼리 계산합니다.",
  // p ⁿ√(aⁿr) + s ⁿ√(bⁿr)
  domain: () =>
    tuples(
      [3, 4].flatMap((n) =>
        FREE[n].flatMap((r) =>
          [1, 2, 3].flatMap((p) =>
            range(1, 4).flatMap((a) =>
              nonzero(3).flatMap((s) =>
                range(1, 4)
                  .filter(
                    (b) =>
                      a !== b &&
                      p * a + s * b !== 0 &&
                      a ** n * r <= 500 &&
                      b ** n * r <= 500 &&
                      oneIn(2, n, r, p, a, s, b),
                  )
                  .map((b) => [n, r, p, a, s, b]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([n, r, p, a, s, b]) =>
    both((t) => {
      const one = (k: number, m: number) =>
        `${k === 1 ? "" : k}${root(n, String(m ** n * r), t)}`;
      return `${one(p, a)} ${s < 0 ? "-" : "+"} ${one(Math.abs(s), b)}`;
    }, CALCULATE),
  solve: ([n, r, p, a, s, b]) => rootMultiple.write(p * a + s * b, n, r),
  check([n, r, p, a, s, b], answer) {
    const v = rootMultiple.read(answer);
    if (!v || v[1] !== n) return false;
    // 근호 안에 n 제곱수가 남지 않아야 한다.
    if (range(2, 9).some((f) => v[2] % f ** n === 0)) return false;
    return close(
      v[0] * v[2] ** (1 / n),
      p * (a ** n * r) ** (1 / n) + s * (b ** n * r) ** (1 / n),
    );
  },
});

// ───────────────────────── 지수의 확장 ─────────────────────────

const integerPower = defineHigh({
  ...base,
  id: "alg-exponent-integer",
  title: "0과 음의 정수 지수",
  description:
    "0이 아닌 수의 0제곱은 1이고, 음의 지수는 역수의 거듭제곱입니다.",
  // (±p/q)^(−m)
  domain: () =>
    tuples(
      range(1, 10).flatMap((p) =>
        range(1, 5).flatMap((den) =>
          [1, -1].flatMap((s) =>
            range(0, 5)
              .filter(
                (m) =>
                  p !== den &&
                  coprime(p, den) &&
                  p ** m <= 1000 &&
                  den ** m <= 1000 &&
                  (m > 0 || (p < 6 && den < 3)),
              )
              .map((m) => [s, p, den, m]),
          ),
        ),
      ),
    ),
  prompt: ([s, p, den, m]) =>
    both(
      (t) =>
        `${baseText(s * p, den, t)}${t ? `^{${m ? -m : 0}}` : m ? `^(${-m})` : "^0"}`,
      VALUE,
    ),
  solve: ([s, p, den, m]) => numberAnswer((s * den) ** m, p ** m),
  // 답에 밑을 m 번 곱하면 1 이 된다.
  check([s, p, den, m], answer) {
    let v = readFraction(answer);
    if (!v) return false;
    for (let i = 0; i < m; i++) v = [v[0] * BigInt(s * p), v[1] * BigInt(den)];
    return v[0] === v[1];
  },
});

const rationalPower = defineHigh({
  ...base,
  id: "alg-exponent-rational",
  title: "유리수 지수의 값",
  description: "밑을 거듭제곱 꼴로 고쳐 지수를 약분합니다.",
  // (p/q)^k 를 밑으로 하는 m/k 제곱. 넷째 값이 1 이면 지수를 소수로 쓴다.
  domain: () =>
    tuples(
      range(1, 10).flatMap((p) =>
        range(1, 5).flatMap((den) =>
          [2, 3, 4, 5].flatMap((k) =>
            nonzero(5).flatMap((m) =>
              (k === 2 && den === 1 ? [0, 1] : [0])
                .filter(
                  () =>
                    p !== den &&
                    coprime(p, den) &&
                    coprime(m, k) &&
                    p ** k <= 1000 &&
                    den ** k <= 1000 &&
                    p ** Math.abs(m) <= 1000 &&
                    den ** Math.abs(m) <= 1000,
                )
                .map((decimal) => [p, den, k, m, decimal]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([p, den, k, m, decimal]) =>
    both((t) => {
      const written = baseText(p ** k, den ** k, t);
      if (!decimal) return power(written, m, k, t);
      return t ? `${written}^{${m / 2}}` : `${written}^(${m / 2})`;
    }, VALUE),
  solve: ([p, den, , m]) =>
    m > 0 ? numberAnswer(p ** m, den ** m) : numberAnswer(den ** -m, p ** -m),
  // 답의 k 제곱이 밑의 m 제곱과 같은가.
  check([p, den, k, m], answer) {
    const v = readFraction(answer);
    if (!v || v[0] <= BigInt(0)) return false;
    const [a, b] = [pow(p, k), pow(den, k)];
    const [top, bottom] = m > 0 ? [a, b] : [b, a];
    const e = BigInt(Math.abs(m));
    return v[0] ** BigInt(k) * bottom ** e === v[1] ** BigInt(k) * top ** e;
  },
});

const HALVES: Q[] = [
  [1, 2],
  [3, 2],
  [5, 2],
  [1, 3],
  [2, 3],
  [4, 3],
  [5, 3],
  [1, 4],
  [3, 4],
  [5, 4],
  [1, 6],
  [5, 6],
  [-1, 2],
  [-1, 3],
  [-2, 3],
  [-3, 4],
  [-3, 2],
  [-1, 4],
];
/** [밑, i, n, d, (연산, i, n, d)…] = (밑^i)^(n/d) × · ÷ … */
const PRODUCTS: () => number[][] = once(() =>
  [2, 3, 5].flatMap((c) => {
    const terms = [1, 2, 3, 4]
      .filter((i) => c ** i <= (c === 2 ? 16 : 27))
      .flatMap((i) => HALVES.map(([n, d]) => [i, n, d]))
      .filter(([i, n, d]) => (i * n) % d !== 0);
    const exponent = ([i, n, d]: number[]) => q(i * n, d);
    const rows: number[][] = [];
    for (const a of terms)
      for (const b of terms)
        for (const op of [1, -1]) {
          const two = plus(exponent(a), times([op, 1], exponent(b)));
          const fits = (v: Q) => v[1] === 1 && v[0] >= -2 && c ** v[0] <= 100;
          if (a.join() === b.join()) continue;
          if (fits(two) && two[0] && oneIn(5, c, ...a, op, ...b))
            rows.push([c, ...a, op, ...b]);
          for (const e of terms)
            for (const op2 of [1, -1]) {
              if (!oneIn(150, c, ...a, op, ...b, op2, ...e)) continue;
              if (
                two[1] === 1 ||
                a[2] === 6 ||
                new Set([a, b, e].map(String)).size < 3
              )
                continue;
              const three = plus(two, times([op2, 1], exponent(e)));
              if (fits(three) && three[0])
                rows.push([c, ...a, op, ...b, op2, ...e]);
            }
        }
    return rows;
  }),
);
const powerProduct = defineHigh({
  ...base,
  id: "alg-exponent-product",
  title: "지수법칙을 이용한 수의 계산",
  description: "밑을 하나로 맞추고 지수끼리 더하거나 뺍니다.",
  // 처음부터 밑이 모두 같은 것은 조금만 둔다.
  domain: () =>
    tuples(
      PRODUCTS().filter(
        ([, ...v]) =>
          v.some((i, at) => at >= 4 && at % 4 === 0 && i !== v[0]) ||
          oneIn(5, ...v),
      ),
    ),
  prompt: ([c, ...v]) =>
    both((t) => {
      const one = (i: number, n: number, d: number) =>
        power(String(c ** i), n, d, t);
      let out = one(v[0], v[1], v[2]);
      for (let at = 3; at < v.length; at += 4)
        out += `${v[at] > 0 ? (t ? " \\times " : "×") : t ? " \\div " : "÷"}${one(v[at + 1], v[at + 2], v[at + 3])}`;
      return out;
    }, CALCULATE),
  solve([c, ...v]) {
    let sum = q(v[0] * v[1], v[2]);
    for (let at = 3; at < v.length; at += 4)
      sum = plus(sum, q(v[at] * v[at + 1] * v[at + 2], v[at + 3]));
    const e = sum[0];
    return e >= 0 ? numberAnswer(c ** e) : numberAnswer(1, c ** -e);
  },
  // 모두 12 제곱해 정수의 거듭제곱끼리 견준다.
  check([c, ...v], answer) {
    const value = readFraction(answer);
    if (!value || value[0] <= BigInt(0)) return false;
    let [top, bottom] = [ONE, ONE];
    const put = (sign: number, i: number, n: number, d: number) => {
      const e = (sign * 12 * n) / d;
      if (e > 0) top *= pow(c ** i, e);
      else bottom *= pow(c ** i, -e);
    };
    put(1, v[0], v[1], v[2]);
    for (let at = 3; at < v.length; at += 4)
      put(v[at], v[at + 1], v[at + 2], v[at + 3]);
    return value[0] ** BigInt(12) * bottom === value[1] ** BigInt(12) * top;
  },
});

// ───────────────────────── 문자의 지수 ─────────────────────────

/** 정규형 [분자, 분모] = a^(분자/분모) */
const letterPower = shown(
  "expression",
  ([n, d], latex) => power("a", n, d, latex),
  ([n, d]) => n !== 0 && lowest(n, d),
);
const POSITIVE_A = "(단, $a\\gt 0$)";
const LETTER_EXPONENTS: Q[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 6],
  [5, 6],
  [3, 2],
  [4, 3],
  [-1, 2],
  [-1, 3],
  [-2, 3],
  [-1, 4],
  [-1, 6],
  [2, 1],
  [-1, 1],
];
const letterExponent = defineHigh({
  ...base,
  id: "alg-exponent-letter",
  title: "문자가 있는 식의 지수법칙",
  description: "곱은 지수의 합으로, 나눗셈은 지수의 차로 계산합니다.",
  // [0, p, q, 연산, r] = a^p × a^q (× · ÷) a^r · [1, …] = (a^p)^q (× · ÷) a^r
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        LETTER_EXPONENTS.flatMap((a, i) =>
          LETTER_EXPONENTS.flatMap((b, j) =>
            [1, -1].flatMap((op) =>
              LETTER_EXPONENTS.filter((c, k) => {
                const first = mode ? times(a, b) : plus(a, b);
                const v = plus(first, times([op, 1], c));
                return (
                  oneIn(6, mode, i, j, op, k) &&
                  i !== j &&
                  [a, b, c].filter((e) => e[1] === 1).length < 2 &&
                  // 두 항이 그대로 지워지는 것은 뺀다.
                  (mode === 1 ||
                    [
                      plus(a, b),
                      plus(a, times([op, 1], c)),
                      plus(b, times([op, 1], c)),
                    ].every((e) => e[0] !== 0)) &&
                  v[0] !== 0 &&
                  v[1] <= 12 &&
                  Math.abs(v[0]) <= 13
                );
              }).map((c) => [mode, ...a, ...b, op, ...c]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, an, ad, bn, bd, op, cn, cd]) =>
    both((t) => {
      const [mul, div] = t ? [" \\times ", " \\div "] : ["×", "÷"];
      const a = power("a", an, ad, t);
      const first = mode
        ? power(t ? `\\left(${a}\\right)` : `(${a})`, bn, bd, t)
        : `${a}${mul}${power("a", bn, bd, t)}`;
      return `${first}${op > 0 ? mul : div}${power("a", cn, cd, t)}`;
    }, `식을 간단히 하시오. ${POSITIVE_A}`),
  solve([mode, an, ad, bn, bd, op, cn, cd]) {
    const first = mode ? times([an, ad], [bn, bd]) : plus([an, ad], [bn, bd]);
    return letterPower.write(...plus(first, [op * cn, cd]));
  },
  // a = 2¹⁴⁴ 를 넣으면 모든 지수가 정수다.
  check([mode, an, ad, bn, bd, op, cn, cd], answer) {
    const v = letterPower.read(answer);
    if (!v) return false;
    const L = 144;
    const a = (L * an) / ad;
    const left =
      (mode ? (a * bn) / bd : a + (L * bn) / bd) + (op * (L * cn)) / cd;
    return left * v[1] === L * v[0];
  },
});

const radicalToPower = defineHigh({
  ...base,
  id: "alg-radical-to-power",
  title: "거듭제곱근을 유리수 지수로 나타내기",
  description: "안쪽 근호부터 지수로 바꾸어 정리합니다.",
  // [0 · 1, m, i, n, j] = ᵐ√aⁱ × · ÷ ⁿ√aʲ, [2, …] = ᵐ√(aⁱ ⁿ√aʲ), [3, l, m, n, 0] = ˡ√(a ᵐ√(a ⁿ√a))
  domain: () =>
    tuples([
      ...[0, 1, 2].flatMap((mode) =>
        [2, 3, 4, 5, 6].flatMap((m) =>
          [1, 2, 3, 4, 5].flatMap((i) =>
            [2, 3, 4, 6].flatMap((n) =>
              [1, 2, 3, 5]
                .filter(
                  (j) =>
                    j < n &&
                    coprime(j, n) &&
                    (mode === 2 ? i < 4 && m < 5 : i < m && coprime(i, m)) &&
                    (mode === 2 || m !== n) &&
                    !(mode === 1 && i * n === j * m),
                )
                .map((j) => [mode, m, i, n, j]),
            ),
          ),
        ),
      ),
      ...[2, 3, 4].flatMap((l) =>
        [2, 3, 4].flatMap((m) =>
          [2, 3, 4].filter((n) => l * m * n <= 24).map((n) => [3, l, m, n, 0]),
        ),
      ),
    ]),
  prompt: ([mode, m, i, n, j]) =>
    both((t) => {
      const one = (e: number) => power("a", e, 1, t);
      if (mode === 3)
        return root(m, `a${root(i, `a${root(n, "a", t)}`, t)}`, t);
      const inner = root(n, one(j), t);
      if (mode === 2) return root(m, `${one(i)}${inner}`, t);
      const sign = mode ? (t ? " \\div " : "÷") : t ? " \\times " : "×";
      return `${root(m, one(i), t)}${sign}${inner}`;
    }, `다음 식을 $a^{r}$ 꼴로 나타내시오. (단, $a\\gt 0$, $r$는 유리수)`),
  solve([mode, m, i, n, j]) {
    if (mode === 3) return letterPower.write(...q(i * n + n + 1, m * i * n));
    if (mode === 2) return letterPower.write(...q(i * n + j, m * n));
    return letterPower.write(...plus(q(i, m), q(mode ? -j : j, n)));
  },
  // a = 2^L 로 두고 안쪽 근호부터 차례로 벗긴다.
  check([mode, m, i, n, j], answer) {
    const v = letterPower.read(answer);
    if (!v) return false;
    const L = 1440;
    const inner = mode === 3 ? L / n : (L * j) / n;
    const value =
      mode === 3
        ? (L + (L + inner) / i) / m
        : mode === 2
          ? (L * i + inner) / m
          : (L * i) / m + (mode ? -inner : inner);
    return value * v[1] === L * v[0];
  },
});

/** 정규형 [x, y] = aˣbʸ */
const twoLetters = shown(
  "expression",
  ([x, y], latex) => `${power("a", x, 1, latex)}${power("b", y, 1, latex)}`,
  ([x, y]) => x !== 0 && y !== 0,
);
const letterTwo = defineHigh({
  ...base,
  id: "alg-exponent-two-letters",
  title: "두 문자가 있는 식의 지수법칙",
  description: "괄호 밖의 지수를 각 문자의 지수에 곱합니다.",
  // (a^(i/d) b^(j/e))^k (× · ÷) aʳbˢ
  domain: () =>
    tuples(
      [2, 3, 4].flatMap((d) =>
        [2, 3, 4].flatMap((e) =>
          nonzero(3).flatMap((i) =>
            nonzero(3).flatMap((j) =>
              [4, 6, 12].flatMap((k) =>
                [1, -1].flatMap((op) =>
                  [1, 2, 3].flatMap((r) =>
                    [1, 2, 3]
                      .filter((s) => {
                        const [x, y] = [
                          (i * k) / d + op * r,
                          (j * k) / e + op * s,
                        ];
                        return (
                          d !== e &&
                          coprime(i, d) &&
                          coprime(j, e) &&
                          Number.isInteger(x) &&
                          Number.isInteger(y) &&
                          x * y !== 0 &&
                          Math.abs(x) <= 9 &&
                          Math.abs(y) <= 9 &&
                          oneIn(2, d, e, i, j, k, op, r, s)
                        );
                      })
                      .map((s) => [d, e, i, j, k, op, r, s]),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([d, e, i, j, k, op, r, s]) =>
    both((t) => {
      const inside = `${power("a", i, d, t)}${power("b", j, e, t)}`;
      const second = `${power("a", r, 1, t)}${power("b", s, 1, t)}`;
      return t
        ? `\\left(${inside}\\right)^{${k}} ${op > 0 ? `\\times ${second}` : `\\div \\left(${second}\\right)`}`
        : `(${inside})^${k}${op > 0 ? `×${second}` : `÷(${second})`}`;
    }, "식을 간단히 하시오. (단, $a\\gt 0$, $b\\gt 0$)"),
  solve: ([d, e, i, j, k, op, r, s]) =>
    twoLetters.write((i * k) / d + op * r, (j * k) / e + op * s),
  // a = 2, b = 3 과 a = 3, b = 2 를 넣어 견준다.
  check([d, e, i, j, k, op, r, s], answer) {
    const v = twoLetters.read(answer);
    return (
      v !== null &&
      [
        [2, 3],
        [3, 2],
      ].every(([a, b]) => {
        const left =
          (a ** (i / d) * b ** (j / e)) ** k * (a ** r * b ** s) ** op;
        return Math.abs(left / (a ** v[0] * b ** v[1]) - 1) < 1e-9;
      })
    );
  },
});

// ───────────────────────── 지수법칙의 응용 ─────────────────────────

const FORMULA_NUMBERS = [2, 3, 5, 6, 7, 10, 11];
const FORMULAS: readonly {
  latex(p: number, r: number, t: boolean): string;
  solve(p: number, r: number): Q;
  value(p: number, r: number): number;
}[] = [
  {
    latex: (p, r, t) => {
      const [a, b] = [power(`${p}`, 1, 2, t), power(`${r}`, 1, 2, t)];
      return t
        ? `{\\left(${a}+${b}\\right)}\\allowbreak {\\left(${a}-${b}\\right)}`
        : `(${a}+${b})(${a}-${b})`;
    },
    solve: (p, r) => [p - r, 1],
    value: (p, r) => (p ** 0.5 + r ** 0.5) * (p ** 0.5 - r ** 0.5),
  },
  {
    latex: (p, r, t) => {
      const [a, b] = [power(`${p}`, 1, 4, t), power(`${r}`, 1, 4, t)];
      const [c, d] = [power(`${p}`, 1, 2, t), power(`${r}`, 1, 2, t)];
      return t
        ? `{\\left(${a}-${b}\\right)}\\allowbreak {\\left(${a}+${b}\\right)}\\allowbreak {\\left(${c}+${d}\\right)}`
        : `(${a}-${b})(${a}+${b})(${c}+${d})`;
    },
    solve: (p, r) => [p - r, 1],
    value: (p, r) =>
      (p ** 0.25 - r ** 0.25) * (p ** 0.25 + r ** 0.25) * (p ** 0.5 + r ** 0.5),
  },
  ...[1, -1].map((s) => ({
    latex: (p: number, r: number, t: boolean) => {
      const [a, b] = [power(`${p}`, 1, 3, t), power(`${r}`, 1, 3, t)];
      const [c, d] = [power(`${p}`, 2, 3, t), power(`${r}`, 2, 3, t)];
      const middle = `${a}${t ? " \\times " : "×"}${b}`;
      const [plusSign, minusSign] = s > 0 ? ["+", "-"] : ["-", "+"];
      return t
        ? `{\\left(${a}${plusSign}${b}\\right)}\\allowbreak {\\left(${c}${minusSign}${middle}+${d}\\right)}`
        : `(${a}${plusSign}${b})(${c}${minusSign}${middle}+${d})`;
    },
    solve: (p: number, r: number): Q => [p + s * r, 1],
    value: (p: number, r: number) => {
      const [a, b] = [Math.cbrt(p), Math.cbrt(r)];
      return (a + s * b) * (a * a - s * a * b + b * b);
    },
  })),
  {
    latex: (p, r, t) => {
      const [a, b] = [power(`${p}`, 1, 2, t), power(`${r}`, 1, 2, t)];
      return t
        ? `{\\left(${a}+${b}\\right)^{2}}\\allowbreak +{\\left(${a}-${b}\\right)^{2}}`
        : `(${a}+${b})^2+(${a}-${b})^2`;
    },
    solve: (p, r) => [2 * (p + r), 1],
    value: (p, r) => (p ** 0.5 + r ** 0.5) ** 2 + (p ** 0.5 - r ** 0.5) ** 2,
  },
];
const productFormula = defineHigh({
  ...base,
  id: "alg-exponent-formula",
  title: "곱셈 공식과 유리수 지수",
  description: "유리수 지수를 하나의 문자로 보고 곱셈 공식을 씁니다.",
  domain: () =>
    tuples(
      FORMULAS.flatMap((_, mode) =>
        FORMULA_NUMBERS.flatMap((p) =>
          FORMULA_NUMBERS.filter((r) => p !== r && (mode !== 4 || p > r)).map(
            (r) => [mode, p, r],
          ),
        ),
      ),
    ),
  prompt: ([mode, p, r]) =>
    both((t) => FORMULAS[mode].latex(p, r, t), CALCULATE),
  solve: ([mode, p, r]) => numberAnswer(...FORMULAS[mode].solve(p, r)),
  check: ([mode, p, r], answer) =>
    close(numberValue(answer), FORMULAS[mode].value(p, r)),
});

/** 합 · 차가 k 일 때 두 제곱 · 세제곱의 합 · 차. s = 1 합, −1 차. */
/** 밑ˣ ± 밑⁻ˣ */
const oppositePair = (b: number, sign: number, t: boolean) =>
  t
    ? `${b}^{x} ${sign > 0 ? "+" : "-"} ${b}^{-x}`
    : `${b}^x ${sign > 0 ? "+" : "-"} ${b}^(-x)`;
/** a^(e/2) ± a^(−e/2) */
const rootPair = (e: number, sign: number, t: boolean) => {
  const [n, d] = q(e, 2);
  return `${power("a", n, d, t)} ${sign > 0 ? "+" : "-"} ${power("a", -n, d, t)}`;
};
const symmetricPower = defineHigh({
  ...base,
  id: "alg-exponent-symmetric",
  title: "합 또는 차가 주어진 식의 값",
  description: "주어진 식을 제곱하거나 세제곱합니다.",
  // [밑(0 이면 문자 a), s, k, 몇 제곱]
  domain: () =>
    tuples(
      [0, 2, 3, 5].flatMap((c) =>
        [1, -1].flatMap((s) =>
          range(s > 0 ? 3 : 1, 8).flatMap((k) =>
            (c ? [2, 3] : [2, 3, 4])
              .filter((e) => k ** e < 1500)
              .map((e) => [c, s, k, e]),
          ),
        ),
      ),
    ),
  prompt: ([c, s, k, e]) =>
    both(
      (t) =>
        c
          ? oppositePair(c ** e, e % 2 ? s : 1, t)
          : rootPair(e, e % 2 ? s : 1, t),
      c
        ? `${given(`${oppositePair(c, s, true)}=${k}`)}일 때, 다음 식의 값을 구하시오.`
        : `${given(`${rootPair(1, s, true)}=${k}`)}일 때, 다음 식의 값을 구하시오. (단, $a\\gt 0$)`,
    ),
  solve([, s, k, e]) {
    const square = k * k - 2 * s;
    if (e === 2) return numberAnswer(square);
    if (e === 3) return numberAnswer(k ** 3 - 3 * s * k);
    return numberAnswer(square * square - 2);
  },
  // t + s/t = k 인 t 를 구해 직접 넣는다.
  check([, s, k, e], answer) {
    const t = (k + Math.sqrt(k * k - 4 * s)) / 2;
    return close(numberValue(answer), t ** e + (e % 2 ? s : 1) * t ** -e);
  },
});

/** [p, r, s] = 분자 · 분모의 (지수, 지수, 부호) */
const RATIOS = [
  [1, 1, 1, 1, 1, -1],
  [1, 1, -1, 1, 1, 1],
  [3, 3, -1, 1, 1, -1],
  [3, 3, 1, 1, 1, 1],
  [3, 1, 1, 1, 1, 1],
  [3, 1, -1, 1, 1, 1],
];
const ratioValue = ([a, b, s]: number[], square: Q): Q => {
  // aˣ 을 곱한 뒤의 값: a^((a+1)x) + s a^((1−b)x)
  const up = (e: number): Q =>
    e >= 0
      ? q(square[0] ** e, square[1] ** e)
      : q(square[1] ** -e, square[0] ** -e);
  return plus(up((a + 1) / 2), times([s, 1], up((1 - b) / 2)));
};
const exponentRatio = defineHigh({
  ...base,
  id: "alg-exponent-ratio",
  title: "거듭제곱이 주어진 분수식의 값",
  description: "분자와 분모에 같은 수를 곱해 주어진 거듭제곱을 만듭니다.",
  // [꼴, 밑(0 이면 a), 분자, 분모] — 밑²ˣ = 분자/분모
  domain: () =>
    tuples(
      RATIOS.flatMap((_, mode) =>
        [0, 2, 3].flatMap((c) =>
          [
            [2, 1],
            [3, 1],
            [4, 1],
            [5, 1],
            [6, 1],
            [7, 1],
            [1, 2],
            [1, 3],
            [1, 5],
          ].map((v) => [mode, c, ...v]),
        ),
      ),
    ),
  prompt: ([mode, c, n, d]) =>
    both(
      (t) => {
        const name = c ? String(c) : "a";
        const e = (k: number) =>
          t
            ? `${name}^{${k === 1 ? "" : k === -1 ? "-" : k}x}`
            : `${name}^(${k === 1 ? "" : k === -1 ? "-" : k}x)`;
        const [a, b, s, u, v, w] = RATIOS[mode];
        const top = `${e(a)} ${s > 0 ? "+" : "-"} ${e(-b)}`;
        const bottom = `${e(u)} ${w > 0 ? "+" : "-"} ${e(-v)}`;
        return t ? `\\frac{${top}}{${bottom}}` : `(${top})/(${bottom})`;
      },
      c
        ? `${given(`${c * c}^{x}=${frac(n, d, true)}`)}일 때, 다음 식의 값을 구하시오.`
        : `${given(`a^{2x}=${frac(n, d, true)}`)}일 때, 다음 식의 값을 구하시오. (단, $a\\gt 0$)`,
    ),
  solve([mode, , n, d]) {
    const v = RATIOS[mode];
    const top = ratioValue(v.slice(0, 3), [n, d]);
    const bottom = ratioValue(v.slice(3), [n, d]);
    return numberAnswer(top[0] * bottom[1], top[1] * bottom[0]);
  },
  check([mode, , n, d], answer) {
    const z = Math.sqrt(n / d);
    const [a, b, s, u, v, w] = RATIOS[mode];
    return close(
      numberValue(answer),
      (z ** a + s * z ** -b) / (z ** u + w * z ** -v),
    );
  },
});

const isPowerOf = (c: number, b: number) =>
  range(1, 8).some((k) => c ** k === b);
const exponentCondition = defineHigh({
  ...base,
  id: "alg-exponent-condition",
  title: "지수가 문자인 조건과 식의 값",
  description: "각 등식을 역수의 지수로 고쳐 곱하거나 나눕니다.",
  // Aˣ = Bʸ = c, AB = cᵏ (s = 1) 또는 A/B = cᵏ (s = −1)
  domain: () =>
    tuples(
      [2, 3, 5, 6, 7, 10].flatMap((c) =>
        [1, 2, 3, 4].flatMap((k) =>
          range(2, 40).flatMap((b) => [
            // 두 밑이 모두 c 의 거듭제곱이면 x, y 가 바로 나온다.
            ...(c ** k % b === 0 &&
            c ** k / b > b &&
            c ** k / b <= 200 &&
            !isPowerOf(c, b)
              ? [[c ** k / b, b, c, 1, k]]
              : []),
            ...(b * c ** k <= 200 && b < 16 && !isPowerOf(c, b)
              ? [[b * c ** k, b, c, -1, k]]
              : []),
          ]),
        ),
      ),
    ),
  prompt: ([a, b, c, s]) =>
    both(
      (t) =>
        t
          ? `\\frac{1}{x} ${s > 0 ? "+" : "-"} \\frac{1}{y}`
          : `1/x ${s > 0 ? "+" : "-"} 1/y`,
      `실수 $x$, $y$에 대하여 $${a}^{x}=${b}^{y}=${c}$일 때, 다음 식의 값을 구하시오.`,
    ),
  solve: ([, , , , k]) => numberAnswer(k),
  // x, y 를 로그로 직접 구해 넣는다.
  check([a, b, c, s], answer) {
    const [x, y] = [Math.log(c) / Math.log(a), Math.log(c) / Math.log(b)];
    return close(numberValue(answer), 1 / x + s / y);
  },
});

export const HIGH_EXPONENT_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  rootValue,
  realRootsType,
  rootLaws,
  rootSum,
  integerPower,
  rationalPower,
  powerProduct,
  letterExponent,
  radicalToPower,
  letterTwo,
  productFormula,
  symmetricPower,
  exponentRatio,
  exponentCondition,
];
