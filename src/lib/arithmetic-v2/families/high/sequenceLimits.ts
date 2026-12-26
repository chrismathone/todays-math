import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import { coprime, given, listed, poly, shown } from "./algebraShared";
import { count, limit, thin } from "./calculusShared";
import { nonzero, range, once } from "./core";
import {
  AN,
  BN,
  N,
  K,
  X,
  add,
  amount,
  based,
  cos,
  labels,
  mul,
  named,
  nearly,
  num,
  ordered,
  over,
  pi,
  polynomial,
  pow,
  root,
  settle,
  show,
  sin,
  sub,
  tower,
  typesOf,
  value,
  valueAnswer,
  written,
  type E,
  type View,
} from "./expression";
import { agreesOnLine, point, rangeAnswer } from "./solutions";

const sequence = typesOf("미적분2", "극한", "수열의 극한");
const series = typesOf("미적분2", "극한", "급수");

const LIMIT = "극한값을 구하시오.";
const SUM = "급수의 합을 구하시오.";
const inN = (...c: number[]) => polynomial(c, N);
const wrapSum = (e: E, t: boolean) => {
  const s = show(e, t);
  return / [+-] /.test(s) && !/^\\frac\{.*\}$/.test(s)
    ? t
      ? `\\left(${s}\\right)`
      : `(${s})`
    : s;
};
/** lim (n → ∞). 합은 괄호로 묶는다. */
const toInfinity = (e: E, t: boolean) =>
  limit(
    "∞",
    // 분수 하나는 묶지 않는다.
    e.op === 3 ? wrapSum(e, t) : show(e, t),
    t,
    "n",
  );
const sigma = (body: string, t: boolean, end = "∞", name = "n") =>
  t
    ? `\\sum_{${name}=1}^{${end.replace("∞", "\\infty")}}{${body}}`
    : `Σ_(${name}=1)^(${end}) ${body}`;
const total = (e: E, t: boolean) =>
  sigma(e.op === 3 ? wrapSum(e, t) : show(e, t), t);
const seq = (name: string, t: boolean, i = "n") =>
  t ? `${name}_{${i}}` : `${name}_${/^\w$/.test(i) ? i : `(${i})`}`;

/** n = 8, 16, …, 1024 에서 외삽한 극한값. */
const farAway = (f: (n: number) => number, first = 16, rows = 7) =>
  settle((h) => f(1 / h), 1 / first, rows);
/** 수열의 식의 극한값을 묻는 유형. */
const limitView = (e: E, answer: () => E | number, ask = LIMIT): View => ({
  ask,
  body: (t) => toInfinity(e, t),
  answer: () => valueAnswer(answer()),
  check: (a) =>
    nearly(
      amount(a),
      farAway((n) => value(e, n)),
      1e-7,
    ),
});
/** 지수식은 n 이 크면 곧바로 극한값이다. */
const geometricView = (e: E, answer: () => E): View => ({
  ...limitView(e, answer),
  check: (a) =>
    nearly(amount(a), value(e, 150), 1e-9) &&
    nearly(amount(a), value(e, 151), 1e-9),
});

/** 모든 항이 정의되고, 식 전체가 상수가 아닌가. */
const proper = (e: E) => {
  const y = range(1, 40).map((n) => value(e, n));
  return y.every(Number.isFinite) && Math.abs(y[2] - y[10]) > 1e-9;
};
// ───────────────────────── 수열의 극한 ─────────────────────────

const ratio = sequence(
  "calc2-sequence-ratio",
  "분수식으로 된 수열의 극한값",
  "분모의 최고차항으로 분자와 분모를 나눕니다.",
  () =>
    range(-6, 8).flatMap((a) =>
      [-5, -2, 0, 1, 3, 4].flatMap((b) =>
        [-3, 0, 1, 2].flatMap((c) =>
          [1, 2, 3, 4, 5].flatMap((d) =>
            [-3, 0, 1, 2]
              .filter(
                (e) =>
                  count([a, b, c]) > 1 &&
                  (a !== 0 || thin(4, b, c, d, e)) &&
                  thin(6, a, b, c, d, e) &&
                  proper(over(inN(a, b, c), inN(d, e, e === 0 ? 1 : 0))),
              )
              .map((e) => [a, b, c, d, e]),
          ),
        ),
      ),
    ),
  ([a, b, c, d, e]) =>
    limitView(over(inN(a, b, c), inN(d, e, e === 0 ? 1 : 0)), () => num(a, d)),
);

const factored = sequence(
  "calc2-sequence-ratio-factored",
  "곱으로 된 분수식의 극한값",
  "전개했을 때의 최고차항의 계수를 비교합니다.",
  () =>
    [0, 1].flatMap((mode) =>
      [1, 2, 3, 4, -1, -2].flatMap((a) =>
        nonzero(3).flatMap((b) =>
          [1, 2, 3, 5].flatMap((c) =>
            nonzero(3).flatMap((d) =>
              [1, 2, 3, 6]
                .filter(
                  (e) =>
                    coprime(a, b) &&
                    coprime(c, d) &&
                    !(a === c && b === d) &&
                    thin(7, mode, a, b, c, d, e) &&
                    proper(
                      over(1, mode ? mul(inN(a, b), inN(c, d)) : inN(e, 0, b)),
                    ),
                )
                .map((e) => [mode, a, b, c, d, e]),
            ),
          ),
        ),
      ),
    ),
  ([mode, a, b, c, d, e]) => {
    const product = mul(inN(a, b), inN(c, d));
    const other = inN(e, 0, b);
    return mode
      ? limitView(over(other, product), () => num(e, a * c))
      : limitView(over(product, other), () => num(a * c, e));
  },
);

const radicalRatio = sequence(
  "calc2-sequence-radical-ratio",
  "근호가 있는 분수식의 극한값",
  "근호 안의 차수까지 살펴 분자와 분모를 같은 식으로 나눕니다.",
  () => [
    ...nonzero(6).flatMap((a) =>
      [-1, 0, 2].flatMap((b) =>
        [1, 2, 3].flatMap((k) =>
          [-3, 1, 2, 5].flatMap((c) =>
            [-2, -1, 0, 1, 2, 3]
              .filter(
                (e) =>
                  k + e > 0 &&
                  thin(5, a, b, k, c, e) &&
                  proper(over(1, add(root(inN(k * k, c, 0)), mul(e, N)))),
              )
              .map((e) => [0, a, b, k, c, e]),
          ),
        ),
      ),
    ),
    ...[2, 3, 5, 6, 8, 12].flatMap((k) =>
      nonzero(4).flatMap((c) =>
        [1, 2, 3, 4, 5]
          .filter((a) => k + c >= 0 && thin(2, 1, k, c, a))
          .map((a) => [1, a, 1, k, c, 0]),
      ),
    ),
  ],
  ([mode, a, b, k, c, e]) =>
    mode
      ? limitView(over(root(inN(k, c, 0)), inN(a, b)), () =>
          mul(num(1, a), root(k)),
        )
      : limitView(over(inN(a, b), add(root(inN(k * k, c, 0)), mul(e, N))), () =>
          num(a, k + e),
        ),
);

const radicalDifference = sequence(
  "calc2-sequence-radical-difference",
  "근호가 있는 식의 차의 극한값",
  "근호가 있는 식을 유리화하여 분수식으로 고칩니다.",
  () => [
    ...[0, 2].flatMap((mode) =>
      [1, 2, 3].flatMap((k) =>
        nonzero(9).flatMap((a) =>
          range(-2, 4)
            .filter(
              (b) =>
                a * a !== 4 * k * k * b &&
                thin(2, mode, k, a, b) &&
                proper(over(1, sub(root(inN(k * k, a, b)), mul(k, N)))),
            )
            .map((b) => [mode, k, a, b, 0]),
        ),
      ),
    ),
    ...range(-5, 6).flatMap((a) =>
      range(-5, 6).flatMap((c) =>
        [0, 1, 2]
          .filter(
            (b) =>
              a !== c &&
              count([a, b]) > 0 &&
              c !== 0 &&
              a * a !== 4 * b &&
              thin(2, a, b, c) &&
              proper(sub(root(inN(1, a, b)), root(inN(1, c, 0)))),
          )
          .map((b) => [1, 1, a, b, c]),
      ),
    ),
    ...range(-4, 6).flatMap((a) =>
      range(-4, 6)
        .filter((c) => a !== c && a > -2 && c > -2 && thin(1, 3, a, c))
        .map((c) => [3, 1, a, 0, c]),
    ),
  ],
  ([mode, k, a, b, c]) => {
    const left = root(inN(k * k, a, b));
    if (mode === 0) return limitView(sub(left, mul(k, N)), () => num(a, 2 * k));
    if (mode === 2)
      return limitView(over(1, sub(left, mul(k, N))), () => num(2 * k, a));
    if (mode === 1)
      return limitView(sub(left, root(inN(1, c, 0))), () => num(a - c, 2));
    const [p, r] = [root(inN(1, a)), root(inN(1, c))];
    return {
      ...limitView(mul(root(N), sub(p, r)), () => num(a - c, 2)),
      body: (t) =>
        limit("∞", `${show(root(N), t)}${wrapSum(sub(p, r), t)}`, t, "n"),
    };
  },
);

const sumRatio = sequence(
  "calc2-sequence-sum-ratio",
  "합으로 된 수열의 극한값",
  "자연수의 거듭제곱의 합을 먼저 식으로 나타냅니다.",
  () => [
    ...[1, 2, 3, 4, 5, 6].flatMap((a) =>
      [-3, -1, 0, 1, 2].flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          [0, 1, 3]
            .filter((d) => thin(2, a, b, c, d))
            .map((d) => [0, a, b, c, d]),
        ),
      ),
    ),
    ...[1, 2, 3, 4, 6].flatMap((a) =>
      [-2, 0, 1, 3].flatMap((b) =>
        [1, 2, 4].flatMap((c) =>
          [0, 1, 2]
            .filter((d) => thin(2, 1, a, b, c, d))
            .map((d) => [1, a, b, c, d]),
        ),
      ),
    ),
  ],
  ([mode, a, b, c, d]) => {
    const inside = mode ? polynomial([a, b, 0], K) : polynomial([a, b], K);
    const bottom = mode ? inN(c, 0, d, 0) : inN(c, d, 0);
    return {
      ask: LIMIT,
      body: (t) =>
        limit(
          "∞",
          `${show(over(1, bottom), t)}${t ? "" : " "}${sigma(wrapSum(inside, t), t, "n", "k")}`,
          t,
          "n",
        ),
      answer: () => valueAnswer(num(a, (mode ? 3 : 2) * c)),
      check: (answer) =>
        nearly(
          amount(answer),
          farAway(
            (n) =>
              range(1, n).reduce((s, k) => s + value(inside, k), 0) /
              value(bottom, n),
            4,
          ),
          1e-7,
        ),
    };
  },
);

const properties = sequence(
  "calc2-sequence-properties",
  "수열의 극한의 성질",
  "수렴하는 두 수열의 극한값을 구하는 식에 대입하여 계산합니다.",
  () =>
    [0, 1, 2].flatMap((mode) =>
      nonzero(5).flatMap((p) =>
        nonzero(5).flatMap((r) =>
          [1, 2, 3].flatMap((a) =>
            nonzero(4)
              .filter(
                (b) =>
                  (mode !== 2 || a * p + b !== 0) &&
                  (mode !== 1 || r + b !== 0) &&
                  thin(9, mode, p, r, a, b),
              )
              .map((b) => [mode, p, r, a, b]),
          ),
        ),
      ),
    ),
  ([mode, p, r, a, b]) => {
    const e =
      mode === 0
        ? add(mul(a, AN), mul(b, BN))
        : mode === 1
          ? mul(a, AN, add(BN, b))
          : over(add(mul(a, AN), b), BN);
    return {
      ask: `${given(`${toInfinity(AN, true)}=${p}`, `${toInfinity(BN, true)}=${r}`)}일 때, 다음 극한값을 구하시오.`,
      body: (t) =>
        mode === 1
          ? limit(
              "∞",
              `${show(mul(a, AN), t)}${wrapSum(add(BN, b), t)}`,
              t,
              "n",
            )
          : toInfinity(e, t),
      answer: () =>
        valueAnswer(
          mode === 0
            ? a * p + b * r
            : mode === 1
              ? a * p * (r + b)
              : num(a * p + b, r),
        ),
      // p, r 로 다가가는 수열을 하나 골라 식의 값을 따라간다.
      check: (answer) =>
        nearly(
          amount(answer),
          settle((h) => {
            const place: number[] = [];
            place[8] = p + h;
            place[9] = r - 2 * h;
            return value(e, place);
          }, 1 / 64),
          1e-8,
        ),
    };
  },
);

const givenLimit = sequence(
  "calc2-sequence-given-limit",
  "주어진 극한값으로 구하는 극한값",
  "주어진 식을 새로운 수열로 놓고 구하려는 수열을 나타냅니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((a) =>
      nonzero(4).flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          nonzero(4).flatMap((d) =>
            nonzero(4)
              .filter(
                (x) =>
                  a * d - b * c !== 0 &&
                  coprime(a, b, c, d) &&
                  c * x + d !== 0 &&
                  a * x + b !== 0 &&
                  Math.abs(c * x + d) <= 6 &&
                  thin(8, a, b, c, d, x),
              )
              .map((x) => [0, a, b, c, d, x]),
          ),
        ),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [-1, 1, 2].flatMap((b) =>
        [1, 2, 3, 5, 6].flatMap((c) =>
          [-3, 0, 4].flatMap((d) =>
            [-6, -4, 2, 3, 5, 12]
              .filter((x) => a !== c && thin(4, a, b, c, d, x))
              .map((x) => [1, a, b, c, d, x]),
          ),
        ),
      ),
    ),
  ],
  ([mode, a, b, c, d, x]) => {
    if (mode === 0) {
      const e = over(add(mul(a, AN), b), add(mul(c, AN), d));
      return {
        ask: "수렴하는 수열 $\\{a_{n}\\}$이 다음을 만족시킬 때, $\\lim_{n \\to \\infty}{a_{n}}$의 값을 구하시오.",
        body: (t) =>
          `${toInfinity(e, t)}=${show(num(a * x + b, c * x + d), t)}`,
        answer: () => valueAnswer(x),
        check(answer) {
          const v = amount(answer);
          const place: number[] = [];
          place[8] = v;
          return nearly(value(e, place), (a * x + b) / (c * x + d), 1e-9);
        },
      };
    }
    const [e, g] = [mul(inN(a, b), AN), mul(inN(c, d), AN)];
    return {
      ask: `수열 $\\{a_{n}\\}$에 대하여 ${given(`${toInfinity(e, true)}=${x}`)}일 때, 다음 극한값을 구하시오.`,
      body: (t) => toInfinity(g, t),
      answer: () => valueAnswer(num(c * x, a)),
      check: (answer) =>
        nearly(
          amount(answer),
          farAway((n) => ((c * n + d) * x) / (a * n + b)),
          1e-7,
        ),
    };
  },
);

const AB = named("a", "b");
const constants = sequence(
  "calc2-sequence-constants",
  "극한값으로 미지수 구하기",
  "극한값이 0이 아닌 수가 되도록 차수와 계수를 맞춥니다.",
  () => [
    ...nonzero(6).flatMap((L) =>
      [1, 2, 3, 4].flatMap((d) =>
        nonzero(4)
          .filter((c) => thin(4, L, d, c))
          .map((c) => [0, L, d, c]),
      ),
    ),
    ...nonzero(6).flatMap((L) =>
      [1, 2, 3, 4].flatMap((d) =>
        range(-2, 3)
          .filter((c) => c !== L * L && thin(2, 1, L, d, c))
          .map((c) => [1, L, d, c]),
      ),
    ),
  ],
  ([mode, L, d, c]) => {
    const body = (t: boolean) =>
      mode
        ? `${limit("∞", t ? `\\left(\\sqrt{an^{2}+bn${c ? (c > 0 ? `+${c}` : c) : ""}} - ${d === 1 ? "" : d}n\\right)` : `(√(an^2 + bn${c ? ` ${c > 0 ? "+" : "-"} ${Math.abs(c)}` : ""}) - ${d === 1 ? "" : d}n)`, t, "n")}=${L}`
        : `${limit("∞", t ? `\\frac{an^{2}+bn${c > 0 ? `+${c}` : c}}{${poly([d, 1], t, "n")}}` : `(an^2 + bn ${c > 0 ? "+" : "-"} ${Math.abs(c)})/(${poly([d, 1], t, "n")})`, t, "n")}=${L}`;
    return {
      ask: "다음 등식을 만족시키는 상수 $a$, $b$의 값을 구하시오.",
      body,
      answer: () => (mode ? AB.write(d * d, 2 * d * L) : AB.write(0, d * L)),
      check(answer) {
        const v = AB.read(answer)?.map((e) => value(e));
        if (!v) return false;
        const [a, b] = v;
        const f = (n: number) =>
          mode
            ? Math.sqrt(a * n * n + b * n + c) - d * n
            : (a * n * n + b * n + c) / (d * n + 1);
        return nearly(farAway(f), L, 1e-7);
      },
    };
  },
);

const squeeze = sequence(
  "calc2-sequence-squeeze",
  "부등식으로 구하는 수열의 극한값",
  "양쪽 식의 극한값이 같음을 이용합니다.",
  () => [
    ...nonzero(6).flatMap((a) =>
      [1, 2, 3, 4].flatMap((c) =>
        [1, 2, 3].flatMap((d) =>
          [-3, -1, 0, 2]
            .filter((b) => thin(3, a, b, c, d))
            .map((b) => [0, a, b, c, d]),
        ),
      ),
    ),
    ...nonzero(6).flatMap((a) =>
      [1, 2, 3, 4].flatMap((c) =>
        [0, 1, 2].flatMap((d) =>
          [-3, -1, 0, 2]
            .filter((b) => thin(3, 1, a, b, c, d))
            .map((b) => [1, a, b, c, d]),
        ),
      ),
    ),
  ],
  ([mode, a, b, c, d]) => {
    const [low, high] = [inN(a, b), inN(a, b + 3)];
    const bottom = inN(c, d);
    const between = (l: string, m: string, h: string, t: boolean) =>
      t ? `${l} \\le ${m} \\le ${h}` : `${l} ≤ ${m} ≤ ${h}`;
    return {
      ask: "수열 $\\{a_{n}\\}$이 모든 자연수 $n$에 대하여 다음 부등식을 만족시킬 때, $\\lim_{n \\to \\infty}{a_{n}}$의 값을 구하시오.",
      body: (t) =>
        mode
          ? between(
              show(low, t),
              `${d ? wrapSum(bottom, t) : show(bottom, t)}${show(AN, t)}`,
              show(high, t),
              t,
            )
          : between(
              show(over(low, bottom), t),
              show(AN, t),
              show(over(high, bottom), t),
              t,
            ),
      answer: () => valueAnswer(num(a, c)),
      check: (answer) =>
        [low, high].every((e) =>
          nearly(
            amount(answer),
            farAway((n) => value(e, n) / value(bottom, n)),
            1e-7,
          ),
        ),
    };
  },
);

/** a·p^(n+s) */
const term = (a: number, p: number, s: number, double = false) =>
  mul(a, based(p, double ? inNshift(2, s) : inNshift(1, s)));
const inNshift = (k: number, s: number) => add(mul(k, N), s);
const geometricRatio = sequence(
  "calc2-sequence-geometric-ratio",
  "거듭제곱이 있는 분수식의 극한값",
  "밑의 절댓값이 가장 큰 거듭제곱으로 분자와 분모를 나눕니다.",
  () => [
    ...[3, 4, 5, 6, 7].flatMap((p) =>
      [2, 3, 4, 5]
        .filter((r) => r < p)
        .flatMap((r) =>
          [-1, 0, 1, 2].flatMap((s) =>
            [1, 2, 3, -2].flatMap((a) =>
              nonzero(2).flatMap((b) =>
                [0, 1]
                  .filter(
                    (w) =>
                      (s !== 0 || a !== 1) &&
                      a !== p &&
                      Math.abs(b) !== r &&
                      // 분자가 분모의 몇 배일 뿐인 것은 뺀다.
                      (w ? a * p ** s !== b * r : a * p ** (s - 1) !== -b) &&
                      thin(4, p, r, s, a, b, w),
                  )
                  .map((w) => [0, p, r, s, a, b, w]),
              ),
            ),
          ),
        ),
    ),
    // 4^n 과 2^(2n+1)
    ...[2, 3].flatMap((p) =>
      [2, 3, 5, 7]
        .filter((r) => r < p * p && r !== p)
        .flatMap((r) =>
          [-1, 1, 2].flatMap((s) =>
            [1, 3, -1].flatMap((a) =>
              nonzero(2)
                .filter(
                  (b) =>
                    a !== p && a * p ** s !== -b && thin(2, 1, p, r, s, a, b),
                )
                .map((b) => [1, p, r, s, a, b, 0]),
            ),
          ),
        ),
    ),
  ],
  ([mode, p, r, s, a, b, w]) =>
    mode
      ? geometricView(
          over(
            add(term(a, p, s, true), term(b, r, 0)),
            sub(based(p * p, N), based(r, N)),
          ),
          () => mul(a, pow(p, s)),
        )
      : geometricView(
          over(
            add(term(a, p, s), term(b, r, w)),
            w
              ? add(based(p, N), based(r, N))
              : sub(based(p, inNshift(1, 1)), based(r, N)),
          ),
          () => mul(a, pow(p, w ? s : s - 1)),
        ),
);

/** (αx + β)/γ 를 공비로 하는 등비수열 · 등비급수. 첫째항 x + c 가 있으면 x = −c 에서도 수렴한다. */
const RATIOS: () => number[][] = once(() =>
  [
    ...[1, 2, 3, 4].flatMap((a) =>
      range(-5, 5).flatMap((b) =>
        [1, 2, 3, 4, 5, 6]
          .filter(
            (c) =>
              coprime(a, b, c) &&
              (c > 1 || a > 1) &&
              (b !== 0 || a > 1 || c > 1) &&
              thin(2, a, b, c),
          )
          .map((c) => [0, a, b, c, 0]),
      ),
    ),
    ...range(-5, 5).flatMap((b) =>
      [2, 3, 4, 5].flatMap((c) =>
        // 왼쪽 끝(공비 −1) · 구간 안
        [b + c, b + c - 1, b]
          .filter(
            (k, i) => k !== 0 && !(i === 2 && b === 0) && thin(2, i, b, c),
          )
          .map((k) => [1, 1, b, c, k]),
      ),
    ),
  ].filter((v, i, all) => all.findIndex((w) => w.join() === v.join()) === i),
);
const convergence = (
  make: typeof sequence,
  id: string,
  title: string,
  description: string,
  isSeries: boolean,
) =>
  make(id, title, description, RATIOS(), ([mode, a, b, c, k]) => {
    const inside = polynomial([a, b]);
    const r = c === 1 ? inside : written(inside, c);
    const general = mode ? mul(add(X, k), tower(r, sub(N, 1))) : tower(r, N);
    return {
      ask: isSeries
        ? "다음 급수가 수렴하도록 하는 실수 $x$의 값의 범위를 구하시오."
        : "다음 수열이 수렴하도록 하는 실수 $x$의 값의 범위를 구하시오.",
      body: (t) =>
        isSeries
          ? sigma(show(general, t), t)
          : t
            ? `\\left\\{${show(general, t)}\\right\\}`
            : `{${show(general, t)}}`,
      answer: () =>
        rangeAnswer([
          [
            point(-c - b, a),
            mode === 1 && k === b + c,
            point(c - b, a),
            !isSeries,
          ],
        ]),
      check: (answer) =>
        agreesOnLine(answer, (x, m) => {
          const top = a * x + b * m;
          return (
            (mode === 1 && x + k * m === 0) ||
            (top > -c * m && (isSeries ? top < c * m : top <= c * m))
          );
        }),
    };
  });
const sequenceConvergence = convergence(
  sequence,
  "calc2-sequence-convergence-range",
  "등비수열이 수렴할 조건",
  "공비가 -1보다 크고 1보다 작거나 같아야 하고, 첫째항이 0이어도 수렴합니다.",
  false,
);

const caseLimit = sequence(
  "calc2-sequence-limit-function",
  "등비수열의 극한으로 정의된 함수의 값",
  "밑의 절댓값이 1보다 작을 때, 1일 때, 1보다 클 때로 나누어 극한값을 구합니다.",
  () =>
    [1, 2, 3, -1, -2].flatMap((a) =>
      nonzero(3).flatMap((b) =>
        range(-3, 4).flatMap((c) =>
          [
            [1, 2],
            [-1, 2],
            [1, 3],
            [1, 1],
            [2, 1],
            [3, 1],
            [-2, 1],
            [-3, 1],
          ]
            .filter(([n, d]) => thin(4, a, b, c, n, d))
            .map(([n, d]) => [a, b, c, n, d]),
        ),
      ),
    ),
  ([a, b, c, n, d]) => {
    const e = over(
      add(mul(a, tower(X, add(N, 1))), polynomial([b, c])),
      add(tower(X, N), 1),
    );
    const x = num(n, d);
    return {
      ask: `함수 $f(x)$가 다음과 같을 때, $f\\left(${show(x, true)}\\right)$의 값을 구하시오.`
        .replace("\\left(", d === 1 ? "(" : "\\left(")
        .replace("\\right)", d === 1 ? ")" : "\\right)"),
      body: (t) => `f(x)=${toInfinity(e, t)}`,
      answer: () =>
        valueAnswer(
          Math.abs(n) < d
            ? num(b * n + c * d, d)
            : n === d
              ? num(a + b + c, 2)
              : num(a * n, d),
        ),
      check: (answer) =>
        [120, 121].every((m) =>
          nearly(amount(answer), value(e, [n / d, 0, 0, m]), 1e-9),
        ),
    };
  },
);

const recurrence = sequence(
  "calc2-sequence-recurrence",
  "귀납적으로 정의된 수열의 극한값",
  "수열이 수렴하면 이웃한 두 항의 극한값이 같음을 이용합니다.",
  () =>
    [
      [1, 2],
      [-1, 2],
      [1, 3],
      [2, 3],
      [-1, 3],
      [-2, 3],
      [1, 4],
      [3, 4],
      [1, 5],
      [2, 5],
      [3, 5],
    ].flatMap(([n, d]) =>
      range(1, 5).flatMap((p) =>
        nonzero(6)
          .filter((s) => p * (d - n) !== s * d && thin(3, n, d, p, s))
          .map((s) => [n, d, p, s]),
      ),
    ),
  ([n, d, p, s]) => ({
    ask: "다음과 같이 정의된 수열 $\\{a_{n}\\}$이 수렴할 때, $\\lim_{n \\to \\infty}{a_{n}}$의 값을 구하시오.",
    body: (t) =>
      listed(
        [
          `${seq("a", t, "1")}=${p}`,
          `${seq("a", t, "n+1")}=${show(add(mul(num(n, d), AN), s), t)}`,
        ],
        t,
      ),
    answer: () => valueAnswer(num(s * d, d - n)),
    check: (answer) =>
      nearly(
        amount(answer),
        range(1, 200).reduce((a) => (a * n) / d + s, p),
        1e-9,
      ),
  }),
);

/** 극한값이 없는 문항의 답: 0 ∞ · 1 −∞ · 2 진동 · 3 발산 */
export const TREND = shown(
  "expression",
  ([i], t) =>
    [
      t ? "\\infty" : "∞",
      t ? "-\\infty" : "-∞",
      t ? "\\text{진동}" : "진동",
      t ? "\\text{발산}" : "발산",
    ][i],
  (v) => v.length === 1 && v[0] >= 0 && v[0] <= 3,
);
/** 멀리 갈수록의 값 셋이 답과 맞는가. 유한한 답은 차가 줄어드는지 본다. */
export const trendMatches = (
  answer: ArithmeticV2Answer,
  y: readonly number[],
) => {
  const w = TREND.read(answer);
  if (w)
    return (
      w[0] < 2 &&
      y.every((v, i) => {
        const s = w[0] ? -v : v;
        return i === 0 ? s > 0 : s > (w[0] ? -y[i - 1] : y[i - 1]) * 1.2;
      })
    );
  const gap = y.map((v) => Math.abs(v - amount(answer)));
  return gap[2] < 0.02 && gap.every((g, i) => i === 0 || g <= gap[i - 1] / 2);
};
const OPEN_END =
  "다음 극한을 조사하여, 수렴하면 극한값을 쓰고 발산하면 $\\infty$ 또는 $-\\infty$를 쓰시오.";

const degrees = sequence(
  "calc2-sequence-degrees",
  "분자와 분모의 차수가 다른 식의 극한",
  "분자와 분모의 차수를 비교합니다.",
  () => [
    ...nonzero(4).flatMap((a) =>
      [-3, 0, 1, 5].flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          [1, 2, 4].flatMap((d) =>
            [0, 1]
              .filter((mode) => thin(mode ? 4 : 7, mode, a, b, c, d))
              .map((mode) => [mode, a, b, c, d]),
          ),
        ),
      ),
    ),
    ...nonzero(3).flatMap((a) =>
      nonzero(5)
        .filter((b) => a * b < 0)
        .flatMap((b) => [
          [2, a, b, 0, 0],
          [3, a, b, 0, 0],
        ]),
    ),
    ...nonzero(3).flatMap((a) =>
      [1, 2, 3].flatMap((d) => [0, 1].map((b) => [4 + b, a, 0, 0, d])),
    ),
  ],
  ([mode, a, b, c, d]) => {
    const e =
      mode === 0
        ? over(inN(a, b), inN(c, 0, d))
        : mode === 1
          ? over(inN(a, 0, b), inN(c, d))
          : mode === 2
            ? ordered(mul(b, N), mul(a, pow(N, 2)))
            : mode === 3
              ? ordered(mul(b, pow(N, 2)), mul(a, pow(N, 3)))
              : mode === 4
                ? over(a, root(inN(1, d)))
                : over(mul(a, N), root(inN(1, d)));
    return {
      ask: OPEN_END,
      body: (t) => toInfinity(e, t),
      answer: () =>
        mode === 0 || mode === 4 ? valueAnswer(0) : TREND.write(a > 0 ? 0 : 1),
      check: (answer) =>
        trendMatches(
          answer,
          [1e4, 1e5, 1e6].map((n) => value(e, n)),
        ),
    };
  },
);

const geometricTrend = sequence(
  "calc2-sequence-geometric-trend",
  "등비수열의 수렴과 발산",
  "공비가 1보다 큰지, 1인지, -1과 1 사이인지, -1 이하인지 살핍니다.",
  () => [
    ...[
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [3, 2],
      [4, 3],
      [5, 4],
      [2, 1],
      [3, 1],
    ].flatMap(([n, d]) => [
      ...[1, 2, 3, -1, -2]
        .filter((a) => Math.abs(a) !== n || d > 1)
        .map((a) => [0, n, d, a]),
      ...[1, 2].map((a) => [0, -n, d, a]),
    ]),
    [0, -1, 1, 1],
    ...[2, 3, 4, 5].flatMap((p) =>
      [2, 3, 4, 5]
        .filter((r) => r !== p)
        .flatMap((r) => [
          [1, p, r, 0],
          [2, p, r, 0],
        ]),
    ),
  ],
  ([mode, p, r, a]) => {
    const e =
      mode === 0
        ? mul(a, r === 1 && p > 1 ? based(p, N) : tower(num(p, r), N))
        : mode === 1
          ? ordered(based(p, N), mul(-1, based(r, N)))
          : over(based(p, inNshift(1, 1)), based(r, N));
    return {
      ask: "다음 수열의 수렴과 발산을 조사하여, 수렴하면 극한값을 쓰고 발산하면 $\\infty$, $-\\infty$, 진동 중에서 알맞은 것을 쓰시오.",
      body: (t) => (t ? `\\left\\{${show(e, t)}\\right\\}` : `{${show(e, t)}}`),
      answer() {
        if (mode === 0 && p < 0 && -p >= r) return TREND.write(2);
        if (mode !== 1 && Math.abs(p) < r) return valueAnswer(0);
        return TREND.write(mode === 1 ? (p > r ? 0 : 1) : a < 0 ? 1 : 0);
      },
      check(answer) {
        const y = [60, 61, 62].map((n) => value(e, n));
        const swings = y[0] * y[1] < 0 && Math.abs(y[1]) >= Math.abs(y[0]);
        return TREND.read(answer)?.[0] === 2
          ? swings
          : !swings &&
              // 공비가 4/5 이면 한 걸음에 반으로 줄지 않으므로 열 걸음씩 본다.
              trendMatches(
                answer,
                [60, 70, 80].map((n) => value(e, n)),
              );
      },
    };
  },
);

const oscillating = sequence(
  "calc2-sequence-oscillating",
  "진동하는 항이 있는 수열의 극한값",
  "값이 일정한 범위에서 변하는 항을 이용해 부등식을 세웁니다.",
  () =>
    [0, 1, 2].flatMap((f) =>
      range(-3, 4).flatMap((a) =>
        [1, 2, 3, -1].flatMap((b) =>
          [1, 2, 3].flatMap((c) =>
            [0, 1, 2]
              .filter(
                (d) =>
                  coprime(a, b, c, d) && thin(a === 0 ? 3 : 5, f, a, b, c, d),
              )
              .map((d) => [f, a, b, c, d]),
          ),
        ),
      ),
    ),
  ([f, a, b, c, d]) => {
    const g = f === 0 ? sin(N) : f === 1 ? cos(N) : tower(num(-1), N);
    const e = over(add(mul(a, N), mul(b, g)), inN(c, d));
    return {
      ...limitView(e, () => num(a, c)),
      // 흔들림이 1/n 로 줄어드는지 본다.
      check: (answer) =>
        [1e5, 1e5 + 1, 1e6, 1e6 + 1, 1e6 + 2].every(
          (n) => Math.abs(value(e, n) - amount(answer)) < 20 / n,
        ),
    };
  },
);

const partialRelation = sequence(
  "calc2-sequence-partial-sum",
  "합으로 구한 일반항의 극한값",
  "제n항까지의 합과 제(n−1)항까지의 합의 차로 일반항을 구한 뒤 극한값을 구합니다.",
  () => [
    ...[1, 2, 3, 4, 5].flatMap((a) =>
      range(-4, 5)
        .filter((b) => range(1, 9).every((n) => a * n + b !== 0))
        .map((b) => [0, a, b, 0]),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      range(-2, 3).flatMap((b) =>
        [1, 2, 3, 5]
          .filter((c) => a + b !== 0 && thin(2, a, b, c))
          .map((c) => [1, a, b, c]),
      ),
    ),
    ...[2, 3, 4, 5].flatMap((p) =>
      [1, 2, 3, 4].flatMap((a) =>
        [1, 2, 3, 5].filter(() => a !== p).map((c) => [2, a, p, c]),
      ),
    ),
  ],
  ([mode, a, b, c]) => {
    const s = mode === 2 ? sub(mul(a, based(b, N)), a) : inN(a, b, 0);
    const S = (n: number) => value(s, n);
    const general = (n: number) => S(n) - S(n - 1);
    const a1 = (t: boolean) => seq("a", t);
    const S1 = (t: boolean) => seq("S", t);
    const quotient = (x: string, y: string, t: boolean) =>
      t ? `\\frac{${x}}{${y}}` : `(${x})/(${y})`;
    return {
      ask: `수열 $\\{a_{n}\\}$의 첫째항부터 제$n$항까지의 합 $S_{n}$이 $S_{n}=${show(s, true)}$일 때, 다음 극한값을 구하시오.`,
      body: (t) =>
        limit(
          "∞",
          mode === 0
            ? quotient(t ? `{a_{n}}^{2}` : "(a_n)^2", S1(t), t)
            : mode === 1
              ? quotient(`n${a1(t)}`, `${S1(t)} + ${show(inN(c, 0, 0), t)}`, t)
              : quotient(a1(t), show(add(based(b, N), c), t), t),
          t,
          "n",
        ),
      answer: () =>
        valueAnswer(
          mode === 0
            ? 4 * a
            : mode === 1
              ? num(2 * a, a + c)
              : num(a * (b - 1), b),
        ),
      check: (answer) =>
        nearly(
          amount(answer),
          mode === 2
            ? general(60) / (b ** 60 + c)
            : farAway((n) =>
                mode
                  ? (n * general(n)) / (S(n) + c * n * n)
                  : general(n) ** 2 / S(n),
              ),
          1e-7,
        ),
    };
  },
);

// ───────────────────────── 급수 ─────────────────────────

const seriesView = (
  body: (t: boolean) => string,
  answer: () => E | number,
  check: (v: number) => boolean,
  ask = SUM,
): View => ({
  ask,
  body,
  answer: () => valueAnswer(answer()),
  check: (a) => check(amount(a)),
});
/** 처음 n 항의 합을 차례로 더해 외삽한다. */
const partialLimit = (
  f: (n: number) => number,
  first = 4,
  rows = 8,
  square = false,
) => {
  const at = range(0, rows - 1).map((i) =>
    square ? (first * 2 ** i) ** 2 : first * 2 ** i,
  );
  const sums: number[] = [];
  let sum = 0;
  for (let n = 1; n <= at[rows - 1]; n++) {
    sum += f(n);
    if (n === at[sums.length]) sums.push(sum);
  }
  return settle(
    (h) => sums[Math.round(Math.log2(1 / first / h))],
    1 / first,
    rows,
  );
};
const converged = (f: (n: number) => number, terms = 400) =>
  range(1, terms).reduce((s, n) => s + f(n), 0);

const partialSum = series(
  "calc2-series-partial-sum",
  "부분합으로 구하는 급수의 합",
  "부분합의 극한값이 급수의 합입니다.",
  () => [
    ...nonzero(7).flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((c) =>
        [1, 2, 3]
          .filter((d) => coprime(a, c, d) && thin(2, a, c, d))
          .map((d) => [0, a, c, d]),
      ),
    ),
    // 첫째항부터 근호 안이 음수가 아니어야 한다.
    ...nonzero(9).flatMap((a) =>
      [1, 2, 3].filter((k) => k * k + a >= 0).map((k) => [1, a, k, 0]),
    ),
    ...[2, 3, 4, 5].flatMap((p) => nonzero(6).map((a) => [2, a, p, 0])),
  ],
  ([mode, a, c, d]) => {
    const s =
      mode === 0
        ? over(mul(a, N), inN(c, d))
        : mode === 1
          ? sub(root(inN(c * c, a, 0)), mul(c, N))
          : sub(a, over(a, based(c, N)));
    return seriesView(
      (t) => `${seq("S", t)}=${show(s, t)}`,
      () => (mode === 0 ? num(a, c) : mode === 1 ? num(a, 2 * c) : num(a)),
      (v) =>
        nearly(
          v,
          mode === 2 ? value(s, 80) : farAway((n) => value(s, n)),
          1e-7,
        ),
      "어떤 급수의 첫째항부터 제$n$항까지의 부분합 $S_{n}$이 다음과 같을 때, 이 급수의 합을 구하시오.",
    );
  },
);

const shortSum = (c: number, a: number, b: number, k: number) => {
  const e = mul(
    num(c, k * a),
    add(...range(1, k).map((j) => num(1, a * j + b))),
  );
  return e.a[1] <= 60;
};
const telescoping = series(
  "calc2-series-telescoping",
  "부분분수로 구하는 급수의 합",
  "일반항을 두 분수의 차로 나타내면 사이의 항이 소거됩니다.",
  () =>
    [1, 2, 3, 4, 6].flatMap((c) =>
      [1, 2, 3, 4].flatMap((a) =>
        range(-3, 4).flatMap((b) =>
          (a === 1 ? [1, 2, 3] : [1]).flatMap((k) =>
            [0, 1]
              .filter(
                (e) =>
                  a + b > 0 &&
                  coprime(a, b) &&
                  (a === 1 ? b >= 0 : true) &&
                  // 답의 분모가 60 을 넘는 것은 뺀다.
                  shortSum(c, a, b, k) &&
                  thin(2, c, a, b, k, e),
              )
              .map((e) => [c, a, b, k, e]),
          ),
        ),
      ),
    ),
  ([c, a, b, k, e]) => {
    const f = over(
      c,
      e
        ? inN(a * a, a * (2 * b + a * k), b * (b + a * k))
        : mul(inN(a, b), inN(a, b + a * k)),
    );
    return seriesView(
      (t) => total(f, t),
      () =>
        mul(num(c, k * a), add(...range(1, k).map((j) => num(1, a * j + b)))),
      (v) =>
        nearly(
          v,
          partialLimit((n) => value(f, n)),
          1e-7,
        ),
    );
  },
);

const differences = series(
  "calc2-series-differences",
  "두 항의 차로 된 급수의 합",
  "부분합에서 소거되고 남는 항의 극한값을 구합니다.",
  () => [
    ...[1, 2, 3, 4, 5].flatMap((a) =>
      range(-1, 5)
        .filter((b) => a + b > 0 && coprime(a, b))
        .map((b) => [0, a, b, 1]),
    ),
    ...[2, 3].flatMap((k) => range(0, 4).map((b) => [0, 1, b, k])),
    ...range(1, 6).flatMap((a) =>
      range(-3, 4).flatMap((b) =>
        [0, 1, 2, 3]
          .filter((d) => a * d !== b && thin(1, a, b, d))
          .map((d) => [1, a, b, d]),
      ),
    ),
  ],
  ([mode, a, b, k]) => {
    const g = (s: number) =>
      mode
        ? over(inN(a, b + a * s), inN(1, k + s))
        : over(1, root(inN(a, b + a * s)));
    const f = sub(g(0), g(mode ? 1 : k));
    return seriesView(
      (t) =>
        sigma(
          t
            ? `\\left(${show(g(0), t)} - ${show(g(mode ? 1 : k), t)}\\right)`
            : `(${show(g(0), t)} - ${show(g(mode ? 1 : k), t)})`,
          t,
        ),
      () =>
        mode
          ? num(a + b - a * (1 + k), 1 + k)
          : add(
              ...range(1, k).map((j) =>
                mul(num(1, a * j + b), root(a * j + b)),
              ),
            ),
      (v) =>
        nearly(
          v,
          mode
            ? partialLimit((n) => value(f, n))
            : partialLimit((n) => value(f, n), 6, 5, true),
          1e-5,
        ),
    );
  },
);

const necessary = series(
  "calc2-series-necessary",
  "급수가 수렴할 때 일반항의 극한값",
  "급수가 수렴하면 일반항의 극한값은 0입니다.",
  () =>
    nonzero(6).flatMap((a) =>
      [1, 2, 3].flatMap((c) =>
        [-2, 0, 1, 3].flatMap((b) =>
          [1, 2, 3, -1, -2].flatMap((p) =>
            nonzero(4)
              .filter((r) => a !== b * c && thin(13, a, b, c, p, r))
              .map((r) => [a, b, c, p, r]),
          ),
        ),
      ),
    ),
  ([a, b, c, p, r]) => {
    const inside = over(inN(a, b), inN(c, 1));
    const asked = add(mul(p, AN), r);
    // a_n − (−n/(n + 1)) 은 a_n + n/(n + 1) 로 적는다.
    const taken = (t: boolean) =>
      show(inside, t).startsWith("-")
        ? `+ ${show(mul(-1, inside), t)}`
        : `- ${show(inside, t)}`;
    return seriesView(
      (t) =>
        sigma(t ? `\\left(a_{n} ${taken(t)}\\right)` : `(a_n ${taken(t)})`, t),
      () => num(p * a + r * c, c),
      (v) =>
        nearly(
          v,
          farAway((n) => p * value(inside, n) + r),
          1e-7,
        ),
      `다음 급수가 수렴할 때, $${toInfinity(asked, true)}$의 값을 구하시오.`,
    );
  },
);

const seriesTrend = series(
  "calc2-series-trend",
  "급수의 수렴과 발산",
  "일반항이 0에 수렴하지 않으면 발산합니다. 0에 수렴하면 부분합의 극한을 조사합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [-2, 0, 1, 3].flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          [1, 2]
            .filter((d) => a * d !== b * c && thin(4, a, b, c, d))
            .map((d) => [0, a, b, c, d]),
        ),
      ),
    ),
    ...[1, 2, 3, 4].map((k) => [1, k, 0, 0, 0]),
    ...[
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [-1, 2],
      [-2, 3],
      [3, 2],
      [4, 3],
      [-3, 2],
      [-4, 3],
    ].flatMap(([n, d]) =>
      [1, 2, 3].filter((a) => thin(1, n, d, a)).map((a) => [2, n, d, a, 0]),
    ),
    ...[1, 2, 3, 4].flatMap((c) => [0, 1, 2, 3].map((k) => [3, k, c, 0, 0])),
  ],
  ([mode, a, b, c, d]) => {
    const f =
      mode === 0
        ? over(inN(a, b), inN(c, d))
        : mode === 1
          ? ordered(root(inN(1, a)), mul(-1, root(inN(1, a - 1))))
          : mode === 2
            ? mul(c, tower(num(a, b), N))
            : over(b, mul(inN(1, a), inN(1, a + 1)));
    const diverges = mode < 2 || (mode === 2 && Math.abs(a) >= b);
    return {
      ask: "다음 급수의 수렴과 발산을 조사하여, 수렴하면 합을 쓰고 발산하면 발산이라고 쓰시오.",
      body: (t) => total(f, t),
      answer: () =>
        diverges
          ? TREND.write(3)
          : valueAnswer(mode === 2 ? num(c * a, b - a) : num(b, a + 1)),
      check(answer) {
        const S = [40, 80, 160].map((n) => converged((m) => value(f, m), n));
        // 수렴하면 부분합의 차가 반으로 준다.
        const grows =
          Math.abs(S[2] - S[1]) > 0.9 * Math.abs(S[1] - S[0]) &&
          Math.abs(S[2] - S[1]) > 1e-9;
        return TREND.read(answer)?.[0] === 3
          ? grows
          : !grows &&
              nearly(
                amount(answer),
                mode === 2
                  ? converged((m) => value(f, m), 260)
                  : partialLimit((m) => value(f, m)),
                1e-7,
              );
      },
    };
  },
);

const linear = series(
  "calc2-series-properties",
  "급수의 성질",
  "급수의 성질로 식을 나눈 뒤 두 급수의 합을 대입합니다.",
  () =>
    [0, 1].flatMap((mode) =>
      nonzero(6).flatMap((p) =>
        nonzero(6).flatMap((r) =>
          [1, 2, 3, 4].flatMap((a) =>
            [-3, -2, -1, 1, 2, 3, 5]
              .filter((b) => p !== r && thin(16, mode, p, r, a, b))
              .map((b) => [mode, p, r, a, b]),
          ),
        ),
      ),
    ),
  ([mode, p, r, a, b]) => {
    const e = add(mul(a, AN), mul(b, BN));
    const whole = a * p + b * r;
    return seriesView(
      (t) => total(mode ? BN : e, t),
      () => (mode ? r : whole),
      // 합이 p, r 인 등비급수를 골라 항마다 더한다.
      (v) => {
        const sum = (r2: number) =>
          converged((n) => a * p * 0.5 ** n + b * r2 * 2 * 3 ** -n, 80);
        return mode ? nearly(sum(v), whole, 1e-9) : nearly(v, sum(r), 1e-9);
      },
      `${given(
        `${total(AN, true)}=${p}`,
        mode ? `${total(e, true)}=${whole}` : `${total(BN, true)}=${r}`,
      )}일 때, 다음 급수의 합을 구하시오.`,
    );
  },
);

const PROPER = [
  [1, 2],
  [-1, 2],
  [1, 3],
  [2, 3],
  [-1, 3],
  [-2, 3],
  [1, 4],
  [3, 4],
  [-1, 4],
  [-3, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [-2, 5],
];
const geometric = series(
  "calc2-series-geometric",
  "등비급수의 합",
  "첫째항과 공비를 찾아 등비급수의 합의 공식에 대입합니다.",
  () => [
    ...PROPER.flatMap(([n, d]) => [
      ...[1, 2, 3, 4, 5, 6, 8, 9].map((a) => [0, a, n, d, 0]),
      ...[1, 2, 3].map((a) => [1, a, n, d, 0]),
    ]),
    ...[2, 3, 4, 5].flatMap((p) =>
      [3, 4, 5, 6, 7]
        .filter((r) => r > p && coprime(p, r))
        .flatMap((r) =>
          [-1, 0, 1, 2].flatMap((s) =>
            [-1, 0, 1]
              .filter((u) => s !== u && p ** Math.abs(s) * r < 80)
              .map((u) => [2, p, r, s, u]),
          ),
        ),
    ),
  ],
  ([mode, a, n, d, u]) => {
    if (mode === 2) {
      const [p, r, s] = [a, n, d];
      const f = over(based(p, add(N, s)), based(r, add(N, u)));
      return seriesView(
        (t) => total(f, t),
        // 첫째항 p^(1+s)/r^(1+u)
        () => mul(pow(p, 1 + s), pow(r, -1 - u), num(r, r - p)),
        (v) =>
          nearly(
            v,
            converged((m) => value(f, m), 260),
            1e-9,
          ),
      );
    }
    const f = mul(a, tower(num(n, d), mode ? N : sub(N, 1)));
    return seriesView(
      (t) => total(f, t),
      () => mul(a, mode ? num(n, d - n) : num(d, d - n)),
      (v) =>
        nearly(
          v,
          converged((m) => value(f, m), 260),
          1e-9,
        ),
    );
  },
);

const combined = series(
  "calc2-series-geometric-combined",
  "두 등비급수로 나누어 구하는 합",
  "분자를 나누어 두 등비급수의 합으로 나타냅니다.",
  () =>
    [4, 5, 6, 7, 8, 9, 10].flatMap((r) =>
      range(1, 5).flatMap((p) =>
        range(p + 1, 6).flatMap((m) =>
          [1, 2, 3].flatMap((a) =>
            [-3, -2, -1, 1, 2, 3].flatMap((b) =>
              [0, 1]
                .filter(
                  (s) =>
                    m < r &&
                    a !== m &&
                    Math.abs(b) !== p &&
                    thin(11, r, p, m, a, b, s) &&
                    Math.abs(
                      add(num(a * m ** s * m, r - m), num(b * p, r - p)).a[0],
                    ) < 100,
                )
                .map((s) => [r, p, m, a, b, s]),
            ),
          ),
        ),
      ),
    ),
  ([r, p, m, a, b, s]) => {
    const f = over(
      add(mul(a, based(m, inNshift(1, s))), p === 1 ? b : mul(b, based(p, N))),
      based(r, N),
    );
    return seriesView(
      (t) => total(f, t),
      () => add(num(a * m ** s * m, r - m), num(b * p, r - p)),
      (v) =>
        nearly(
          v,
          converged((n) => value(f, n), 290),
          1e-9,
        ),
    );
  },
);

const seriesConvergence = convergence(
  series,
  "calc2-series-convergence-range",
  "등비급수가 수렴할 조건",
  "공비가 -1보다 크고 1보다 작거나, 첫째항이 0이어야 합니다.",
  true,
);

const findRatio = series(
  "calc2-series-find-term",
  "등비급수의 합으로 첫째항이나 공비 구하기",
  "등비급수의 합의 공식에 주어진 값을 대입하여 방정식을 풉니다.",
  () =>
    [0, 1].flatMap((mode) =>
      PROPER.flatMap(([n, d]) =>
        nonzero(8)
          .filter((a) => thin(2, mode, n, d, a))
          .map((a) => [mode, n, d, a]),
      ),
    ),
  ([mode, n, d, a]) => {
    const whole = num(a * d, d - n);
    const S = value(whole);
    return seriesView(
      (t) =>
        listed(
          [
            mode ? `r=${show(num(n, d), t)}` : `${seq("a", t, "1")}=${a}`,
            `${total(AN, t)}=${show(whole, t)}`,
          ],
          t,
        ),
      () => (mode ? a : num(n, d)),
      (v) => {
        const [first, r] = mode ? [v, n / d] : [a, v];
        return (
          Math.abs(r) < 1 &&
          nearly(
            converged((m) => first * r ** (m - 1), 300),
            S,
            1e-9,
          )
        );
      },
      mode
        ? "공비가 $r$인 등비수열 $\\{a_{n}\\}$이 다음을 만족시킬 때, 첫째항을 구하시오."
        : "등비수열 $\\{a_{n}\\}$이 다음을 만족시킬 때, 공비를 구하시오.",
    );
  },
);

const FIRST_RATIO = labels("첫째항", "공비");
const squares = series(
  "calc2-series-squares",
  "등비급수와 각 항을 제곱한 급수",
  "각 항의 제곱도 등비수열을 이룹니다.",
  () =>
    PROPER.flatMap(([n, d]) =>
      nonzero(6)
        .filter((a) => Math.abs(a * d) < 40)
        .map((a) => [n, d, a]),
    ),
  ([n, d, a]) => {
    const [S, Q] = [num(a * d, d - n), num(a * a * d * d, d * d - n * n)];
    return {
      ask: "등비수열 $\\{a_{n}\\}$이 다음을 만족시킬 때, 첫째항과 공비를 차례로 구하시오.",
      body: (t) =>
        listed(
          [
            `${total(AN, t)}=${show(S, t)}`,
            `${sigma(t ? "{a_{n}}^{2}" : "(a_n)^2", t)}=${show(Q, t)}`,
          ],
          t,
        ),
      answer: () => FIRST_RATIO.write(a, num(n, d)),
      check(answer) {
        const v = FIRST_RATIO.read(answer)?.map((e) => value(e));
        return (
          v !== undefined &&
          Math.abs(v[1]) < 1 &&
          nearly(
            converged((m) => v[0] * v[1] ** (m - 1), 300),
            value(S),
            1e-9,
          ) &&
          nearly(
            converged((m) => (v[0] * v[1] ** (m - 1)) ** 2, 300),
            value(Q),
            1e-9,
          )
        );
      },
    };
  },
);

const alternating = series(
  "calc2-series-trigonometric",
  "삼각함수가 있는 등비급수의 합",
  "항을 몇 개 적어 보고 공비를 찾습니다.",
  () =>
    [0, 1, 2].flatMap((mode) =>
      PROPER.filter(([n]) => n > 0).flatMap(([n, d]) =>
        [1, 2, 3, 5, 6]
          .filter((a) => thin(a === 1 ? 1 : 2, mode, n, d, a))
          .map((a) => [mode, n, d, a]),
      ),
    ),
  ([mode, n, d, a]) => {
    const angle = mode === 0 ? mul(N, pi(1)) : over(mul(N, pi(1)), 2);
    const f = mul(a, tower(num(n, d), N), mode === 1 ? sin(angle) : cos(angle));
    const show2 = (t: boolean) => {
      const head = show(mul(a, tower(num(n, d), N)), t);
      const name = mode === 1 ? "sin" : "cos";
      return t
        ? `${head}\\${name}{${mode === 0 ? "n\\pi" : "\\frac{n\\pi}{2}"}}`
        : `${head} ${name} ${mode === 0 ? "nπ" : "(nπ/2)"}`;
    };
    return seriesView(
      (t) => sigma(show2(t), t),
      () =>
        mode === 0
          ? num(-a * n, d + n)
          : mode === 1
            ? num(a * n * d, d * d + n * n)
            : num(-a * n * n, d * d + n * n),
      (v) =>
        nearly(
          v,
          converged((m) => value(f, m), 260),
          1e-9,
        ),
    );
  },
);

export const HIGH_SEQUENCE_LIMIT_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    ratio,
    degrees,
    factored,
    radicalRatio,
    radicalDifference,
    sumRatio,
    properties,
    givenLimit,
    constants,
    squeeze,
    oscillating,
    geometricTrend,
    geometricRatio,
    sequenceConvergence,
    caseLimit,
    recurrence,
    partialRelation,
    partialSum,
    seriesTrend,
    telescoping,
    differences,
    necessary,
    linear,
    geometric,
    combined,
    seriesConvergence,
    findRatio,
    squares,
    alternating,
  ];
