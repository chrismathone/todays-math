import type { ArithmeticV2Definition } from "../../types";
import {
  cartesian,
  defineHigh,
  filtered,
  math,
  numericAnswer,
  range,
  rational,
  readNumeric,
  tuples,
} from "./core";

const base = {
  grade: "공통수학1" as const,
  strand: "자료·확률" as const,
  unit: "순열과 조합",
};
const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
type Index = number | string;
const P = (n: Index, r: Index, latex: boolean) =>
  latex ? `{}_{${n}}\\mathrm{P}_{${r}}` : `${n}P${r}`;
const C = (n: Index, r: Index, latex: boolean) =>
  latex ? `{}_{${n}}\\mathrm{C}_{${r}}` : `${n}C${r}`;

/** 만드는 쪽 — n 부터 r 개를 곱한다. */
const permutations = (n: number, r: number) =>
  range(n - r + 1, n).reduce((v, k) => v * k, 1);
const factorial = (n: number) => permutations(n, n);
const combinations = (n: number, r: number) =>
  permutations(n, r) / factorial(r);

/** 검산하는 쪽 — 파스칼의 삼각형을 덧셈으로만 쌓는다. nPr 은 «r번째 자리를 빼고 센 수» × 남은 수. */
const PASCAL: number[][] = [[1]];
for (const n of range(1, 24))
  PASCAL.push(
    range(0, n).map(
      (r) => (PASCAL[n - 1][r - 1] ?? 0) + (PASCAL[n - 1][r] ?? 0),
    ),
  );
const arranged = (n: number, r: number): number =>
  r > n ? 0 : r === 0 ? 1 : arranged(n, r - 1) * (n - r + 1);

const integer = (n: number) => numericAnswer(rational(n), "integer");
const read = (answer: Parameters<typeof readNumeric>[0]) => {
  const v = readNumeric(answer, "integer");
  return v && Number(v[0]);
};

const permutationValue = defineHigh({
  ...base,
  id: "h1-permutation-value",
  title: "순열의 수 계산",
  description: "n부터 하나씩 줄여 가며 r개를 곱합니다.",
  domain: () =>
    filtered(
      cartesian(range(3, 12), range(0, 5)),
      ([n, r]) =>
        r <= n &&
        (r > 1 || (n + 2 * r) % 4 === 0) &&
        permutations(n, r) <= 12000,
    ),
  prompt: ([n, r]) => both((t) => P(n, r, t), "값을 구하시오."),
  solve: ([n, r]) => integer(permutations(n, r)),
  check: ([n, r], answer) => read(answer) === PASCAL[n][r] * arranged(r, r),
});

const combinationValue = defineHigh({
  ...base,
  id: "h1-combination-value",
  title: "조합의 수 계산",
  description: "뽑는 수가 절반을 넘으면 남는 수로 바꾸어 계산합니다.",
  domain: () =>
    filtered(
      cartesian(range(4, 20), range(0, 20)),
      // 0개 · 1개 · 모두 뽑는 싱거운 것은 몇 개만 둔다.
      ([n, r]) =>
        r <= n &&
        combinations(n, r) <= 1000 &&
        ((r > 1 && r < n - 1) || (n < 10 && (n + r) % 4 === 0)),
    ),
  prompt: ([n, r]) => both((t) => C(n, r, t), "값을 구하시오."),
  solve: ([n, r]) => integer(combinations(n, r)),
  check: ([n, r], answer) => read(answer) === PASCAL[n][r],
});

const factorialQuotient = defineHigh({
  ...base,
  id: "h1-factorial-quotient",
  title: "계승이 들어 있는 식의 계산",
  description: "큰 계승을 작은 계승으로 약분합니다.",
  // n!/(a! b!), b = 0 이면 n!/a!
  domain: () =>
    filtered(
      cartesian(range(4, 12), range(2, 10), range(0, 6)),
      ([n, a, b]) => {
        if (b === 1 || a >= n || b > a || a + b > n) return false;
        return factorial(n) / factorial(a) / factorial(b) <= 10000;
      },
    ),
  prompt: ([n, a, b]) =>
    math(
      b ? `${n}!/(${a}!${b}!)` : `${n}!/${a}!`,
      `\\frac{${n}!}{${a}!${b ? `\\,${b}!` : ""}}`,
      "계산하시오.",
    ),
  solve: ([n, a, b]) => integer(permutations(n, n - a) / factorial(b)),
  check([n, a, b], answer) {
    const v = read(answer);
    return v !== null && v * arranged(a, a) * arranged(b, b) === arranged(n, n);
  },
});

const factorialValue = defineHigh({
  ...base,
  id: "h1-factorial-value",
  title: "계승의 값",
  description: "n!은 1부터 n까지의 자연수를 모두 곱한 것이고, 0! = 1입니다.",
  // [n, -1, 0] = n! · [n, m, s] = n! + s · m!
  domain: () =>
    tuples([
      ...range(0, 7).map((n) => [n, -1, 0]),
      ...range(2, 7).flatMap((n) =>
        range(0, n - 1).map((m) => [n, m, (n + m) % 2 ? 1 : -1]),
      ),
    ]),
  prompt: ([n, m, s]) =>
    math(
      m < 0 ? `${n}!` : `${n}! ${s < 0 ? "-" : "+"} ${m}!`,
      undefined,
      "계산하시오.",
    ),
  solve: ([n, m, s]) => integer(factorial(n) + (m < 0 ? 0 : s * factorial(m))),
  check([n, m, s], answer) {
    const v = read(answer);
    return (
      v !== null && v - (m < 0 ? 0 : s * arranged(m, m)) === arranged(n, n)
    );
  },
});

const permutationEquation = defineHigh({
  ...base,
  id: "h1-permutation-equation",
  title: "순열의 수를 알 때 전체 개수나 뽑는 개수 구하기",
  description: "연속하는 자연수의 곱으로 나타내어 구합니다.",
  // [0, n, r] nPr = 값, n 을 구함 · [1, n, r] r 을 구함 · [2, n, 3] nP3 = c·nP2
  domain: () =>
    tuples([
      ...range(4, 15).map((n) => [0, n, 2]),
      ...range(4, 10).map((n) => [0, n, 3]),
      ...range(5, 8).map((n) => [0, n, 4]),
      ...range(4, 9).flatMap((n) =>
        range(2, Math.min(4, n - 2)).map((r) => [1, n, r]),
      ),
      ...range(4, 14).map((n) => [2, n, 3]),
    ]),
  prompt: ([mode, n, r]) =>
    both(
      (t) =>
        mode === 0
          ? `${P("n", r, t)}=${permutations(n, r)}`
          : mode === 1
            ? `${P(n, "r", t)}=${permutations(n, r)}`
            : `${P("n", 3, t)}=${n - 2}${t ? " \\times " : "×"}${P("n", 2, t)}`,
      `다음 등식을 만족시키는 자연수 $${mode === 1 ? "r" : "n"}$의 값을 구하시오.`,
    ),
  solve: ([mode, n, r]) => integer(mode === 1 ? r : n),
  // 가능한 자연수를 모두 넣어, 맞는 것이 답 하나뿐인지 본다.
  check([mode, n, r], answer) {
    const v = read(answer);
    const right = arranged(n, r);
    const works = range(mode === 1 ? 1 : r, mode === 1 ? n : 24).filter((x) =>
      mode === 0
        ? arranged(x, r) === right
        : mode === 1
          ? arranged(n, x) === right
          : arranged(x, 3) === (n - 2) * arranged(x, 2),
    );
    return works.length === 1 && works[0] === v;
  },
});

/** 6 · nC3 = (n − 2) · nP2 의 양변을 약분한다. */
const shared = (n: number) =>
  [6, 3, 2, 1].find((k) => 6 % k === 0 && (n - 2) % k === 0)!;
const multiple = (k: number, latex: boolean) =>
  k === 1 ? "" : `${k}${latex ? " \\times " : "×"}`;
const combinationEquation = defineHigh({
  ...base,
  id: "h1-combination-equation",
  title: "조합의 수를 알 때 전체 개수나 뽑는 개수 구하기",
  description:
    "조합의 수의 식을 쓰거나, 뽑는 경우의 수와 뽑지 않을 것을 고르는 경우의 수가 같음을 씁니다.",
  // [0, n, r] nCr = 값 · [1, a, b] nCa = nCb · [2, n, s] nCr = nC(r−s)
  // [3, n, 2] nP2 + nC2 = 값 · [4, n, 3] 6·nC3 = (n−2)·nP2
  domain: () =>
    tuples([
      ...range(4, 16).map((n) => [0, n, 2]),
      ...range(5, 12).map((n) => [0, n, 3]),
      ...range(2, 9).flatMap((a) => range(a + 1, 10).map((b) => [1, a, b])),
      ...range(5, 15).flatMap((n) =>
        range(1, 4)
          .filter((s) => (n + s) % 2 === 0 && s < n)
          .map((s) => [2, n, s]),
      ),
      ...range(4, 14).map((n) => [3, n, 2]),
      ...range(4, 14).map((n) => [4, n, 3]),
    ]),
  prompt: ([mode, a, b]) =>
    both(
      (t) =>
        mode === 3
          ? `${P("n", 2, t)} + ${C("n", 2, t)}=${permutations(a, 2) + combinations(a, 2)}`
          : mode === 4
            ? `${multiple(6 / shared(a), t)}${C("n", 3, t)}=${multiple((a - 2) / shared(a), t)}${P("n", 2, t)}`
            : mode === 0
              ? `${C("n", b, t)}=${combinations(a, b)}`
              : mode === 1
                ? `${C("n", a, t)}=${C("n", b, t)}`
                : `${C(a, "r", t)}=${C(a, t ? `r-${b}` : `(r-${b})`, t)}`,
      `다음 등식을 만족시키는 자연수 $${mode === 2 ? "r" : "n"}$의 값을 구하시오.`,
    ),
  solve: ([mode, a, b]) =>
    integer(mode === 0 || mode > 2 ? a : mode === 1 ? a + b : (a + b) / 2),
  check([mode, a, b], answer) {
    const v = read(answer);
    const works =
      mode === 2
        ? range(b, a).filter((r) => PASCAL[a][r] === PASCAL[a][r - b])
        : range(b, 24).filter((n) =>
            mode === 3
              ? arranged(n, 2) + PASCAL[n][2] === arranged(a, 2) + PASCAL[a][2]
              : mode === 4
                ? 6 * PASCAL[n][3] === (a - 2) * arranged(n, 2)
                : mode === 0
                  ? PASCAL[n][b] === PASCAL[a][b]
                  : PASCAL[n][a] === PASCAL[n][b],
          );
    return works.length === 1 && works[0] === v;
  },
});

const OPERATORS = [
  ["×", "\\times"],
  ["+", "+"],
  ["-", "-"],
];
const mixedOperation = defineHigh({
  ...base,
  id: "h1-permutation-combination-mixed",
  title: "순열과 조합의 혼합 계산",
  description: "각각의 값을 구한 뒤 곱하거나 더하거나 뺍니다.",
  // [연산, 앞이 순열인가, n, r, m, s] — 뒤는 조합
  domain: () =>
    filtered(
      cartesian([0, 1, 2], [0, 1], range(4, 9), [2, 3], range(4, 8), [2, 3]),
      ([o, first, n, r, m, s]) => {
        const left = first ? permutations(n, r) : combinations(n, r);
        const right = combinations(m, s);
        // 조합끼리의 곱 · 합은 차례만 바꾼 것을 하나만 둔다.
        return (
          (first === 1 || o === 2 || n * 10 + r > m * 10 + s) &&
          (o === 0 ? left * right <= 2000 : o === 1 || left > right)
        );
      },
    ),
  prompt: ([o, first, n, r, m, s]) =>
    both(
      (t) =>
        `${(first ? P : C)(n, r, t)} ${OPERATORS[o][t ? 1 : 0]} ${C(m, s, t)}`,
      "계산하시오.",
    ),
  solve([o, first, n, r, m, s]) {
    const left = first ? permutations(n, r) : combinations(n, r);
    const right = combinations(m, s);
    return integer([left * right, left + right, left - right][o]);
  },
  check([o, first, n, r, m, s], answer) {
    const left = PASCAL[n][r] * (first ? arranged(r, r) : 1);
    const right = PASCAL[m][s];
    const v = read(answer);
    return (
      v !== null &&
      (o === 0
        ? v % left === 0 && v / left === right
        : o === 1
          ? v - right === left
          : v + right === left)
    );
  },
});

export const HIGH_COUNTING_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  factorialValue,
  factorialQuotient,
  permutationValue,
  permutationEquation,
  combinationValue,
  combinationEquation,
  mixedOperation,
];
