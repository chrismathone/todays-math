import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed, surd } from "./algebraShared";
import { limit, thin } from "./calculusShared";
import { nonzero, range, once } from "./core";
import { TREND, trendMatches } from "./sequenceLimits";
import {
  ALPHA,
  BETA,
  PI,
  THETA,
  TRIG,
  X,
  add,
  amount,
  based,
  cos,
  derivativeView,
  differ,
  either,
  ex,
  exp,
  limitAt,
  ln,
  log,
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
  surdOf,
  tan,
  tower,
  typesOf,
  value,
  valueAnswer,
  written,
  writtenLn,
  type E,
  type View,
} from "./expression";

const expLog = typesOf("미적분2", "미분", "지수함수와 로그함수의 미분");
const addition = typesOf("미적분2", "삼각함수", "삼각함수의 덧셈정리");
const trigonometric = typesOf("미적분2", "미분", "삼각함수의 미분");

const LIMIT = "극한값을 구하시오.";
const VALUE = "값을 구하시오.";
const grouped = (e: E, t: boolean) => {
  const s = show(e, t);
  return e.op === 3 ? (t ? `\\left(${s}\\right)` : `(${s})`) : s;
};
/** x → c 의 극한값을 묻는 유형. c 는 상수의 식이다. */
const limitView = (
  e: E,
  answer: () => E | number,
  c: E | number = 0,
  ask = LIMIT,
): View => ({
  ask,
  body: (t) => limit(show(c, t), grouped(e, t), t),
  answer: () => valueAnswer(answer()),
  check: (a) =>
    nearly(
      amount(a),
      limitAt((x) => value(e, x), value(ex(c)), 1 / 32),
      1e-7,
    ),
});
/** f'(c) 를 묻는 유형. */
export const slopeView = (
  f: E,
  c: E | number,
  answer: () => E | number,
): View => {
  const at = show(c, true);
  const f1 = `f'${at.includes("\\frac") ? `\\left(${at}\\right)` : `(${at})`}`;
  return {
    ask: `함수 $f(x)$가 다음과 같을 때, $${f1}$의 값을 구하시오.`,
    body: (t) => `f(x)=${show(f, t)}`,
    answer: () => valueAnswer(answer()),
    check: (a) =>
      nearly(
        amount(a),
        differ((x) => value(f, x), value(ex(c))),
        1e-7,
      ),
  };
};
const line = (a: number, b: number) => polynomial([a, b]);
const POSITIVE = [0.31, 0.52, 0.9, 1.3, 1.9, 2.6, 3.4];

// ───────────────────────── 지수함수와 로그함수의 극한 ─────────────────────────

const exponentialInfinity = expLog(
  "calc2-exp-limit-infinity",
  "지수함수의 극한",
  "x가 한없이 커지면 밑이 가장 큰 항으로, 한없이 작아지면 밑이 가장 작은 항으로 나눕니다.",
  () =>
    [1, -1].flatMap((side) =>
      [3, 4, 5, 6, 7].flatMap((p) =>
        [2, 3, 4, 5]
          .filter((r) => r < p)
          .flatMap((r) =>
            [0, 1].flatMap((s) =>
              [1, 2, 3, -1, -2].flatMap((a) =>
                [1, -1, 2, 3, -2, -3, 4, 5]
                  .filter(
                    (b) =>
                      (side < 0 || s === 1 || a !== 1) &&
                      (side > 0 || b !== 1) &&
                      // 분자가 분모의 몇 배일 뿐인 것과 2·2^x 꼴은 뺀다.
                      a * p ** s !== b &&
                      Math.abs(a) !== p &&
                      Math.abs(b) !== r &&
                      thin(5, side, p, r, s, a, b),
                  )
                  .map((b) => [side, p, r, s, a, b]),
              ),
            ),
          ),
      ),
    ),
  ([side, p, r, s, a, b]) => {
    const e = over(
      add(mul(a, based(p, add(X, s))), mul(b, based(r, X))),
      add(based(p, X), based(r, X)),
    );
    return {
      ask: LIMIT,
      body: (t) => limit(side > 0 ? "∞" : "-∞", show(e, t), t),
      answer: () => valueAnswer(side > 0 ? a * p ** s : b),
      check: (answer) =>
        [150, 163.5].every((x) =>
          nearly(amount(answer), value(e, side * x), 1e-9),
        ),
    };
  },
);

const logInfinity = expLog(
  "calc2-log-limit-infinity",
  "로그함수의 극한",
  "로그의 차를 하나의 로그로 나타내고 진수의 극한값을 구합니다.",
  () =>
    [2, 3, 5, 10].flatMap((b) =>
      [-3, -2, -1, 1, 2, 3].flatMap((j) =>
        [1, 2].flatMap((degree) =>
          [1, 2, 3].flatMap((k) =>
            [-1, 0, 1, 3, 5]
              .filter(
                (c) =>
                  b ** Math.abs(j) <= 100 &&
                  (b < 10 || k === 1) &&
                  thin(4, b, j, degree, k, c),
              )
              .map((c) => [b, j, degree, k, c]),
          ),
        ),
      ),
    ),
  ([b, j, degree, k, c]) => {
    const [top, bottom] = [j > 0 ? k * b ** j : k, j > 0 ? k : k * b ** -j];
    const f = (a: number, d: number) =>
      degree === 1 ? polynomial([a, d]) : polynomial([a, d, 1]);
    const [u, v] = [f(top, c), f(bottom, 2)];
    const e = sub(log(b, u), log(b, v));
    return {
      ask: LIMIT,
      body: (t) =>
        limit(
          "∞",
          t ? `\\left\\{${show(e, t)}\\right\\}` : `{${show(e, t)}}`,
          t,
        ),
      answer: () => valueAnswer(j),
      check: (answer) =>
        nearly(
          amount(answer),
          settle((h) => value(e, 1 / h), 1 / 32),
          1e-7,
        ),
    };
  },
);

const growth = expLog(
  "calc2-exp-log-trend",
  "지수함수와 로그함수의 수렴과 발산",
  "밑이 1보다 큰지, 0과 1 사이인지에 따라 그래프를 떠올려 정합니다.",
  () => [
    // [0, 방향, 분자, 분모, 계수, 상수] 지수함수
    ...[1, -1].flatMap((side) =>
      [
        [2, 1],
        [3, 1],
        [5, 1],
        [1, 2],
        [1, 3],
        [2, 3],
        [3, 2],
        [0, 1],
      ].flatMap(([n, d]) =>
        [1, 2, -1, -3].flatMap((a) =>
          [0, 1, -2, 5]
            .filter((b) => Math.abs(a) !== n && thin(3, side, n, d, a, b))
            .map((b) => [0, side, n, d, a, b]),
        ),
      ),
    ),
    // [1, 방향, 밑, 1, 계수, 상수] 로그함수. 밑 0 은 자연로그.
    ...[1, -1].flatMap((side) =>
      [0, 2, 3, 10].flatMap((p) =>
        [1, 2, -1, -3].flatMap((a) =>
          [0, 1, -2]
            .filter((b) => thin(2, 1, side, p, a, b))
            .map((b) => [1, side, p, 1, a, b]),
        ),
      ),
    ),
  ],
  ([mode, side, n, d, a, b]) => {
    const f = mode
      ? n
        ? log(n, X)
        : ln(X)
      : n === 0
        ? exp(X)
        : d === 1
          ? based(n, X)
          : tower(num(n, d), X);
    const e = add(mul(a, f), b);
    const rises = (n === 0 || n > d) === side > 0;
    return {
      ask: "다음 극한을 조사하여, 수렴하면 극한값을 쓰고 발산하면 $\\infty$ 또는 $-\\infty$를 쓰시오.",
      body: (t) => limit(side > 0 ? "∞" : mode ? "0+" : "-∞", grouped(e, t), t),
      answer: () =>
        mode
          ? TREND.write(a * side > 0 ? 0 : 1)
          : rises
            ? TREND.write(a > 0 ? 0 : 1)
            : valueAnswer(b),
      check: (answer) =>
        trendMatches(
          answer,
          (mode ? [1e3, 1e6, 1e12] : [20, 40, 80]).map((x) =>
            value(e, side > 0 ? x : mode ? 1 / x : -x),
          ),
        ),
    };
  },
);

const eDefinition = expLog(
  "calc2-e-limit",
  "무리수 e의 정의를 이용한 극한값",
  "괄호 안의 모양에 맞추어 지수를 고칩니다.",
  () =>
    [0, 1, 2].flatMap((mode) =>
      nonzero(5).flatMap((a) =>
        [1, 2, 3, 4, 6, -1, -2]
          .filter(
            (b) =>
              !(mode === 2 && Math.abs(a) === 1) &&
              thin(mode ? 2 : 1, mode, a, b) &&
              Math.abs(a * b) < 9,
          )
          .map((b) => [mode, a, b]),
      ),
    ),
  ([mode, a, b]) => {
    const e =
      mode === 0
        ? tower(add(1, mul(a, X)), over(b, X))
        : mode === 1
          ? tower(add(1, over(a, X)), mul(b, X))
          : tower(
              add(1, a > 0 ? written(X, a) : mul(-1, written(X, -a))),
              over(b, X),
            );
    const ordered = (t: boolean) => {
      // 괄호 안은 늘 1 부터 적는다.
      const inner =
        mode === 0
          ? show(mul(a, X), t)
          : mode === 1
            ? show(over(a, X), t)
            : show(a > 0 ? written(X, a) : mul(-1, written(X, -a)), t);
      const body = `1 ${inner.startsWith("-") ? `- ${inner.slice(1)}` : `+ ${inner}`}`;
      const p = show(mode === 1 ? mul(b, X) : over(b, X), t);
      return t ? `\\left(${body}\\right)^{${p}}` : `(${body})^(${p})`;
    };
    return {
      ask: LIMIT,
      body: (t) => limit(mode === 1 ? "∞" : "0", ordered(t), t),
      answer: () => valueAnswer(exp(mode === 2 ? num(b, a) : a * b)),
      check: (answer) =>
        nearly(
          amount(answer),
          mode === 1
            ? settle((h) => value(e, 1 / h), 1 / 64, 8)
            : limitAt((x) => value(e, x), 0, 1 / 64),
          1e-6,
        ),
    };
  },
);

const naturalLog = expLog(
  "calc2-natural-log-value",
  "자연로그의 값",
  "로그의 성질을 그대로 이용합니다.",
  () => [
    ...nonzero(5).flatMap((p) =>
      [1, 2, 3, 4]
        .filter((d) => coprime(p, d) && (p !== 1 || d > 1))
        .flatMap((d) =>
          [-2, -1, 1, 2, 3]
            .filter((k) => thin(3, p, d, k))
            .map((k) => [0, p, d, k]),
        ),
    ),
    ...[2, 3, 5, 6, 7, 10].flatMap((a) =>
      nonzero(3)
        .filter((k) => k !== 0 && a ** Math.abs(k) < 400)
        .map((k) => [1, a, k, 0]),
    ),
    ...[2, 3, 5, 6, 7].flatMap((a) =>
      [2, 3, 4]
        .filter((k) => a ** k < 700)
        .flatMap((k) => [1, 2, 3].map((m) => [2, a, k, m])),
    ),
    ...[2, 3, 4, 5, 6, 7].flatMap((a) => [1, 2, 3, 4].map((k) => [3, a, k, 0])),
  ],
  ([mode, a, b, c]) => {
    const e =
      mode === 0
        ? add(writtenLn(exp(num(a, b))), c)
        : mode === 1
          ? exp(mul(b, ln(a)))
          : mode === 2
            ? mul(log(a, exp(c)), writtenLn(a ** b))
            : sub(writtenLn(mul(a, exp(b))), ln(a));
    const text = (t: boolean) =>
      mode === 0
        ? `${show(writtenLn(exp(num(a, b))), t)} ${c > 0 ? "+" : "-"} ${show(writtenLn(exp(Math.abs(c) + 1)), t)}`
        : mode === 2
          ? `${show(log(a, exp(c)), t)} ${t ? "\\times" : "×"} ${show(writtenLn(a ** b), t)}`
          : mode === 3
            ? `${show(writtenLn(mul(a, exp(b))), t)} - ${show(writtenLn(ex(a)), t)}`
            : show(e, t);
    return {
      ask: VALUE,
      body: text,
      answer: () =>
        valueAnswer(
          mode === 0
            ? add(num(a, b), Math.sign(c) * (Math.abs(c) + 1))
            : mode === 1
              ? pow(a, b)
              : mode === 2
                ? b * c
                : b,
        ),
      check: (answer) =>
        nearly(
          amount(answer),
          mode === 0
            ? Math.log(Math.exp(a / b)) +
                Math.sign(c) * Math.log(Math.exp(Math.abs(c) + 1))
            : value(e),
          1e-9,
        ),
    };
  },
);

const ROOTS = either("x");
const naturalEquation = expLog(
  "calc2-natural-equation",
  "밑이 e인 지수방정식과 로그방정식",
  "양변에 자연로그를 취하거나 로그의 정의로 식을 고칩니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((k) =>
      [2, 3, 5, 6, 7, 10, 11, 13]
        .filter((a) => thin(2, k, a))
        .map((a) => [0, k, a]),
    ),
    ...[1, 2, 3].flatMap((k) =>
      nonzero(6)
        .filter((a) => thin(2, 1, k, a))
        .map((a) => [1, k, a]),
    ),
    ...range(1, 7).flatMap((p) =>
      range(p + 1, 9)
        .filter((r) => thin(p === 1 ? 1 : 2, 2, p, r))
        .map((r) => [2, p, r]),
    ),
    ...range(-3, 3).flatMap((p) =>
      range(p + 1, 5)
        .filter((r) => thin(2, 3, p, r))
        .map((r) => [3, p, r]),
    ),
  ],
  ([mode, a, b]) => {
    const u = mode === 2 ? exp(X) : ln(X);
    // [식, 오른쪽]
    const left =
      mode === 0
        ? exp(mul(a, X))
        : mode === 1
          ? ln(line(1, b))
          : add(
              mode === 2 ? exp(mul(2, X)) : pow(u, 2),
              mul(-(a + b), u),
              a * b,
            );
    const right = mode === 0 ? b : mode === 1 ? a : 0;
    return {
      ask: "방정식을 푸시오.",
      body: (t) => `${show(left, t)}=${right}`,
      answer: () =>
        mode === 0
          ? ROOTS.write(mul(num(1, a), ln(b)))
          : mode === 1
            ? ROOTS.write(sub(exp(a), b))
            : mode === 2
              ? ROOTS.write(ln(a), ln(b))
              : ROOTS.write(exp(a), exp(b)),
      check(answer) {
        const v = ROOTS.read(answer)?.map((e) => value(e));
        return (
          v !== undefined &&
          v.length === (mode < 2 ? 1 : 2) &&
          (mode < 2 || v[0] < v[1]) &&
          v.every((x) => Math.abs(value(left, x) - right) < 1e-8)
        );
      },
    };
  },
);

const basicLimit = expLog(
  "calc2-exp-log-limit",
  "자연로그와 지수함수의 극한값",
  "공식의 모양이 되도록 계수를 맞춥니다.",
  () =>
    [0, 1, 2, 3].flatMap((mode) =>
      [1, 2, 3, 4, 5, 6, -1, -2, -3].flatMap((a) =>
        [1, 2, 3, 4, 5]
          .filter(
            (b) =>
              coprime(a, b) &&
              !(a === 1 && b === 1) &&
              thin(mode < 2 ? 1 : 2, mode, a, b),
          )
          .map((b) => [mode, a, b]),
      ),
    ),
  ([mode, a, b]) => {
    const top = mode % 2 ? sub(exp(mul(a, X)), 1) : ln(ordered(1, mul(a, X)));
    return mode < 2
      ? limitView(over(top, mul(b, X)), () => num(a, b))
      : limitView(over(mul(b, X), top), () => num(b, a));
  },
);

const baseLimit = expLog(
  "calc2-exp-log-limit-base",
  "밑이 e가 아닌 지수함수와 로그함수의 극한값",
  "지수함수와 로그함수의 극한에서 밑의 자연로그가 나오는 자리에 주의합니다.",
  () => [
    ...[0, 1].flatMap((mode) =>
      [2, 3, 5, 6, 7, 10].flatMap((p) =>
        [1, 2, 3, -1].flatMap((a) =>
          [1, 2, 3]
            .filter((b) => coprime(a, b) && thin(2, mode, p, a, b))
            .map((b) => [mode, p, a, b]),
        ),
      ),
    ),
    ...[3, 5, 6, 7, 10].flatMap((p) =>
      [2, 3, 5]
        .filter((r) => r < p)
        .flatMap((r) => [1, 2, 3].map((b) => [2, p, r, b])),
    ),
  ],
  ([mode, p, a, b]) =>
    mode === 0
      ? limitView(over(log(p, ordered(1, mul(a, X))), mul(b, X)), () =>
          over(num(a, b), ln(p)),
        )
      : mode === 1
        ? limitView(over(sub(based(p, mul(a, X)), 1), mul(b, X)), () =>
            mul(num(a, b), ln(p)),
          )
        : limitView(over(sub(based(p, X), based(a, X)), mul(b, X)), () =>
            mul(num(1, b), quotientLog(p, a)),
          ),
);
/** ln p − ln r 를 ln (p/r) 로. */
function quotientLog(p: number, r: number): E {
  return ln(num(p, r));
}

const mixedLimit = expLog(
  "calc2-exp-log-limit-mixed",
  "지수함수와 로그함수가 섞인 극한값",
  "분자와 분모를 x로 나누어 공식의 모양으로 만듭니다.",
  () => [
    ...[0, 1].flatMap((mode) =>
      [1, 2, 3, 4, 5, -2].flatMap((a) =>
        [1, 2, 3, 4, -1, -3]
          .filter((b) => coprime(a, b) && a !== b && thin(1, mode, a, b))
          .map((b) => [mode, a, b, 1]),
      ),
    ),
    ...[2, 3].flatMap((mode) =>
      [2, 3, 4, 5, 6].flatMap((a) =>
        [1, 2, 3, -1, -2, -3].flatMap((b) =>
          [1, 2, 3]
            .filter(
              (c) =>
                a !== b &&
                a + (mode === 2 ? -b : b) !== 0 &&
                thin(3, mode, a, b, c),
            )
            .map((c) => [mode, a, b, c]),
        ),
      ),
    ),
    ...[4, 5].flatMap((mode) =>
      [1, 2, 3, 4, 5, 6].flatMap((a) =>
        [1, 2, 3, 4, -1, -2, -3]
          .filter((c) => thin(2, mode, a, c))
          .map((c) => [mode, a, 1, c]),
      ),
    ),
  ],
  ([mode, a, b, c]) => {
    const e1 = (k: number) => exp(mul(k, X));
    if (mode === 0)
      return limitView(over(sub(e1(a), 1), ln(ordered(1, mul(b, X)))), () =>
        num(a, b),
      );
    if (mode === 1)
      return limitView(over(ln(ordered(1, mul(b, X))), sub(e1(a), 1)), () =>
        num(b, a),
      );
    if (mode === 2)
      return limitView(over(sub(e1(a), e1(b)), mul(c, X)), () => num(a - b, c));
    if (mode === 3)
      return limitView(over(sub(add(e1(a), e1(b)), 2), mul(c, X)), () =>
        num(a + b, c),
      );
    const bottom = polynomial([1, c, 0]);
    return limitView(
      over(mode === 4 ? sub(e1(a), 1) : ln(ordered(1, mul(a, X))), bottom),
      () => num(a, c),
    );
  },
);

const shiftedLimit = expLog(
  "calc2-exp-log-limit-shifted",
  "0이 아닌 수에 가까워질 때의 극한값",
  "x에서 가까워지는 수를 뺀 것을 새 문자로 놓아 0에서의 극한으로 고칩니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((b) =>
        [0, 1, 2]
          .filter((mode) => (mode === 0 ? coprime(a, b) : a === 1))
          .map((mode) => [mode, a, b]),
      ),
    ),
    ...nonzero(5).flatMap((a) => [1, 2, 3].map((b) => [3, a, b])),
    ...[1, 2, 3, 4, -1, -2].flatMap((a) => [1, 2, 3].map((b) => [4, a, b])),
  ],
  ([mode, a, b]) => {
    if (mode === 0)
      return limitView(
        over(mul(a, ln(X)), sub(mul(b, X), b)),
        () => num(a, b),
        1,
      );
    if (mode === 1)
      return limitView(
        over(ln(X), polynomial([1, b - 1, -b])),
        () => num(1, 1 + b),
        1,
      );
    if (mode === 2)
      return limitView(
        over(sub(ln(X), ln(b + 1)), sub(X, b + 1)),
        () => num(1, b + 1),
        b + 1,
      );
    if (mode === 3)
      return limitView(
        over(mul(b, sub(exp(sub(X, a)), 1)), sub(pow(X, 2), a * a)),
        () => num(b, 2 * a),
        a,
      );
    return limitView(
      over(sub(exp(mul(b, X)), exp(a * b)), sub(X, a)),
      () => mul(b, exp(a * b)),
      a,
    );
  },
);

const AB = named("a", "b");
/** 등식을 만족시키는 a, b. 넣어 본 값이 정말 그 극한값이 되는지 본다. */
const constantsView = (
  body: (t: boolean) => string,
  L: E,
  f: (x: number, a: number, b: number) => number,
  answer: () => readonly (E | number)[],
  c = 0,
): View => ({
  ask: "다음 등식을 만족시키는 상수 $a$, $b$의 값을 구하시오.",
  body: (t) => `${body(t)}=${show(L, t)}`,
  answer: () => AB.write(...answer()),
  check(reply) {
    const v = AB.read(reply)?.map((e) => value(e));
    return (
      v !== undefined &&
      nearly(
        limitAt((x) => f(x, v[0], v[1]), c, 1 / 32),
        value(L),
        1e-6,
      )
    );
  },
});
const fractionOf = (a: string, b: string, t: boolean) =>
  t ? `\\frac{${a}}{${b}}` : `(${a})/(${b})`;
const expLogConstants = expLog(
  "calc2-exp-log-constants",
  "지수함수와 로그함수의 극한값으로 미지수 구하기",
  "극한값이 존재하고 분모가 0에 가까워지면 분자도 0에 가까워집니다.",
  () => [
    ...nonzero(6).flatMap((L) =>
      [1, 2, 3, 4]
        .flatMap((c) => [0, 1].map((mode) => [mode, L, c]))
        .filter((v) => thin(1, ...v)),
    ),
    ...nonzero(5).flatMap((L) =>
      [1, 2, 3].flatMap((c) => [
        [2, L, c],
        [3, L, c],
      ]),
    ),
  ],
  ([mode, L, c]) => {
    const cx = (t: boolean) => show(mul(c, X), t);
    if (mode === 0)
      return constantsView(
        (t) =>
          limit("0", fractionOf(t ? "e^{ax} + b" : "e^(ax) + b", cx(t), t), t),
        num(L),
        (x, a, b) => (Math.exp(a * x) + b) / (c * x),
        () => [c * L, -1],
      );
    if (mode === 1)
      return constantsView(
        (t) =>
          limit(
            "0",
            fractionOf(t ? "\\ln{(ax + b)}" : "ln (ax + b)", cx(t), t),
            t,
          ),
        num(L),
        (x, a, b) => Math.log(a * x + b) / (c * x),
        () => [c * L, 1],
      );
    if (mode === 3)
      return constantsView(
        (t) =>
          limit("0", fractionOf(t ? "ae^{x} + b" : "ae^x + b", cx(t), t), t),
        num(L),
        (x, a, b) => (a * Math.exp(x) + b) / (c * x),
        () => [c * L, -c * L],
      );
    return constantsView(
      (t) =>
        limit("0", fractionOf("ax + b", show(sub(exp(mul(c, X)), 1), t), t), t),
      num(L),
      (x, a, b) => (a * x + b) / (Math.exp(c * x) - 1),
      () => [c * L, 0],
    );
  },
);

// ───────────────────────── 지수함수와 로그함수의 도함수 ─────────────────────────

const exponentialDerivative = expLog(
  "calc2-derivative-exponential",
  "지수함수의 도함수",
  "밑이 e가 아니면 밑의 자연로그를 곱합니다.",
  () => [
    ...nonzero(5).flatMap((a) =>
      [0, 1, 2, 3].flatMap((n) =>
        [-3, -1, 1, 2, 4]
          .filter(
            (b) =>
              (n > 0 || b === 1) && !(n === 0 && a === 1) && thin(2, a, b, n),
          )
          .map((b) => [0, a, b, n]),
      ),
    ),
    ...[2, 3, 5, 6, 7, 10].flatMap((p) =>
      nonzero(3).flatMap((a) =>
        [0, 1, 2]
          .filter((n) => Math.abs(a) !== p && thin(2, p, a, n))
          .map((n) => [1, a, p, n]),
      ),
    ),
    ...[2, 3, 5].flatMap((p) => nonzero(3).map((a) => [2, a, p, 0])),
  ],
  ([mode, a, b, n]) => {
    const rest =
      mode === 0 && n > 0 ? mul(b, pow(X, n)) : n > 0 ? pow(X, n) : num(0);
    const dRest =
      n > 0 ? mul(mode === 0 ? b : 1, n, n > 1 ? pow(X, n - 1) : 1) : num(0);
    const f =
      mode === 0 ? exp(X) : mode === 1 ? based(b, X) : add(exp(X), based(b, X));
    const df =
      mode === 0 ? exp(X) : mode === 1 ? mul(based(b, X), ln(b)) : num(0);
    return mode === 2
      ? derivativeView(add(mul(a, exp(X)), based(b, X)), () =>
          add(mul(a, exp(X)), mul(based(b, X), ln(b))),
        )
      : derivativeView(add(mul(a, f), rest), () => add(mul(a, df), dRest));
  },
);

const logDerivative = expLog(
  "calc2-derivative-logarithm",
  "로그함수의 도함수",
  "밑이 e가 아니면 밑의 자연로그로 나눕니다.",
  () => [
    ...nonzero(6).flatMap((a) =>
      [1, 2, 3].flatMap((n) =>
        [-2, 1, 3].filter((b) => thin(2, a, b, n)).map((b) => [0, a, b, n]),
      ),
    ),
    ...[2, 3, 5, 6, 7].flatMap((p) =>
      nonzero(3).flatMap((a) => [0, 2].map((n) => [1, a, p, n])),
    ),
    ...[2, 3, 5, 7].flatMap((k) => nonzero(3).map((a) => [2, a, k, 0])),
  ],
  ([mode, a, b, n]) => {
    const g = mode === 1 ? log(b, X) : ln(mode === 2 ? mul(b, X) : X);
    const k = mode === 0 ? b : 1;
    return derivativeView(
      add(mul(a, g), n > 0 ? mul(k, pow(X, n)) : 0),
      () =>
        add(
          over(a, mode === 1 ? mul(X, ln(b)) : X),
          n > 0 ? mul(k * n, n > 1 ? pow(X, n - 1) : 1) : 0,
        ),
      POSITIVE,
    );
  },
);

const exponentialProduct = expLog(
  "calc2-derivative-exponential-product",
  "다항함수와 지수함수의 곱의 도함수",
  "곱의 미분법으로 미분한 뒤 지수함수로 묶습니다.",
  () => [
    ...[0, 1, 2, 3, -1].flatMap((a) =>
      range(-4, 5).flatMap((b) =>
        range(-3, 3)
          .filter(
            (c) =>
              (a !== 0 || b !== 0) &&
              // 미분하면 상수만 남는 것과 도함수의 묶음이 상수인 것은 뺀다.
              !(a === 0 && Math.abs(b) !== 1 && b === -c) &&
              2 * a + b !== 0 &&
              thin(4, a, b, c),
          )
          .map((c) => [0, a, b, c]),
      ),
    ),
    ...[2, 3, 5, 7].flatMap((p) => [1, 2, 3].map((n) => [1, p, n, 0])),
  ],
  ([mode, a, b, c]) =>
    mode
      ? derivativeView(mul(pow(X, b), based(a, X)), () =>
          add(
            mul(b, b > 1 ? pow(X, b - 1) : 1, based(a, X)),
            mul(pow(X, b), based(a, X), ln(a)),
          ),
        )
      : derivativeView(mul(polynomial([a, b, c]), exp(X)), () =>
          mul(polynomial([a, 2 * a + b, b + c]), exp(X)),
        ),
);

const logProduct = expLog(
  "calc2-derivative-logarithm-product",
  "다항함수와 로그함수의 곱의 도함수",
  "곱의 미분법으로 미분한 뒤 약분합니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((n) =>
      [1, 2, 3, 4, -1, -2, -3]
        .filter((a) => thin(1, n, a))
        .map((a) => [0, a, n]),
    ),
    ...[1, 2, 3, 4, -1, -2, -3].flatMap((a) =>
      nonzero(6)
        .filter((b) => thin(1, 1, a, b))
        .map((b) => [1, a, b]),
    ),
    ...[2, 3, 5].flatMap((p) => [1, 2, 3].map((n) => [2, p, n])),
    [3, 1, 1],
  ],
  ([mode, a, b]) => {
    if (mode === 0)
      return derivativeView(
        mul(a, pow(X, b), ln(X)),
        () =>
          add(
            mul(a * b, b > 1 ? pow(X, b - 1) : 1, ln(X)),
            mul(a, b > 1 ? pow(X, b - 1) : 1),
          ),
        POSITIVE,
      );
    if (mode === 1)
      return derivativeView(
        mul(line(a, b), ln(X)),
        () => add(mul(a, ln(X)), over(b, X), a),
        POSITIVE,
      );
    if (mode === 2)
      return derivativeView(
        mul(pow(X, b), log(a, X)),
        () =>
          add(
            mul(b, b > 1 ? pow(X, b - 1) : 1, log(a, X)),
            over(b > 1 ? pow(X, b - 1) : 1, ln(a)),
          ),
        POSITIVE,
      );
    return derivativeView(
      mul(exp(X), ln(X)),
      () => add(mul(exp(X), ln(X)), over(exp(X), X)),
      POSITIVE,
    );
  },
);

const expLogValue = expLog(
  "calc2-derivative-exp-log-value",
  "지수함수와 로그함수의 미분계수",
  "도함수를 구해 주어진 수를 대입합니다.",
  () => [
    ...[1, 2, -1, 3].flatMap((a) =>
      range(-4, 4).flatMap((b) =>
        [-2, -1, 0, 1, 2]
          .filter((k) => a * k + a + b !== 0 && thin(2, a, b, k))
          .map((k) => [0, a, b, k]),
      ),
    ),
    ...[1, 2, 3].flatMap((n) =>
      [1, 2, 3, -1, -2].flatMap((a) =>
        [1, -1, 2].filter((k) => thin(1, 1, n, a, k)).map((k) => [1, a, n, k]),
      ),
    ),
    ...[1, 2, 3, 4, 5, 6].flatMap((a) =>
      nonzero(4).flatMap((b) =>
        [1, 2, 3].filter((k) => thin(3, 2, a, b, k)).map((k) => [2, a, b, k]),
      ),
    ),
  ],
  ([mode, a, b, k]) =>
    mode === 0
      ? slopeView(mul(line(a, b), exp(X)), k, () => mul(a * k + a + b, exp(k)))
      : mode === 1
        ? // a xⁿ ln x, x = eᵏ
          slopeView(mul(a, pow(X, b), ln(X)), exp(k), () =>
            mul(a * (b * k + 1), exp((b - 1) * k)),
          )
        : slopeView(add(mul(a, ln(X)), mul(b, pow(X, 2))), k, () =>
            num(a + 2 * b * k * k, k),
          ),
);

// ───────────────────────── 삼각함수의 덧셈정리 ─────────────────────────

/** (n + k√r)/d */
const toE = ([n, k, r, d]: readonly number[]) => surdOf(n, k, r, d);
/** 15° 의 배수의 사인. 45° 또는 30° 의 배수만. */
const SINE: Record<number, E> = {
  0: num(0),
  30: num(1, 2),
  45: surdOf(0, 1, 2, 2),
  60: surdOf(0, 1, 3, 2),
  90: num(1),
};
const sine = (degree: number): E => {
  const d = ((degree % 360) + 360) % 360;
  if (d > 180) return mul(-1, sine(d - 180));
  return SINE[d > 90 ? 180 - d : d];
};
const cosine = (degree: number) => sine(degree + 90);
const TANGENT: Record<number, E> = {
  0: num(0),
  30: surdOf(0, 1, 3, 3),
  45: num(1),
  60: root(3),
};
const tangent = (degree: number): E => {
  const d = ((degree % 180) + 180) % 180;
  return d > 90 ? mul(-1, TANGENT[180 - d]) : TANGENT[d];
};
/** 분모를 유리화한 역수. 특수각의 값에만 쓴다. */
const inverse = (e: E): E => {
  const v = value(e);
  for (const r of [1, 2, 3])
    for (const d of [1, 2, 3])
      for (const n of [1, 2])
        for (const s of [1, -1])
          if (nearly(1 / v, (s * n * Math.sqrt(r)) / d, 1e-12))
            return mul(num(s * n, d), root(r));
  return over(1, e);
};
const NAMES = ["sin", "cos", "tan", "sec", "csc", "cot"];
/** 각을 도 또는 호도로 적은 삼각함수. */
const trigText = (f: number, degree: number, radian: number, t: boolean) =>
  radian
    ? show(TRIG[f](pi(degree, 180)), t)
    : t
      ? `\\${NAMES[f]}{${degree}^{\\circ}}`
      : `${NAMES[f]} ${degree}°`;
const trigValue = (f: number, degree: number) =>
  value(TRIG[f](pi(degree, 180)));

const reciprocalSpecial = addition(
  "calc2-reciprocal-trig-value",
  "코시컨트, 시컨트, 코탄젠트의 값",
  "사인, 코사인, 탄젠트의 값을 구해 역수를 취합니다.",
  () =>
    [3, 4, 5].flatMap((f) =>
      [
        30, 45, 60, 120, 135, 150, 180, 210, 225, 240, 300, 315, 330, 360, 390,
        90,
      ].flatMap((d) =>
        [0, 1]
          .filter(
            () =>
              !(f === 3 && d % 180 === 90) &&
              !(f === 4 && d % 180 === 0) &&
              !(f === 5 && d % 90 === 0),
          )
          .map((radian) => [f, d, radian]),
      ),
    ),
  ([f, d, radian]) => ({
    ask: VALUE,
    body: (t) => trigText(f, d, radian, t),
    answer: () =>
      valueAnswer(
        inverse(f === 3 ? cosine(d) : f === 4 ? sine(d) : tangent(d)),
      ),
    check: (answer) => nearly(amount(answer), trigValue(f, d), 1e-10),
  }),
);

/** 직각삼각형의 세 변 a, b√r, c (a² + b²r = c²) — sin 과 cos 이 a/c, b√r/c. */
const TRIPLES = [
  [3, 4, 1, 5],
  [4, 3, 1, 5],
  [5, 12, 1, 13],
  [12, 5, 1, 13],
  [8, 15, 1, 17],
  [1, 2, 2, 3],
  [2, 1, 5, 3],
  [1, 1, 15, 4],
  [3, 1, 7, 4],
];
/**
 * 사분면의 각의 범위. 지시문이 아니라 식 줄에 둔다 — 지시문에 분수가 있으면
 * 바로 아래 식의 분수와 닿는다.
 */
const quadrantRange = (quadrant: number, t: boolean) =>
  [0, 1]
    .map((k) => show(mul(num(quadrant + k, 2), PI), t))
    .join(t ? " \\lt \\theta \\lt " : " ＜ θ ＜ ");
const SINE_SIGN = [1, 1, -1, -1];
const COSINE_SIGN = [1, -1, -1, 1];
/** 사분면의 각의 크기(검산용). */
const angleIn = (quadrant: number, s: number, c: number) => {
  const a = Math.atan2(s * SINE_SIGN[quadrant], c * COSINE_SIGN[quadrant]);
  return a < 0 ? a + 2 * Math.PI : a;
};
const reciprocalGiven = addition(
  "calc2-reciprocal-trig-given",
  "한 삼각함수의 값으로 다른 삼각함수의 값 구하기",
  "사분면에 따라 부호를 정합니다.",
  () =>
    range(0, TRIPLES.length - 1).flatMap((i) =>
      range(0, 3).flatMap((quadrant) =>
        [0, 1].flatMap((from) =>
          // sin 을 주면 sec · cot, cos 을 주면 csc · cot.
          [from ? 4 : 3, 5]
            .filter(
              (to) =>
                thin(1, i, quadrant, from, to) &&
                (!from || TRIPLES[i][2] === 1 || i % 2 === 0),
            )
            .map((to) => [i, quadrant, from, to]),
        ),
      ),
    ),
  ([i, quadrant, from, to]) => {
    const [a, b, r, c] = TRIPLES[i];
    // from 이 가리키는 함수의 값은 유리수 a/c 이다.
    const [ss, cs] = [SINE_SIGN[quadrant], COSINE_SIGN[quadrant]];
    const s = from ? mul(num(ss * b, c), root(r)) : num(ss * a, c);
    const k = from ? num(cs * a, c) : mul(num(cs * b, c), root(r));
    const given = from ? k : s;
    // b√r 로 나누는 것은 분모를 유리화해 적는다.
    const flipped = (sign: number, top: number) =>
      mul(num(sign * top, b * r), root(r));
    return {
      ask: `다음이 성립할 때, $${show(TRIG[to](THETA), true)}$의 값을 구하시오.`,
      body: (t) =>
        listed(
          [
            `${show(TRIG[from](THETA), t)}=${show(given, t)}`,
            quadrantRange(quadrant, t),
          ],
          t,
        ),
      answer: () =>
        valueAnswer(
          to === 5
            ? from
              ? flipped(ss * cs, a)
              : mul(num(ss * cs * b, a), root(r))
            : flipped(to === 4 ? ss : cs, c),
        ),
      check(answer) {
        const known = Math.sqrt(1 - (a / c) ** 2);
        const angle = from
          ? angleIn(quadrant, known, a / c)
          : angleIn(quadrant, a / c, known);
        return nearly(
          amount(answer),
          value(TRIG[to](THETA), Array(6).fill(angle)),
          1e-9,
        );
      },
    };
  },
);

const reciprocalIdentity = addition(
  "calc2-reciprocal-trig-identity",
  "삼각함수 사이의 관계를 이용한 식의 값",
  "삼각함수 사이의 관계로 식을 고칩니다. 사인과 코사인의 합이 주어지면 먼저 제곱합니다.",
  () => [
    ...[1, 2, 3, 4, 5].flatMap((n) =>
      [2, 3, 4, 5].flatMap((d) =>
        [1, -1].flatMap((s) =>
          [0, 1]
            .filter(
              () =>
                coprime(n, d) &&
                n < d * 1.4 &&
                Math.abs(n * n - d * d) * d < 60,
            )
            .map((mode) => [mode, s * n, d]),
        ),
      ),
    ),
    ...[1, 2, 3, 4, 5].flatMap((n) =>
      [1, 2, 3]
        .filter((d) => coprime(n, d) && (n * n + d * d) ** 2 < 200)
        .flatMap((d) => [2, 3].map((mode) => [mode, n, d])),
    ),
  ],
  ([mode, n, d]) => {
    const [S, K, G] = [sin(THETA), cos(THETA), tan(THETA)];
    const given = mode < 2 ? add(S, K) : G;
    const asked =
      mode === 0
        ? add(TRIG[3](THETA), TRIG[4](THETA))
        : mode === 1
          ? add(G, TRIG[5](THETA))
          : mode === 2
            ? add(TRIG[3](THETA, 2), TRIG[4](THETA, 2))
            : over(add(TRIG[3](THETA, 2), 1), add(TRIG[5](THETA, 2), 1));
    return {
      ask: `다음이 성립할 때, $${show(asked, true)}$의 값을 구하시오.`,
      body: (t) => `${show(given, t)}=${show(num(n, d), t)}`,
      answer() {
        // sinθ cosθ = (k² − 1)/2
        if (mode === 0) return valueAnswer(num(2 * n * d, n * n - d * d));
        if (mode === 1) return valueAnswer(num(2 * d * d, n * n - d * d));
        const [p, r] = [n * n, d * d];
        return valueAnswer(
          mode === 2
            ? num((p + r) * (p + r), p * r)
            : num((p + 2 * r) * p, r * (p + r)),
        );
      },
      check(answer) {
        const k = n / d;
        const angle =
          mode < 2 ? Math.PI / 4 + Math.acos(k / Math.SQRT2) : Math.atan(k);
        return nearly(amount(answer), value(asked, Array(6).fill(angle)), 1e-9);
      },
    };
  },
);

/** 45° ± 30° · 60° 로 나누어지는 각. */
const SPLITS: Record<number, readonly [number, number]> = {
  15: [45, -30],
  75: [45, 30],
  105: [60, 45],
  165: [120, 45],
  195: [150, 45],
  255: [210, 45],
  285: [240, 45],
  345: [300, 45],
};
const SPLIT_ANGLES = once(() => Object.keys(SPLITS).map(Number));
/** 앞의 근호를 양수로 두고 (√6 − √2)/4 로 적는다. */
const quarter = (six: number, two: number): E =>
  six < 0 && two < 0 ? mul(-1, quarter(1, 1)) : quarterOf(six, two);
const quarterOf = (six: number, two: number) =>
  six > 0 || two < 0
    ? over(add(mul(six, root(6)), mul(two, root(2))), 4)
    : over(add(mul(two, root(2)), mul(six, root(6))), 4);
const additionExact = addition(
  "calc2-addition-exact",
  "덧셈정리로 구하는 삼각함수의 값",
  "각을 특수각의 합이나 차로 나타내어 덧셈정리를 씁니다.",
  () =>
    [0, 1, 2].flatMap((f) =>
      SPLIT_ANGLES().flatMap((d) => [0, 1].map((radian) => [f, d, radian])),
    ),
  ([f, d, radian]) => ({
    ask: VALUE,
    body: (t) => trigText(f, d, radian, t),
    answer() {
      const [a, b] = SPLITS[d];
      if (f === 2) {
        // tan 15° = 2 − √3, tan 75° = 2 + √3 이고 나머지는 부호와 주기로 옮긴다.
        const base = ((d % 180) + 180) % 180;
        const sign = base > 90 ? -1 : 1;
        const near = base > 90 ? 180 - base : base;
        return valueAnswer(surdOf(2 * sign, near === 15 ? -sign : sign, 3));
      }
      // 두 항이 √6/4 와 √2/4 의 ± 로 나온다.
      const first =
        f === 0 ? mul(sine(a), cosine(b)) : mul(cosine(a), cosine(b));
      const second =
        f === 0 ? mul(cosine(a), sine(b)) : mul(-1, sine(a), sine(b));
      const [p, r] = [value(first), value(second)];
      const six = Math.abs(p) > 0.5 ? p : r;
      const two = Math.abs(p) > 0.5 ? r : p;
      return valueAnswer(quarter(Math.sign(six), Math.sign(two)));
    },
    check: (answer) => nearly(amount(answer), trigValue(f, d), 1e-10),
  }),
);

const additionRecognize = addition(
  "calc2-addition-recognize",
  "덧셈정리의 꼴로 된 식의 값",
  "식의 모양을 보고 한 각의 삼각함수로 나타냅니다.",
  () =>
    [0, 1, 2].flatMap((f) =>
      [1, -1].flatMap((s) =>
        [30, 45, 60, 120, 135, 150].flatMap((whole) =>
          range(1, 16)
            .map((k) => 5 * k + 2)
            .filter((b) => {
              const a = whole - s * b;
              return (
                a > 0 &&
                a < 180 &&
                a !== 90 &&
                a !== b &&
                thin(3, f, s, whole, b)
              );
            })
            .map((b) => [f, s, whole - s * b, b]),
        ),
      ),
    ),
  ([f, s, a, b]) => {
    const g = (i: number, d: number, t: boolean) => trigText(i, d, 0, t);
    const sign = s > 0 ? "+" : "-";
    const other = s > 0 ? "-" : "+";
    return {
      ask: VALUE,
      body: (t) =>
        f === 0
          ? `${g(0, a, t)}${t ? "" : " "}${g(1, b, t)} ${sign} ${t ? "\\allowbreak " : ""}${g(1, a, t)}${t ? "" : " "}${g(0, b, t)}`
          : f === 1
            ? `${g(1, a, t)}${t ? "" : " "}${g(1, b, t)} ${other} ${t ? "\\allowbreak " : ""}${g(0, a, t)}${t ? "" : " "}${g(0, b, t)}`
            : fractionOf(
                `${g(2, a, t)} ${sign} ${g(2, b, t)}`,
                `1 ${other} ${g(2, a, t)}${t ? "" : " "}${g(2, b, t)}`,
                t,
              ),
      answer: () => {
        const d = a + s * b;
        return valueAnswer(
          f === 0 ? sine(d) : f === 1 ? cosine(d) : tangent(d),
        );
      },
      check(answer) {
        const v = (i: number, d: number) => trigValue(i, d);
        return nearly(
          amount(answer),
          f === 0
            ? v(0, a) * v(1, b) + s * v(1, a) * v(0, b)
            : f === 1
              ? v(1, a) * v(1, b) - s * v(0, a) * v(0, b)
              : (v(2, a) + s * v(2, b)) / (1 - s * v(2, a) * v(2, b)),
          1e-9,
        );
      },
    };
  },
);

const RIGHT = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [15, 8, 17],
];
const HALF_TURNS = [
  "$0 \\lt \\alpha \\lt \\frac{\\pi}{2}$",
  "$\\frac{\\pi}{2} \\lt \\alpha \\lt \\pi$",
];
const additionGiven = addition(
  "calc2-addition-given",
  "두 각의 삼각함수의 값과 덧셈정리",
  "주어지지 않은 사인과 코사인의 값을 먼저 구합니다.",
  () =>
    range(0, 5).flatMap((i) =>
      range(0, 5).flatMap((j) =>
        [0, 1].flatMap((obtuse) =>
          [0, 1].flatMap((f) =>
            [1, -1]
              .filter(
                (s) =>
                  // 답의 분모가 세 자리로 커지는 것은 뺀다.
                  !(RIGHT[i][2] >= 13 && RIGHT[j][2] >= 13) &&
                  !(i === j && s < 0) &&
                  // 두 각의 합이 직각이라 답이 뻔한 것은 뺀다.
                  !(
                    RIGHT[i][0] === RIGHT[j][0] && RIGHT[i][2] === RIGHT[j][2]
                  ) &&
                  thin(2, i, j, obtuse, f, s),
              )
              .map((s) => [i, j, obtuse, f, s]),
          ),
        ),
      ),
    ),
  ([i, j, obtuse, f, s]) => {
    const [a, b, c] = RIGHT[i];
    const [p, r, h] = RIGHT[j];
    const sign = obtuse ? -1 : 1;
    // sin α = a/c, cos α = ±b/c, sin β = r/h, cos β = p/h
    const asked = TRIG[f](s > 0 ? add(ALPHA, BETA) : sub(ALPHA, BETA));
    return {
      ask: `${HALF_TURNS[obtuse]}, $0 \\lt \\beta \\lt \\frac{\\pi}{2}$이고 다음이 성립할 때, $${show(asked, true)}$의 값을 구하시오.`,
      body: (t) =>
        listed(
          [
            `${show(sin(ALPHA), t)}=${show(num(a, c), t)}`,
            `${show(cos(BETA), t)}=${show(num(p, h), t)}`,
          ],
          t,
        ),
      answer: () =>
        valueAnswer(
          f === 0
            ? num(a * p + s * sign * b * r, c * h)
            : num(sign * b * p - s * a * r, c * h),
        ),
      check(answer) {
        const alpha = obtuse ? Math.PI - Math.asin(a / c) : Math.asin(a / c);
        const beta = Math.acos(p / h);
        return nearly(
          amount(answer),
          f === 0 ? Math.sin(alpha + s * beta) : Math.cos(alpha + s * beta),
          1e-10,
        );
      },
    };
  },
);

const FRACTIONS = [
  [1, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [1, 4],
  [2, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  [3, 2],
  [4, 3],
  [-1, 2],
  [-2, 1],
  [-3, 1],
  [-1, 3],
];
const tangentGiven = addition(
  "calc2-addition-tangent",
  "탄젠트의 덧셈정리",
  "두 탄젠트의 값을 덧셈정리에 대입합니다.",
  () =>
    range(0, FRACTIONS.length - 1).flatMap((i) =>
      range(0, FRACTIONS.length - 1).flatMap((j) =>
        [1, -1]
          .filter((s) => {
            const [[a, b], [c, d]] = [FRACTIONS[i], FRACTIONS[j]];
            return (
              i !== j &&
              (s < 0 || i < j) &&
              b * d - s * a * c !== 0 &&
              a * d + s * c * b !== 0 &&
              thin(s > 0 ? 1 : 3, i, j, s)
            );
          })
          .map((s) => [i, j, s]),
      ),
    ),
  ([i, j, s]) => {
    const [[a, b], [c, d]] = [FRACTIONS[i], FRACTIONS[j]];
    const asked = tan(s > 0 ? add(ALPHA, BETA) : sub(ALPHA, BETA));
    return {
      ask: `다음이 성립할 때, $${show(asked, true)}$의 값을 구하시오.`,
      body: (t) =>
        listed(
          [
            `${show(tan(ALPHA), t)}=${show(num(a, b), t)}`,
            `${show(tan(BETA), t)}=${show(num(c, d), t)}`,
          ],
          t,
        ),
      answer: () => valueAnswer(num(a * d + s * c * b, b * d - s * a * c)),
      check: (answer) =>
        nearly(
          amount(answer),
          Math.tan(Math.atan(a / b) + s * Math.atan(c / d)),
          1e-9,
        ),
    };
  },
);

/** [합 3 · 차 4, 첫 값/√3, 둘째 값/√3, 각/π] */
const ANGLE_ROWS: readonly number[][] = [
  [3, 1, 2, 1, 5, 1, 3],
  [3, 1, 5, 1, 2, 1, 3],
  [3, 1, 4, 3, 7, 1, 3],
  [3, 3, 7, 1, 4, 1, 3],
  [3, 2, 3, 1, 9, 1, 3],
  [3, 1, 9, 2, 3, 1, 3],
  [3, 1, 7, 3, 5, 1, 3],
  [3, 3, 5, 1, 7, 1, 3],
  [3, 2, 1, 3, 5, 2, 3],
  [3, 3, 5, 2, 1, 2, 3],
  [3, 3, 1, 1, 2, 2, 3],
  [3, 1, 2, 3, 1, 2, 3],
  [3, 5, 1, 3, 7, 2, 3],
  [3, 3, 7, 5, 1, 2, 3],
  [3, 5, 3, 2, 3, 2, 3],
  [3, 2, 3, 5, 3, 2, 3],
  [3, 1, 5, 1, 9, 1, 6],
  [3, 1, 9, 1, 5, 1, 6],
  [3, 1, 6, 1, 7, 1, 6],
  [3, 1, 7, 1, 6, 1, 6],
  [3, 1, 4, 1, 15, 1, 6],
  [3, 1, 15, 1, 4, 1, 6],
  [4, 2, 1, 1, 7, 1, 3],
  [4, 3, 1, 1, 5, 1, 3],
  [4, 5, 1, 1, 4, 1, 3],
  [4, 3, 2, 1, 11, 1, 3],
  [4, 1, 2, 1, 9, 1, 6],
  [4, 2, 3, 1, 5, 1, 6],
  [4, 3, 5, 1, 6, 1, 6],
  [4, 2, 1, 5, 9, 1, 6],
];
const angleFromTangents = addition(
  "calc2-addition-angle",
  "두 탄젠트의 값으로 각의 크기 구하기",
  "탄젠트의 값을 구한 뒤 각의 범위를 살펴 크기를 정합니다.",
  () => [
    ...range(1, 9).flatMap((n) =>
      range(1, 7)
        .filter((d) => coprime(n, d) && n !== d)
        .flatMap((d) =>
          [0, 1, 2]
            .filter((mode) => (mode === 0 ? n < d : n > d))
            .map((mode) => [mode, n, d]),
        ),
    ),
    ...ANGLE_ROWS,
  ],
  // 0: 합이 π/4 · 1: 합이 3π/4 · 2: 차가 π/4 · 3, 4: 합과 차가 (u/w)π 이고 두 값이 √3 의 배수
  ([mode, n, d, p = 0, q = 1, u = 0, w = 1]) => {
    const other =
      mode > 2
        ? mul(num(p, q), root(3))
        : mode === 0
          ? num(d - n, d + n)
          : mode === 1
            ? num(n + d, n - d)
            : num(n - d, n + d);
    const first = mode > 2 ? mul(num(n, d), root(3)) : num(n, d);
    const minus = mode === 2 || mode === 4;
    const asked = minus ? sub(ALPHA, BETA) : add(ALPHA, BETA);
    return {
      ask: `$0 \\lt \\alpha \\lt \\frac{\\pi}{2}$, $0 \\lt \\beta \\lt \\frac{\\pi}{2}$이고 다음이 성립할 때, $${show(asked, true)}$의 크기를 구하시오.`,
      body: (t) =>
        listed(
          [
            `${show(tan(ALPHA), t)}=${show(first, t)}`,
            `${show(tan(BETA), t)}=${show(other, t)}`,
          ],
          t,
        ),
      answer: () =>
        valueAnswer(mode > 2 ? pi(u, w) : mode === 1 ? pi(3, 4) : pi(1, 4)),
      check: (answer) =>
        nearly(
          amount(answer),
          Math.atan(value(first)) + (minus ? -1 : 1) * Math.atan(value(other)),
          1e-10,
        ),
    };
  },
);

const linesAngle = addition(
  "calc2-addition-lines",
  "두 직선이 이루는 예각",
  "기울기를 탄젠트의 값으로 보고 덧셈정리를 씁니다.",
  () =>
    range(-4, 5).flatMap((m) =>
      range(-4, 5).flatMap((k) =>
        [1, 2, 3]
          .filter(
            (c) => m > k && m * k !== -1 && m * k !== 0 && thin(1, m, k, c),
          )
          .map((c) => [m, k, c]),
      ),
    ),
  ([m, k, c]) => ({
    ask: "다음 두 직선이 이루는 예각의 크기를 $\\theta$라 할 때, $\\tan{\\theta}$의 값을 구하시오.",
    body: (t) =>
      listed([`y=${show(line(m, c), t)}`, `y=${show(line(k, -c - 1), t)}`], t),
    answer: () => valueAnswer(num(Math.abs(m - k), Math.abs(1 + m * k))),
    check(answer) {
      const gap = Math.abs(Math.atan(m) - Math.atan(k));
      return nearly(
        amount(answer),
        Math.tan(Math.min(gap, Math.PI - gap)),
        1e-9,
      );
    },
  }),
);

const tangentRoots = addition(
  "calc2-addition-tangent-roots",
  "이차방정식의 두 근과 탄젠트의 덧셈정리",
  "두 근의 합과 곱을 덧셈정리에 대입합니다.",
  () =>
    [1, 2, 3].flatMap((a) =>
      nonzero(7).flatMap((b) =>
        range(-6, 6)
          .filter(
            (c) =>
              c !== 0 &&
              c !== a &&
              coprime(a, b, c) &&
              b * b - 4 * a * c > 0 &&
              thin(a === 1 ? 1 : 2, a, b, c),
          )
          .map((c) => [a, b, c]),
      ),
    ),
  ([a, b, c]) => ({
    ask: "다음 이차방정식의 두 근이 $\\tan{\\alpha}$, $\\tan{\\beta}$일 때, $\\tan{(\\alpha + \\beta)}$의 값을 구하시오.",
    body: (t) => `${show(polynomial([a, b, c]), t)}=0`,
    answer: () => valueAnswer(num(-b, a - c)),
    check(answer) {
      const w = Math.sqrt(b * b - 4 * a * c);
      const [p, r] = [(-b + w) / (2 * a), (-b - w) / (2 * a)];
      return nearly(
        amount(answer),
        Math.tan(Math.atan(p) + Math.atan(r)),
        1e-9,
      );
    },
  }),
);

const doubleAngle = addition(
  "calc2-addition-double",
  "두 배인 각의 삼각함수의 값",
  "덧셈정리에서 두 각을 같게 놓습니다.",
  () =>
    range(0, TRIPLES.length - 1).flatMap((i) =>
      [0, 1, 2, 3].flatMap((quadrant) =>
        [0, 1, 2]
          .filter((f) => thin(1, i, quadrant, f) && (f === 0 || quadrant < 2))
          .map((f) => [i, quadrant, f]),
      ),
    ),
  ([i, quadrant, f]) => {
    const [a, b, r, c] = TRIPLES[i];
    const [ss, cs] = [SINE_SIGN[quadrant], COSINE_SIGN[quadrant]];
    const double = TRIG[f](mul(2, THETA));
    return {
      ask: `다음이 성립할 때, $${show(double, true)}$의 값을 구하시오.`,
      body: (t) =>
        listed(
          [
            `${show(sin(THETA), t)}=${show(num(ss * a, c), t)}`,
            quadrantRange(quadrant, t),
          ],
          t,
        ),
      answer: () =>
        valueAnswer(
          f === 0
            ? mul(num(2 * ss * cs * a * b, c * c), root(r))
            : f === 1
              ? num(c * c - 2 * a * a, c * c)
              : toE(surd(0, 2 * ss * cs * a * b, r, c * c - 2 * a * a)),
        ),
      check(answer) {
        const angle = angleIn(quadrant, a / c, Math.sqrt(1 - (a / c) ** 2));
        return nearly(
          amount(answer),
          value(double, Array(6).fill(angle)),
          1e-9,
        );
      },
    };
  },
);

// ───────────────────────── 삼각함수의 극한 ─────────────────────────

const ratioLimit = trigonometric(
  "calc2-trig-limit",
  "사인과 탄젠트가 있는 극한값",
  "각과 분모가 같아지도록 계수를 맞춥니다.",
  () =>
    [0, 1, 2, 3, 4, 5].flatMap((mode) =>
      [1, 2, 3, 4, 5, 6].flatMap((a) =>
        [1, 2, 3, 4, 5, 7]
          .filter((b) => coprime(a, b) && a !== b && thin(2, mode, a, b))
          .map((b) => [mode, a, b]),
      ),
    ),
  ([mode, a, b]) => {
    const [ax, bx] = [mul(a, X), mul(b, X)];
    const e =
      mode === 0
        ? over(sin(ax), bx)
        : mode === 1
          ? over(tan(ax), bx)
          : mode === 2
            ? over(sin(ax), sin(bx))
            : mode === 3
              ? over(sin(ax), tan(bx))
              : mode === 4
                ? over(tan(ax), sin(bx))
                : over(ax, sin(bx));
    return limitView(e, () => num(a, b));
  },
);

const cosineLimit = trigonometric(
  "calc2-trig-limit-cosine",
  "코사인이 있는 극한값",
  "분자와 분모에 같은 식을 곱해 사인으로 고칩니다.",
  () =>
    [0, 1, 2, 3].flatMap((mode) =>
      [1, 2, 3, 4, 5, 6].flatMap((a) =>
        [1, 2, 3, 4, 5]
          .filter(
            (b) =>
              coprime(a, b) && thin(1, mode, a, b) && (mode !== 3 || a !== b),
          )
          .map((b) => [mode, a, b]),
      ),
    ),
  ([mode, a, b]) => {
    const top = sub(1, cos(mul(a, X)));
    if (mode === 3)
      return limitView(over(top, sub(1, cos(mul(b, X)))), () =>
        num(a * a, b * b),
      );
    const bottom =
      mode === 0
        ? mul(b, pow(X, 2))
        : mode === 1
          ? mul(X, sin(mul(b, X)))
          : mul(X, tan(mul(b, X)));
    return limitView(over(top, bottom), () => num(a * a, 2 * b));
  },
);

const mixedTrig = trigonometric(
  "calc2-trig-limit-mixed",
  "삼각함수와 지수·로그함수가 섞인 극한값",
  "분자와 분모를 x로 나누어 공식의 모양으로 만듭니다.",
  () =>
    range(0, 5).flatMap((mode) =>
      [1, 2, 3, 4, 5, 6].flatMap((a) =>
        [1, 2, 3, 4, 5]
          .filter((b) => coprime(a, b) && a !== b && thin(2, mode, a, b))
          .map((b) => [mode, a, b]),
      ),
    ),
  ([mode, a, b]) => {
    const [ax, bx] = [mul(a, X), mul(b, X)];
    if (mode === 0)
      return limitView(over(sin(ax), sub(exp(bx), 1)), () => num(a, b));
    if (mode === 1)
      return limitView(over(ln(ordered(1, ax)), sin(bx)), () => num(a, b));
    if (mode === 2)
      return limitView(over(sub(exp(ax), 1), tan(bx)), () => num(a, b));
    if (mode === 3)
      return limitView(over(sin(ax), polynomial([1, b, 0])), () => num(a, b));
    if (mode === 4)
      return limitView(over(add(sin(ax), tan(bx)), mul(2, X)), () =>
        num(a + b, 2),
      );
    return limitView(over(tan(ax), ln(ordered(1, bx))), () => num(a, b));
  },
);

const shiftedTrig = trigonometric(
  "calc2-trig-limit-shifted",
  "0이 아닌 수에 가까워질 때의 삼각함수의 극한값",
  "x에서 가까워지는 수를 뺀 것을 새 문자로 놓아 0에서의 극한으로 고칩니다.",
  () => [
    ...range(1, 6).flatMap((a) =>
      [1, 2, 3]
        .filter((b) => coprime(a, b))
        .flatMap((b) => [
          [0, a, b],
          [1, a, b],
        ]),
    ),
    ...[1, 2, 3, 4].flatMap((k) =>
      [1, 2, 3, -1, -2, -3].flatMap((c) =>
        [
          [2, k, c],
          [3, k, c],
        ].filter((v) => thin(2, ...v)),
      ),
    ),
    ...[1, 2, 3].flatMap((k) => [1, 2, 3, 4].map((c) => [4, k, c])),
    ...[5, 6].flatMap((mode) =>
      [1, 2, 3].flatMap((a) =>
        [1, 2, 3, 4, 5].filter((b) => coprime(a, b)).map((b) => [mode, a, b]),
      ),
    ),
  ],
  ([mode, a, b]) => {
    // x → π, x → π/2, x → 정수
    if (mode === 0)
      return limitView(
        over(mul(a, sin(X)), mul(b, sub(X, PI))),
        () => num(-a, b),
        PI,
      );
    if (mode === 1)
      return limitView(
        over(mul(a, cos(X)), sub(mul(2 * b, X), mul(b, PI))),
        () => num(-a, 2 * b),
        pi(1, 2),
      );
    if (mode === 5)
      return limitView(
        over(mul(a, ordered(1, cos(X))), mul(b, pow(sub(X, PI), 2))),
        () => num(a, 2 * b),
        PI,
      );
    if (mode === 6)
      return limitView(
        over(
          mul(a, ordered(1, mul(-1, sin(X)))),
          mul(b, pow(sub(X, pi(1, 2)), 2)),
        ),
        () => num(a, 2 * b),
        pi(1, 2),
      );
    const sign = (a * b) % 2 ? -1 : 1;
    const angle = mul(a, PI, X);
    if (mode === 2)
      return limitView(over(sin(angle), sub(X, b)), () => mul(sign * a, PI), b);
    if (mode === 3)
      return limitView(over(tan(angle), sub(X, b)), () => mul(a, PI), b);
    return limitView(
      over(sin(angle), sub(pow(X, 2), b * b)),
      () => mul(num(sign * a, 2 * b), PI),
      b,
    );
  },
);

const trigConstants = trigonometric(
  "calc2-trig-constants",
  "삼각함수의 극한값으로 미지수 구하기",
  "극한값이 존재하고 분모가 0에 가까워지면 분자도 0에 가까워집니다.",
  () => [
    ...nonzero(6).flatMap((L) =>
      [1, 2, 3, 4].flatMap((c) =>
        [0, 1]
          .filter((mode) => thin(mode ? 1 : 2, mode, L, c))
          .map((mode) => [mode, L, c]),
      ),
    ),
    ...nonzero(5).flatMap((L) => [1, 2, 3].map((c) => [2, L, c])),
  ],
  ([mode, L, c]) => {
    if (mode === 0)
      return constantsView(
        (t) => limit("0", fractionOf("ax + b", show(sin(mul(c, X)), t), t), t),
        num(L),
        (x, a, b) => (a * x + b) / Math.sin(c * x),
        () => [c * L, 0],
      );
    if (mode === 1)
      return constantsView(
        (t) =>
          limit(
            "0",
            fractionOf(
              t ? "a\\cos{x} + b" : "a cos x + b",
              show(mul(c, pow(X, 2)), t),
              t,
            ),
            t,
          ),
        num(L),
        (x, a, b) => (a * Math.cos(x) + b) / (c * x * x),
        () => [-2 * c * L, 2 * c * L],
      );
    return constantsView(
      (t) =>
        limit(
          show(c, t),
          fractionOf("ax + b", t ? "\\sin{\\pi x}" : "sin πx", t),
          t,
        ),
      over(L, PI),
      (x, a, b) => (a * x + b) / Math.sin(Math.PI * x),
      () => {
        const a = c % 2 ? -L : L;
        return [a, -a * c];
      },
      c,
    );
  },
);

// ───────────────────────── 사인함수와 코사인함수의 도함수 ─────────────────────────

const trigDerivative = trigonometric(
  "calc2-derivative-trig",
  "사인함수와 코사인함수의 도함수",
  "사인을 미분하면 코사인이고, 코사인을 미분하면 사인에 음의 부호가 붙습니다.",
  () =>
    nonzero(5).flatMap((a) =>
      range(-5, 5).flatMap((b) =>
        [0, 1, 2, 3, 4]
          .filter((n) => (b !== 0 || n > 0) && thin(3, a, b, n))
          .map((n) => [a, b, n]),
      ),
    ),
  ([a, b, n]) => {
    const [g, dg] =
      n === 0
        ? [num(0), num(0)]
        : n === 4
          ? [exp(X), exp(X)]
          : [pow(X, n), mul(n, n > 1 ? pow(X, n - 1) : 1)];
    return derivativeView(add(mul(a, sin(X)), mul(b, cos(X)), g), () =>
      add(mul(a, cos(X)), mul(-b, sin(X)), dg),
    );
  },
);

const trigProduct = trigonometric(
  "calc2-derivative-trig-product",
  "삼각함수가 있는 곱의 도함수",
  "곱의 미분법을 씁니다.",
  () => [
    ...[0, 1].flatMap((mode) =>
      [1, 2, 3].flatMap((n) => [1, 2, 3, -1, -2, -3].map((a) => [mode, a, n])),
    ),
    ...[2, 3].flatMap((mode) =>
      [1, 2, 3, 4, -1, -2].flatMap((a) =>
        nonzero(4)
          .filter((b) => thin(2, mode, a, b))
          .map((b) => [mode, a, b]),
      ),
    ),
    ...[4, 5].flatMap((mode) =>
      [1, 2, 3, 4, -1, -2, -3].map((a) => [mode, a, 1]),
    ),
    ...nonzero(5).map((a) => [6, a, 1]),
    ...nonzero(3).flatMap((a) => [
      [7, a, 1],
      [8, a, 1],
    ]),
  ],
  ([mode, a, b]) => {
    const [S, K] = [sin(X), cos(X)];
    const lower = (n: number) => (n > 1 ? pow(X, n - 1) : num(1));
    if (mode === 0)
      return derivativeView(mul(a, pow(X, b), S), () =>
        add(mul(a * b, lower(b), S), mul(a, pow(X, b), K)),
      );
    if (mode === 1)
      return derivativeView(mul(a, pow(X, b), K), () =>
        add(mul(a * b, lower(b), K), mul(-a, pow(X, b), S)),
      );
    if (mode === 2)
      return derivativeView(mul(line(a, b), S), () =>
        add(mul(a, S), mul(line(a, b), K)),
      );
    if (mode === 3)
      return derivativeView(mul(line(a, b), K), () =>
        a > 0
          ? sub(mul(a, K), mul(line(a, b), S))
          : add(mul(a, K), mul(line(-a, -b), S)),
      );
    if (mode === 4)
      return derivativeView(mul(a, exp(X), S), () => mul(a, exp(X), add(S, K)));
    if (mode === 5)
      return derivativeView(mul(a, exp(X), K), () => mul(a, exp(X), sub(K, S)));
    if (mode === 6)
      return derivativeView(mul(a, S, K), () =>
        sub(mul(a, cos(X, 2)), mul(a, sin(X, 2))),
      );
    const [g, dg] = mode === 7 ? [S, K] : [K, mul(-1, S)];
    return derivativeView(
      mul(a, ln(X), g),
      () => add(over(mul(a, g), X), mul(a, ln(X), dg)),
      POSITIVE,
    );
  },
);

const SLOPE_ANGLES = [30, 45, 60, 120, 135, 150, 90, 180];
const trigSlope = trigonometric(
  "calc2-derivative-trig-value",
  "삼각함수의 미분계수",
  "도함수를 구해 주어진 각을 대입합니다.",
  () => [
    ...SLOPE_ANGLES.flatMap((d) =>
      nonzero(4).flatMap((a) =>
        nonzero(4)
          .filter(
            (b) =>
              (d % 60 !== 0 && d % 45 !== 0
                ? a % 2 === 0 || b % 2 === 0
                : true) && thin(5, d, a, b),
          )
          .map((b) => [0, d, a, b]),
      ),
    ),
    ...[90, 180, 360, 270].flatMap((d) =>
      [1, 2, 3, -1, -2].flatMap((a) => [
        [1, d, a, 0],
        [2, d, a, 0],
      ]),
    ),
  ],
  ([mode, d, a, b]) => {
    const x = pi(d, 180);
    if (mode === 0)
      return slopeView(add(mul(a, sin(X)), mul(b, cos(X))), x, () =>
        add(mul(a, cosine(d)), mul(-b, sine(d))),
      );
    return mode === 1
      ? slopeView(mul(a, X, sin(X)), x, () =>
          add(mul(a, sine(d)), mul(a, x, cosine(d))),
        )
      : slopeView(mul(a, X, cos(X)), x, () =>
          add(mul(a, cosine(d)), mul(-a, x, sine(d))),
        );
  },
);

export const HIGH_TRANSCENDENTAL_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    exponentialInfinity,
    growth,
    logInfinity,
    eDefinition,
    naturalLog,
    naturalEquation,
    basicLimit,
    baseLimit,
    mixedLimit,
    shiftedLimit,
    expLogConstants,
    exponentialDerivative,
    logDerivative,
    exponentialProduct,
    logProduct,
    expLogValue,
    reciprocalSpecial,
    reciprocalGiven,
    reciprocalIdentity,
    additionExact,
    additionRecognize,
    additionGiven,
    tangentGiven,
    angleFromTangents,
    linesAngle,
    tangentRoots,
    doubleAngle,
    ratioLimit,
    cosineLimit,
    mixedTrig,
    shiftedTrig,
    trigConstants,
    trigDerivative,
    trigProduct,
    trigSlope,
  ];
