/**
 * HC10301 경우의 수 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 서른 유형과 «푸는 판단»이 다른 구조를 칸(난이도 × 형식)마다 하나씩 둔다. `args`는 비우고 `more`로 조건을
 * 고른다. 새 구조는 앞선 조건이 없으므로 갈래마다 둘까지(`pickMore`의 절반 상한)여서 갈래를 셋 이상 둔다 — 발문 틀
 * (`form`)이 묻는 것을 바꾸어 판단이 갈리게 한다. 같은 수로 묻는 것만 바꾼 문항은 같은 문항이므로 `twin`이 수의
 * 열쇠를 틀과 상관없이 쓴다.
 *
 * - 합의 법칙 · 곱의 법칙 · 수형도 · 빠짐없이 세기만 쓴다. 순열 · 조합의 기호와 공식, 계승은 쓰지 않는다.
 * - 객관식 오답은 실제로 잘못 계산한 값이고(`placed`), 그 설명대로 계산하면 그 보기의 값이 나온다.
 * - 서술형 채점 줄의 흔한 오류대로 하면 정답에 이르지 않고 맞는 중간값과도 다르다(`row` · `rowFault`).
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import { spec, type HighCase, type HighSpec, type Marked } from "../../spec";
import { grid, span, spread } from "../grid";
import { count, fresh, gcd, int, naturals, need, range, tuples } from "./check";
import { placed, prodT, row, rows, startOf, sumT, type At } from "./kit";
import { AND_RULE, CASE, DIVISORS, FACTORIZE, MULTIPLE, OR_RULE, OVERLAP } from "./names";
import { factorize, powT, rubricFault, withAt } from "./xkit";

const DICE = range(1, 6);
const divisorsOf = (v: number) => naturals(v, (d) => v % d === 0);
/** 약수의 개수(곱의 법칙) */
const tau = (v: number) => factorize(v).reduce((s, [, e]) => s * (e + 1), 1);
/** 약수의 개수를 세는 식 `4\times 3` (소인수 하나면 그 수) */
const tauT = (v: number) => {
  const f = factorize(v);
  return f.length ? prodT(f.map(([, e]) => e + 1)) : "1";
};
/** `$56=2^{3}\times 7$` (소수이면 `$13$`) */
const factored = (v: number) => {
  const f = factorize(v);
  return f.length === 1 && f[0][1] === 1 ? `$${v}$` : `$${v}=${powT(f)}$`;
};
/** 같은 차시 공개 유형과 견주는 «같은 수» 열쇠: 약수를 세는 수 */
const DIV = (v: number) => `div:${v}`;
/** 만들 수 없는 조건은 null(검사에서만 쓴다) */
const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};
/** 2를 모두 나누어 낸 홀수 부분 */
const oddPart = (v: number): number => (v % 2 === 0 ? oddPart(v / 2) : v);

/* ── 기본 ─────────────────────────────────────────────────────────────── */

const MULT_FORMS = [
  "$1$부터 $@$까지의 자연수 가운데 $@$의 배수도 아니고 $@$의 배수도 아닌 수의 개수는?",
  "$1$부터 $@$까지의 자연수 가운데 $@$의 배수이지만 $@$의 배수가 아닌 수의 개수는?",
  "$1$부터 $@$까지의 자연수 가운데 $@$의 배수이거나 $@$의 배수인 수의 개수는?",
] as const;
const MULT_BRANCH = ["어느 것의 배수도 아님", "한쪽의 배수만", "어느 하나의 배수"] as const;

const multiplesOfTwo = spec({
  key: "multiples-of-two-numbers-up-to-n",
  format: "객관식",
  difficulty: "기본",
  title: "두 수의 배수에 관한 조건을 만족시키는 수의 개수",
  ability: "calculation",
  plan: "두 수의 배수를 각각 세고, 두 수의 공배수는 최소공배수의 배수로 센 뒤 겹치는 것을 한 번만 센다.",
  why: "두 수의 배수의 개수와 공배수의 개수로 합의 법칙을 쓰면 된다.",
  concepts: [1],
  pre: [OR_RULE, OVERLAP, MULTIPLE],
  prompt: MULT_FORMS,
  args: [],
  more: {
    domain: "n은 60~200(10의 배수), 두 수 a<b는 3~15이고 a는 b의 약수가 아니다. 발문 틀 셋",
    when: "n 이하에 두 수의 공배수가 있다. 실제 잘못으로 센 오답이 넷이다.",
    branch: "어느 것의 배수도 아님 / 한쪽의 배수만 / 어느 하나의 배수",
    load: "n 200 이하",
    each: () =>
      withAt(
        spread(
          grid(
            [0, 1, 2],
            span(6, 20).map((t) => t * 10),
            span(3, 9),
            span(4, 15),
          ),
          "multiples-of-two-numbers-up-to-n",
        ),
      ),
    test: (form, n, a, b) =>
      (b <= a && "차례") ||
      (b % a === 0 && "약수 관계") ||
      (Math.floor((n * gcd(a, b)) / (a * b)) === 0 && "공배수 없음"),
    // 같은 수로 묻는 것만 바꾼 문항은 같은 문항이다.
    twin: (form, n, a, b) => [`${n},${a},${b}`],
    same: (form, n, a, b) => [`mult:${n},${a},${b}`],
    count: 5,
  },
  make(form: number, n: number, a: number, b: number, at: At) {
    const g = gcd(a, b);
    const L = (a * b) / g;
    const x = Math.floor(n / a);
    const y = Math.floor(n / b);
    const z = Math.floor(n / L);
    const w = Math.floor(n / (a * b));
    need(z > 0, "공배수가 없습니다.");
    const or = x + y - z;
    const v = [n - or, x - z, or][form];
    const lcm =
      g === 1
        ? `$${a}$, $${b}$는 서로소이므로 두 수의 공배수는 $${L}$의 배수이고, 그 개수는 $${z}$이다.`
        : `두 수의 공배수는 최소공배수 $${L}$의 배수이므로 그 개수는 $${z}$이다.`;
    const last = [
      `$${a}$의 배수이거나 $${b}$의 배수인 수는 $${x}+${y}-${z}=${or}$개이므로, 어느 것의 배수도 아닌 수의 개수는 $${n}-${or}=${v}$이다.`,
      `$${a}$의 배수 가운데 $${b}$의 배수이기도 한 것은 두 수의 공배수이므로 빼면 $${x}-${z}=${v}$이다.`,
      `겹치는 공배수를 한 번 빼면 $${x}+${y}-${z}=${v}$이다.`,
    ][form];
    const product = `두 수의 공배수를 두 수의 곱 $${a * b}$의 배수로 보아`;
    const slips: [number, string][] =
      form === 0
        ? [
            [n - x - y, `겹치는 공배수 $${z}$개를 다시 더하지 않아 $${n}-${x}-${y}=${n - x - y}$로 구했다.`],
            [n - x - y + 2 * z, `공배수 $${z}$개를 두 번 더해 $${n}-${x}-${y}+${2 * z}=${n - x - y + 2 * z}$로 구했다.`],
            [n - x, `$${b}$의 배수를 빼지 않아 $${n}-${x}=${n - x}$로 구했다.`],
            [n - y, `$${a}$의 배수를 빼지 않아 $${n}-${y}=${n - y}$로 구했다.`],
            [n - z, `두 수의 공배수만 빼어 $${n}-${z}=${n - z}$로 구했다.`],
            [or, `$${a}$의 배수이거나 $${b}$의 배수인 수를 세어 $${x}+${y}-${z}=${or}$로 구했다.`],
            [x + y, `전체에서 빼지 않고 두 수의 배수의 개수를 더하기만 해 $${x}+${y}=${x + y}$로 구했다.`],
          ]
        : form === 1
          ? [
              [x, `$${b}$의 배수인 것을 빼지 않아 $${a}$의 배수의 개수 $${x}$를 답으로 썼다.`],
              [x - y, `$${b}$의 배수를 모두 빼어 $${x}-${y}=${x - y}$로 구했다.`],
              [or, `$${a}$의 배수이거나 $${b}$의 배수인 수를 세어 $${x}+${y}-${z}=${or}$로 구했다.`],
              [x + y - 2 * z, `두 수 가운데 한 수의 배수이기만 한 수를 세어 $${x}+${y}-${2 * z}=${x + y - 2 * z}$로 구했다.`],
              [x - 2 * z, `공배수 $${z}$개를 두 번 빼어 $${x}-${2 * z}=${x - 2 * z}$로 구했다.`],
              [y - z, `$${b}$의 배수이지만 $${a}$의 배수가 아닌 수를 세어 $${y}-${z}=${y - z}$로 구했다.`],
              [z, `두 수의 공배수의 개수 $${z}$를 답으로 썼다.`],
            ]
          : [
              [x + y, `겹치는 공배수를 빼지 않아 $${x}+${y}=${x + y}$로 구했다.`],
              [x + y - 2 * z, `겹치는 공배수를 두 번 빼어 $${x}+${y}-${2 * z}=${x + y - 2 * z}$로 구했다.`],
              [n - or, `어느 것의 배수도 아닌 수를 세어 $${n}-${or}=${n - or}$로 구했다.`],
              [x, `$${b}$의 배수를 세지 않아 $${a}$의 배수의 개수 $${x}$를 답으로 썼다.`],
              [y, `$${a}$의 배수를 세지 않아 $${b}$의 배수의 개수 $${y}$를 답으로 썼다.`],
              [z, `«이거나»를 «이면서»로 읽어 두 수의 공배수의 개수 $${z}$를 답으로 썼다.`],
            ];
    // 두 수가 서로소가 아니면 공배수를 두 수의 곱의 배수로 보는 잘못이 다른 값을 낸다.
    if (g > 1)
      slips.push(
        form === 0
          ? [n - x - y + w, `${product} $${n}-${x}-${y}+${w}=${n - x - y + w}$로 구했다.`]
          : form === 1
            ? [x - w, `${product} $${x}-${w}=${x - w}$로 구했다.`]
            : [x + y - w, `${product} $${x}+${y}-${w}=${x + y - w}$로 구했다.`],
      );
    return {
      branch: MULT_BRANCH[form],
      form,
      slots: [n, a, b],
      answer: `$${v}$`,
      steps: [
        `$1$부터 $${n}$까지의 자연수 가운데 $${a}$의 배수는 $${x}$개, $${b}$의 배수는 $${y}$개이다.`,
        lcm,
        last,
      ],
      wrong: placed(v, slips, at, n),
    };
  },
  check([n, a, b], form) {
    fresh();
    const [N, A, B] = [int(n), int(a), int(b)];
    need(N <= 1000 && A > 1 && B > 1, "수가 알맞지 않습니다.");
    const all = range(1, N);
    const ok = [
      (k: number) => k % A !== 0 && k % B !== 0,
      (k: number) => k % A === 0 && k % B !== 0,
      (k: number) => k % A === 0 || k % B === 0,
    ][form];
    return res(count(all, ok));
  },
});

const COMMON_FORMS = [
  "두 수 $@$, $@$의 양의 공약수의 개수를 구하시오.",
  "두 수 $@$, $@$의 양의 공약수 가운데 짝수의 개수를 구하시오.",
  "두 수 $@$, $@$의 양의 공약수 가운데 홀수의 개수를 구하시오.",
] as const;
const COMMON_BRANCH = ["공약수 전체", "짝수인 공약수", "홀수인 공약수"] as const;

const commonDivisorCount = spec({
  key: "common-divisors-of-two-numbers",
  format: "단답형",
  difficulty: "기본",
  title: "두 수의 공약수의 개수",
  ability: "understanding",
  plan: "두 수의 공약수는 최대공약수의 약수이므로, 최대공약수를 소인수분해하여 약수의 개수를 곱의 법칙으로 센다.",
  why: "최대공약수를 구하면 약수의 개수를 세는 것과 같다.",
  concepts: [2, 4],
  pre: [FACTORIZE, DIVISORS, AND_RULE],
  prompt: COMMON_FORMS,
  args: [],
  more: {
    domain: "최대공약수 G는 12~120, 두 수는 G에 서로소인 두 수 2~7을 곱한 것(1000 이하). 발문 틀 셋",
    when: "짝수 · 홀수를 묻는 틀은 G가 짝수이고 홀수인 소인수가 있다.",
    branch: "공약수 전체 / 짝수인 공약수 / 홀수인 공약수",
    load: "두 수 1000 이하",
    each: () =>
      spread(
        grid([0, 1, 2], span(12, 120), span(2, 7), span(2, 7)),
        "common-divisors-of-two-numbers",
      ),
    test: (form, G, u, w) =>
      (u >= w && "차례") ||
      (gcd(u, w) !== 1 && "서로소가 아님") ||
      (G * w > 1000 && "수가 큼") ||
      (tau(G) < 6 && "약수가 적음") ||
      (form > 0 && (G % 2 !== 0 || oddPart(G) === 1) && "짝수 · 홀수가 갈리지 않음"),
    // 같은 최대공약수로 묻는 것만 바꾼 문항은 같은 문항이다. 세는 식이 같은 것도 고르지 않는다.
    twin: (form, G) => [`G:${G}`, `e:${form}:${tauT([G, G / 2, oddPart(G)][form])}`],
    same: (form, G) => [DIV(G)],
    count: 5,
  },
  make(form: number, G: number, u: number, w: number) {
    const A = G * u;
    const B = G * w;
    const odd = oddPart(G);
    need(form === 0 || (G % 2 === 0 && odd > 1), "짝수 · 홀수가 갈리지 않습니다.");
    const v = [tau(G), tau(G / 2), tau(odd)][form];
    const fit = [
      `$${G}=${powT(factorize(G))}$의 양의 약수의 개수는 $${tauT(G)}$이다.`,
      `짝수인 공약수는 $2$에 $${G / 2}$의 양의 약수를 곱한 것이고, ${factored(G / 2)}의 양의 약수의 개수는 $${tauT(G / 2)}$이다.`,
      `홀수인 공약수는 소인수 $2$를 갖지 않으므로 ${factored(odd)}의 양의 약수이고, 그 개수는 $${tauT(odd)}$이다.`,
    ][form];
    return {
      branch: COMMON_BRANCH[form],
      form,
      slots: [A, B],
      answer: `$${v}$`,
      steps: [
        `$${A}=${powT(factorize(A))}$, $${B}=${powT(factorize(B))}$이므로 두 수의 최대공약수는 $${G}=${powT(factorize(G))}$이다.`,
        `두 수의 양의 공약수는 최대공약수 $${G}$의 양의 약수이다.`,
        fit,
      ],
    };
  },
  check([a, b], form) {
    fresh();
    const [A, B] = [int(a), int(b)];
    need(A <= 1000 && B <= 1000, "수가 큽니다.");
    const common = divisorsOf(Math.min(A, B)).filter((d) => A % d === 0 && B % d === 0);
    const ok = [() => true, (d: number) => d % 2 === 0, (d: number) => d % 2 === 1][form];
    return res(count(common, ok), [Math.max(...common)]);
  },
});

const PAIR_FORMS = [
  "두 자연수 $x$, $y$에 대하여 $x\\times y=@$, $x\\leq y$를 만족시키는 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
  "두 자연수 $x$, $y$에 대하여 $x\\times y=@$, $x<y$를 만족시키는 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
] as const;

const productPairs = spec({
  key: "product-of-two-naturals-ordered-pair",
  format: "서술형",
  difficulty: "기본",
  title: "곱이 정해진 두 자연수의 순서쌍",
  ability: "understanding",
  plan: "x는 그 수의 약수이고 y가 하나로 정해지므로 약수의 개수를 세고, 약수를 곱이 그 수인 두 수끼리 짝지어 반으로 나눈다.",
  why: "약수의 개수를 곱의 법칙으로 세고 짝을 지어 x≤y인 것만 고르면 된다.",
  concepts: [2, 4],
  pre: [FACTORIZE, DIVISORS],
  prompt: PAIR_FORMS,
  args: [],
  more: {
    domain: "N은 36~900, 약수 8개 이상. 발문 틀 둘(x≤y · x<y)",
    when: "제곱수이면 x=y인 짝이 하나 있어 두 틀의 답이 갈린다.",
    branch: "제곱수, x≤y / 제곱수, x<y / 제곱수가 아님",
    load: "N 900 이하",
    each: () =>
      spread(grid([0, 1], span(36, 900)), "product-of-two-naturals-ordered-pair"),
    test: (form, N) => {
      const square = Number.isInteger(Math.sqrt(N));
      return (
        (tau(N) < 8 && "약수가 적음") ||
        (!square && form === 1 && "제곱수가 아니면 두 틀이 같음") ||
        (factorize(N).length < 2 && "소인수 하나")
      );
    },
    twin: (form, N) => [`N:${N}`, `e:${form}:${tauT(N)}:${Number.isInteger(Math.sqrt(N))}`],
    same: (form, N) => [DIV(N)],
    audit: (form, N) => rubricFault(tryMake(() => makePairs(form, N))),
    count: 5,
  },
  make: (form: number, N: number) => makePairs(form, N),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N <= 1000, "수가 큽니다.");
    const ds = divisorsOf(N);
    const v = count(ds, (x) => (form === 0 ? x <= N / x : x < N / x));
    return res(v, [ds.length], [v]);
  },
});
function makePairs(form: number, N: number): HighCase {
    const f = factorize(N);
    const d = tau(N);
    const r = Math.round(Math.sqrt(N));
    const square = r * r === N;
    const v = square ? (form === 0 ? (d + 1) / 2 : (d - 1) / 2) : d / 2;
    const small = divisorsOf(N).filter((x) => (form === 0 ? x * x <= N : x * x < N));
    // 흔한 오류: 한 소인수의 지수만 골라 약수를 센다. 끝까지 짝지을 수 있게(제곱수면 홀수 개, 아니면 짝수 개) 그 소인수를 고른다.
    const [p1, e1] = f.find(([, e]) => (square ? true : (e + 1) % 2 === 0)) ?? f[0];
    const only = e1 + 1;
    const onlyEnd = square ? (form === 0 ? (only + 1) / 2 : (only - 1) / 2) : only / 2;
    need(only !== d && only !== v && onlyEnd !== v && Number.isInteger(onlyEnd), "흔한 오류의 값이 맞는 값과 같습니다.");
    const pairText = square
      ? `$${r}\\times ${r}$만 두 수가 같고 나머지 $${d - 1}$개의 약수는 서로 다른 두 수의 짝 $${(d - 1) / 2}$쌍으로 나뉜다.`
      : `$${N}$은 제곱수가 아니므로 두 수가 같은 짝은 없고, $${d}$개의 약수는 서로 다른 두 수의 짝 $${d / 2}$쌍으로 나뉜다.`;
    const finish = square
      ? form === 0
        ? `각 쌍에서 작은 수를 $x$로 하는 $${(d - 1) / 2}$가지에 $x=y=${r}$인 $1$가지를 더하면 $${(d - 1) / 2}+1=${v}$이다.`
        : `$x<y$이므로 $x=y=${r}$인 경우는 빼고, 각 쌍에서 작은 수를 $x$로 하는 $${v}$가지이다.`
      : `각 쌍에서 작은 수를 $x$로 하면 되므로 $${v}$가지이다.`;
    const errorRow: readonly [string, number] = square
      ? form === 0
        ? [`$x=y=${r}$인 경우를 빠뜨려 $${(d - 1) / 2}$로 구했다.`, (d - 1) / 2]
        : [`$x=y=${r}$인 경우까지 세어 $${(d + 1) / 2}$로 구했다.`, (d + 1) / 2]
      : [`$x$, $y$가 모두 $1$이 아니라고 보아 $(1, ${N})$을 빼고 $${d / 2}-1=${d / 2 - 1}$로 구했다.`, d / 2 - 1];
  return {
    branch: square ? (form === 0 ? "제곱수, x≤y" : "제곱수, x<y") : "제곱수가 아님",
    form,
    slots: [N],
    answer: `$${v}$`,
    steps: pairSteps(
      `$x$를 정하면 $y$가 하나로 정해지므로, 순서쌍의 개수는 조건에 맞는 $x$의 개수와 같다.`,
      form === 0
        ? `약수 $x$와 $${N}\\div x$는 곱이 $${N}$인 짝을 이루고, 짝마다 두 수 가운데 작지 않은 쪽이 $y$이다.`
        : `약수 $x$와 $${N}\\div x$는 곱이 $${N}$인 짝을 이루고, 서로 다른 두 수의 짝마다 큰 쪽이 $y$이다.`,
      `따라서 구하는 순서쌍의 개수는 $${v}$이다.`,
      rows(
        row(
          `$x$는 $${N}$의 양의 약수이고, $x$를 정하면 $y=${N}\\div x$가 하나로 정해진다. $${N}=${powT(f)}$이므로 양의 약수의 개수는 $${tauT(N)}$이다.`,
          `$x$가 $${N}$의 약수임은 밝혔으나 약수의 개수를 잘못 셌다.`,
          startOf(
            `$x$는 $${N}$의 약수이고 $${form === 0 ? "x\\leq y" : "x<y"}$이므로 $x^{2}${form === 0 ? "\\leq " : "<"}${N}$인 약수 $x$만 찾으면 됨을 밝혔다.`,
            small.length,
          ),
          [
            `$${p1}$의 지수만 골라 약수를 $${only}$개로 셌다.`,
            only,
          ],
          d,
          onlyEnd,
        ),
        row(
          `곱이 $${N}$인 두 약수를 짝지으면 ${pairText} ${finish}`,
          square
            ? `약수를 짝지었으나 $x=y=${r}$인 경우를 조건에 맞게 처리하지 못했다.`
            : `약수를 짝지었으나 짝마다 $x\\leq y$인 것 하나만 고르지 않았다.`,
          [
            `$x^{2}${form === 0 ? "\\leq " : "<"}${N}$인 약수 $x$를 늘어놓으면 ${small.map((t) => `$${t}$`).join(", ")}의 $${v}$가지이다.`,
            v,
          ],
          errorRow,
          v,
          errorRow[1],
        ),
      ),
    ),
  };
}
/** 서술형의 풀이: 머리 · 채점 줄 · 사이 · 채점 줄 · 맺음(채점 줄이 셋 이상이면 사이 글은 첫 사이에만). */
const pairSteps = (
  head: string,
  middle: string,
  last: string,
  marked: readonly Marked[],
): (string | Marked)[] => [head, marked[0], middle, ...marked.slice(1), last];

/* ── 응용 ─────────────────────────────────────────────────────────────── */

const SQUARE_FORMS = [
  "가로 $@$칸, 세로 $@$칸으로 이루어진 바둑판 모양의 도형이 있다. 이 도형의 선을 따라 그릴 수 있는 크고 작은 정사각형의 개수는? (단, 한 칸은 정사각형이다.)",
  "가로 $@$칸, 세로 $@$칸으로 이루어진 바둑판 모양의 도형이 있다. 이 도형의 선을 따라 그릴 수 있는 정사각형 가운데 한 변이 $2$칸 이상인 것의 개수는? (단, 한 칸은 정사각형이다.)",
  "가로 $@$칸, 세로 $@$칸으로 이루어진 바둑판 모양의 도형이 있다. 이 도형의 선을 따라 그릴 수 있는 정사각형 가운데 한 변이 짝수 칸인 것의 개수는? (단, 한 칸은 정사각형이다.)",
] as const;
const SQUARE_BRANCH = ["모든 크기", "한 변이 2칸 이상", "한 변이 짝수 칸"] as const;

const squaresInGrid = spec({
  key: "squares-in-board",
  format: "객관식",
  difficulty: "응용",
  title: "바둑판 모양의 도형에서 찾는 정사각형",
  ability: "understanding",
  plan: "정사각형을 한 변의 칸 수로 나누고, 크기마다 놓을 수 있는 자리를 가로 · 세로로 세어 곱한 뒤 더한다.",
  why: "크기로 경우를 나누면 각 경우는 곱의 법칙, 모두는 합의 법칙으로 센다.",
  concepts: [1, 2],
  pre: [OR_RULE, AND_RULE],
  prompt: SQUARE_FORMS,
  args: [],
  more: {
    domain: "가로 m칸 3~8, 세로 n칸 3~6(m≥n). 발문 틀 셋",
    when: "가로와 세로가 다르거나 같다. 실제 잘못으로 센 오답이 넷이다.",
    branch: "모든 크기 / 한 변이 2칸 이상 / 한 변이 짝수 칸",
    load: "정사각형 200개 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(3, 8), span(3, 6)), "squares-in-board")),
    test: (form, m, n) => (m < n && "차례") || (form === 2 && n < 4 && "짝수 크기가 하나뿐"),
    twin: (form, m, n) => [`${m},${n}`],
    count: 5,
  },
  make(form: number, m: number, n: number, at: At) {
    const sizes = range(1, n);
    const at1 = (s: number, dm = 0) => (m - s + 1 + dm) * (n - s + 1 + dm);
    const keep = [() => true, (s: number) => s >= 2, (s: number) => s % 2 === 0][form];
    const used = sizes.filter(keep);
    const sum = (list: readonly number[], dm = 0) => list.reduce((t, s) => t + at1(s, dm), 0);
    const v = sum(used);
    const all = sum(sizes);
    const tri = (k: number) => (k * (k + 1)) / 2;
    const rect = tri(m) * tri(n);
    /** 0인 항은 적지 않는 합의 식 */
    const sumOf = (terms: readonly number[]) => sumT(terms.filter((t) => t > 0));
    const counted = (list: readonly number[], dm = 0) => sumOf(list.map((s) => at1(s, dm)));
    const name = ["", "한 변이 $2$칸 이상인 ", "한 변이 짝수 칸인 "][form];
    const slips: [number, string][] = [
      [sum(used, -1), `한 변이 $k$칸인 정사각형을 가로 $${m}-k$개, 세로 $${n}-k$개의 자리에 놓는다고 보아 $${counted(used, -1)}$로 구했다.`],
      [sum(used, 1), `칸이 아닌 선의 수로 자리를 세어 한 변이 $k$칸인 정사각형을 가로 $${m + 2}-k$개, 세로 $${n + 2}-k$개로 보아 $${counted(used, 1)}$로 구했다.`],
      [at1(used[0]), `가장 작은 ${name}정사각형만 세어 $${at1(used[0])}$로 구했다.`],
      [rect, `정사각형이 아닌 직사각형까지 세어 $(${range(1, m).join("+")})\\times(${range(1, n).join("+")})=${rect}$로 구했다.`],
    ];
    if (used.length > 1)
      slips.push([sum(used.slice(0, -1)), `한 변이 $${used[used.length - 1]}$칸인 가장 큰 정사각형을 빠뜨려 $${counted(used.slice(0, -1))}$로 구했다.`]);
    const wide = used.map((s) => m - s + 1);
    const tall = used.map((s) => n - s + 1);
    slips.push(
      [wide.reduce((t, k) => t + k, 0), `크기마다 가로로 놓는 자리의 수만 세고 세로의 자리 수를 곱하지 않아 $${sumT(wide)}$로 구했다.`],
      [tall.reduce((t, k) => t + k, 0), `크기마다 세로로 놓는 자리의 수만 세고 가로의 자리 수를 곱하지 않아 $${sumT(tall)}$로 구했다.`],
    );
    if (form > 0)
      slips.push(
        [all, `한 변의 칸 수의 조건을 빠뜨리고 크고 작은 정사각형을 모두 세어 $${counted(sizes)}$로 구했다.`],
        [
          all - v,
          `${form === 1 ? "한 변이 $1$칸인" : "한 변이 홀수 칸인"} 정사각형만 세어 $${counted(sizes.filter((s) => !keep(s)))}$로 구했다.`,
        ],
      );
    return {
      branch: SQUARE_BRANCH[form],
      form,
      slots: [m, n],
      answer: `$${v}$`,
      steps: [
        `한 변이 $k$칸인 정사각형은 가로로 $${m}-k+1$개, 세로로 $${n}-k+1$개의 자리에 놓을 수 있으므로 $(${m + 1}-k)\\times(${n + 1}-k)$개이다.`,
        `${name}정사각형의 한 변은 ${used.map((s) => `$${s}$`).join(", ")}칸이고, 그 개수는 차례로 ${used.map((s) => `$${at1(s)}$`).join(", ")}이다.`,
        `따라서 구하는 개수는 $${counted(used)}$이다.`,
      ],
      wrong: placed(v, slips, at),
    };
  },
  check([m, n], form) {
    fresh();
    const [M, N] = [int(m), int(n)];
    need(M <= 10 && N <= 10, "칸이 많습니다.");
    // 격자점 두 개를 대각선의 양 끝(왼쪽 아래 · 오른쪽 위)으로 하는 정사각형을 모두 늘어놓는다.
    const pts = tuples([range(0, M), range(0, N)]);
    const sq = tuples([pts, pts]).filter(
      ([[a, b], [c, d]]) => c - a === d - b && c > a,
    );
    const ok = [() => true, (s: number) => s >= 2, (s: number) => s % 2 === 0][form];
    return res(count(sq, ([[a], [c]]) => ok(c - a)));
  },
});

const DICE_FORMS = [
  "서로 다른 세 개의 주사위를 동시에 던질 때, 나오는 세 눈의 수의 합이 $@$인 경우의 수를 구하시오.",
  "서로 다른 세 개의 주사위를 동시에 던질 때, 나오는 세 눈의 수의 합이 $@$ 이하인 경우의 수를 구하시오.",
] as const;

const threeDiceSum = spec({
  key: "three-dice-sum",
  format: "단답형",
  difficulty: "응용",
  title: "세 주사위의 눈의 수의 합",
  ability: "calculation",
  plan: "첫째 주사위의 눈으로 경우를 나누고, 나머지 두 눈의 합이 정해질 때 두 눈이 모두 1 이상 6 이하인 경우를 센다.",
  why: "한 주사위의 눈으로 나누면 두 주사위의 경우를 세는 문제로 바뀐다.",
  concepts: [1, 3],
  pre: [OR_RULE, CASE],
  prompt: DICE_FORMS,
  args: [],
  more: {
    domain: "합 s는 5~12(합이 s인 틀), 5~8(s 이하인 틀)",
    when: "합이 s인 것과 21-s인 것은 눈 x를 7-x로 바꾼 같은 문항이어서 s는 10 이하만 고른다.",
    branch: "합이 s, 6을 넘는 눈 없음 / 합이 s, 6을 넘는 눈을 뺌 / 합이 s 이하",
    load: "경우 60가지 이하",
    each: () => [
      ...span(6, 10).map((s) => [0, s] as [number, number]),
      ...span(5, 8).map((s) => [1, s] as [number, number]),
    ],
    twin: (form, s) => [form === 0 ? `s:${Math.min(s, 21 - s)}` : `le:${s}`],
    count: 5,
  },
  make(form: number, s: number) {
    const ways = (a: number) =>
      form === 0
        ? count(tuples([DICE, DICE]), ([b, c]) => a + b + c === s)
        : count(tuples([DICE, DICE]), ([b, c]) => a + b + c <= s);
    const firsts = DICE.filter((a) => ways(a) > 0);
    const counts = firsts.map(ways);
    const v = counts.reduce((t, k) => t + k, 0);
    const over = form === 0 && s > 8;
    const line = (a: number) => {
      const t = s - a;
      if (form === 1)
        return t === 2
          ? `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $2$ 이하이므로 두 눈이 모두 $1$인 $1$가지`
          : `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $${t}$ 이하이고, 합이 $2$부터 $${t}$까지인 경우를 더해 $${sumT(range(1, t - 1))}$가지`;
      if (t === 2) return `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $2$이므로 두 눈이 모두 $1$인 $1$가지`;
      if (t === 12) return `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $12$이므로 두 눈이 모두 $6$인 $1$가지`;
      return t > 7
        ? `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $${t}$이고, 다른 눈이 $6$ 이하이려면 한 눈은 $${t - 6}$부터 $6$까지이므로 $${ways(a)}$가지`
        : `첫째 눈이 $${a}$이면 나머지 두 눈의 합이 $${t}$이므로 한 눈은 $1$부터 $${t - 1}$까지 $${ways(a)}$가지`;
    };
    return {
      branch:
        form === 1 ? "합이 s 이하" : over ? "합이 s, 6을 넘는 눈을 뺌" : "합이 s, 6을 넘는 눈 없음",
      form,
      slots: [s],
      answer: `$${v}$`,
      steps: [
        `첫째 주사위의 눈으로 경우를 나눈다. 각 경우에 나머지 두 눈은 각각 $1$ 이상 $6$ 이하이다.`,
        `${firsts.map(line).join(", ")}이다.`,
        `따라서 구하는 경우의 수는 $${sumT(counts)}$이다.`,
      ],
    };
  },
  check([s], form) {
    fresh();
    const S = int(s);
    const all = tuples([DICE, DICE, DICE]);
    const v = count(all, (t) => (form === 0 ? t[0] + t[1] + t[2] === S : t[0] + t[1] + t[2] <= S));
    return res(v);
  },
});

const SIGMA_FORMS = [
  "$@$의 양의 약수의 총합을 구하고, 그 과정을 서술하시오.",
  "$@$의 양의 약수 가운데 홀수인 것의 총합을 구하고, 그 과정을 서술하시오.",
  "$@$의 양의 약수 가운데 짝수인 것의 총합을 구하고, 그 과정을 서술하시오.",
] as const;
const SIGMA_BRANCH = ["약수 전체", "홀수인 약수", "짝수인 약수"] as const;
/** p^from + … + p^e */
const powers = (p: number, from: number, e: number) => range(from, e).map((k) => p ** k);
const powSumT = (p: number, from: number, e: number) =>
  range(from, e)
    .map((k) => (k === 0 ? "1" : k === 1 ? `${p}` : `${p}^{${k}}`))
    .join("+");
/** 괄호들의 곱 `(1+2+2^{2})(1+3)`. 항이 하나인 괄호가 있으면 `2\times(1+3)\times 5`처럼 곱셈 기호로 잇는다. */
const bracketsT = (list: readonly (readonly [number, number, number])[]) => {
  const parts = list.map(([p, a, e]) => (a === e ? powSumT(p, a, e) : `(${powSumT(p, a, e)})`));
  return list.every(([, a, e]) => a < e) ? parts.join("") : parts.join("\\times ");
};

function makeSigma(form: number, N: number): HighCase {
  const f = factorize(N);
  const two = f[0][0] === 2 ? f[0][1] : 0;
  need(form === 0 || (two > 0 && f.length > 1), "짝수 · 홀수가 갈리지 않습니다.");
  // 괄호마다 [소수, 시작 지수, 끝 지수]
  const brackets: [number, number, number][] = f
    .filter(([p]) => form !== 1 || p !== 2)
    .map(([p, e]) => [p, form === 2 && p === 2 ? 1 : 0, e]);
  const sums = brackets.map(([p, a, e]) => powers(p, a, e).reduce((s, x) => s + x, 0));
  const v = sums.reduce((s, x) => s * x, 1);
  const brT = bracketsT(brackets);
  // 흔한 오류: 틀마다 실제로 잘못 고른 괄호
  const wrongBr: [number, number, number][] =
    form === 0
      ? f.map(([p, e]) => [p, 1, e])
      : form === 1
        ? f.map(([p, e]) => [p, 0, e])
        : f.map(([p, e]) => [p, 0, e]);
  const wrongSums = wrongBr.map(([p, a, e]) => powers(p, a, e).reduce((s, x) => s + x, 0));
  const wrongText =
    form === 0
      ? `괄호마다 $1$을 빠뜨려 $${bracketsT(wrongBr)}$로 놓고 괄호 안의 합을 ${wrongSums.map((x) => `$${x}$`).join(", ")}로 구했다.`
      : form === 1
        ? `$2$의 거듭제곱의 괄호를 빼지 않고 $${bracketsT(wrongBr)}$로 놓아 괄호 안의 합을 ${wrongSums.map((x) => `$${x}$`).join(", ")}로 구했다.`
        : `짝수인 약수에도 $2$의 괄호를 $1$부터 써서 $${bracketsT(wrongBr)}$로 놓아 괄호 안의 합을 ${wrongSums.map((x) => `$${x}$`).join(", ")}로 구했다.`;
  // 다른 방법의 첫 단계: 마지막 소수의 지수로 약수를 묶어 묶음마다 더한다.
  const [lp, la, le] = brackets[brackets.length - 1];
  const rest = sums.slice(0, -1).reduce((s, x) => s * x, 1);
  const groups = powers(lp, la, le).map((x) => rest * x);
  const target = ["양의 약수", "홀수인 약수", "짝수인 약수"][form];
  const head =
    form === 0
      ? `약수는 소인수마다 지수를 하나씩 골라 곱한 수이다.`
      : form === 1
        ? `홀수인 약수는 소인수 $2$를 갖지 않으므로, $2$를 뺀 소인수에서 지수를 하나씩 골라 곱한 수이다.`
        : `짝수인 약수는 $2$의 지수가 $1$ 이상이므로, $2$의 지수는 $1$부터 고르고 나머지 소인수는 $0$부터 골라 곱한 수이다.`;
  const sumsText = sums.map((x) => `$${x}$`).join(", ");
  // 직접 늘어놓는 풀이: 해당하는 약수를 모두 적어 더한다.
  const listed = divisorsOf(N).filter((x) => (form === 0 ? true : form === 1 ? x % 2 === 1 : x % 2 === 0));
  const wrongEnd = wrongSums.reduce((s, x) => s * x, 1);
  need(wrongEnd !== v && sums.reduce((s, x) => s + x, 0) !== v, "흔한 오류를 따라 풀어도 정답이 나옵니다.");
  return {
    branch: SIGMA_BRANCH[form],
    form,
    slots: [N],
    answer: `$${v}$`,
    steps: pairSteps(
      head,
      `괄호마다 한 항씩 골라 곱하는 방법이 ${target}를 하나씩 빠짐없이, 겹치지 않게 만들므로 ${target}의 총합은 그 곱과 같다.`,
      `따라서 ${target}의 총합은 $${v}$이다.`,
      rows(
        row(
          `$${N}=${powT(f)}$이므로 ${target}는 $${brT}$를 전개할 때 나오는 항이고, 곱하는 수는 차례로 ${sumsText}이다.`,
          `$${N}$을 바르게 소인수분해했으나 ${target}를 만드는 괄호를 잘못 세웠다.`,
          startOf(
            `$${N}=${powT(f)}$의 ${target}를 $${lp}$의 지수로 묶으면, 묶음마다의 합은 차례로 ${groups.map((x) => `$${x}$`).join(", ")}이다. 또는 ${target}를 ${listed.map((t) => `$${t}$`).join(", ")}로 빠짐없이 늘어놓았다.`,
            groups.join(","),
          ),
          [wrongText, wrongSums.join(",")],
          sums.join(","),
          wrongEnd,
        ),
        row(
          `전개한 항의 합은 곱하는 수의 곱이므로 $${sums.length > 1 ? prodT(sums) : `${v}`}$이다.`,
          `곱하는 수를 구했으나 곱하지 않고 더했다.`,
          [`묶음마다의 합을 모두 더하거나 늘어놓은 약수를 모두 더하면 $${v}$이다.`, v],
          [`곱하는 수끼리 더해 $${sumT(sums)}$로 구했다.`, sums.reduce((s, x) => s + x, 0)],
          v,
          sums.reduce((s, x) => s + x, 0),
        ),
      ),
    ),
  };
}

const divisorSum = spec({
  key: "sum-of-divisors-by-expansion",
  format: "서술형",
  difficulty: "응용",
  title: "약수의 총합(전개식의 항으로 보기)",
  ability: "understanding",
  plan: "소인수분해하여 약수를 괄호의 곱을 전개한 항으로 보고, 괄호 안의 합을 곱한다.",
  why: "괄호마다 한 항을 고르는 것이 곱의 법칙이고, 전개한 항이 약수와 하나씩 짝지어진다.",
  concepts: [2, 4],
  pre: [FACTORIZE, DIVISORS, AND_RULE],
  prompt: SIGMA_FORMS,
  args: [],
  more: {
    domain: "N은 24~600, 소인수 둘 또는 셋, 약수 8개 이상. 발문 틀 셋",
    when: "홀수 · 짝수를 묻는 틀은 N이 짝수이고 홀수인 소인수가 있다.",
    branch: "약수 전체 / 홀수인 약수 / 짝수인 약수",
    load: "총합 3000 이하",
    each: () => spread(grid([0, 1, 2], span(24, 600)), "sum-of-divisors-by-expansion"),
    test: (form, N) => {
      const f = factorize(N);
      return (
        (f.length < 2 && "소인수 하나") ||
        (tau(N) < 8 && "약수가 적음") ||
        (form > 0 && N % 2 !== 0 && "홀수") ||
        (form === 1 && factorize(oddPart(N)).length < 2 && f.every(([, e]) => e === 1) && "쉬움") ||
        (tryMake(() => makeSigma(form, N)) === null && "만들 수 없음") ||
        (Number(makeSigma(form, N).answer.replace(/\$/g, "")) > 3000 && "총합이 큼")
      );
    },
    twin: (form, N) => [`N:${N}`],
    same: (form, N) => [DIV(N)],
    audit: (form, N) => rubricFault(tryMake(() => makeSigma(form, N))),
    count: 5,
  },
  make: (form: number, N: number) => makeSigma(form, N),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N <= 1000, "수가 큽니다.");
    const ok = [() => true, (d: number) => d % 2 === 1, (d: number) => d % 2 === 0][form];
    const ds = divisorsOf(N).filter(ok);
    const v = ds.reduce((s, d) => s + d, 0);
    // 소인수의 거듭제곱(1 포함)인 약수의 합 = 괄호 안의 합
    const primes = divisorsOf(N).filter((d) => d > 1 && divisorsOf(d).length === 2);
    const sums = primes
      .filter((p) => form !== 1 || p !== 2)
      .map((p) =>
        divisorsOf(N)
          .filter((d) => (d === 1 && !(form === 2 && p === 2)) || (d > 1 && divisorsOf(d).filter((q) => q > 1 && divisorsOf(q).length === 2).every((q) => q === p)))
          .reduce((s, d) => s + d, 0),
      );
    return res(v, sums, [v]);
  },
});

/* ── 심화하 ─────────────────────────────────────────────────────────── */

/** 고를 수 있는 숫자 묶음(발문 틀마다 하나) */
const DIGIT_SETS = [
  [0, 1, 2, 3],
  [1, 3, 5, 7, 9],
  [0, 2, 4, 6, 8],
  [1, 2, 3, 4],
  [0, 1, 2, 3, 4, 5],
] as const;
const COUNT_WORD = ["", "", "", "", "네", "다섯", "여섯"];
const DIGIT_FORMS = DIGIT_SETS.map(
  (S) =>
    `${COUNT_WORD[S.length]} 개의 숫자 ${S.map((d) => `$${d}$`).join(", ")} 가운데에서 같은 숫자를 여러 번 써도 되도록 골라 만들 수 있는 자연수 가운데 $@$ 이하인 것의 개수는?`,
);

const digitsUpToBound = spec({
  key: "numbers-from-digits-up-to-bound",
  format: "객관식",
  difficulty: "심화하",
  title: "주어진 숫자로 만든 자연수 가운데 어떤 수 이하인 것",
  ability: "reasoning",
  plan: "자릿수로 경우를 나누어 자릿수가 작은 수는 모두 세고, 자릿수가 같은 수는 맨 앞자리로 나누어 센다.",
  why: "자릿수 · 맨 앞자리의 두 번의 경우 나누기와 0이 맨 앞에 올 수 없다는 조건을 함께 따져야 한다.",
  concepts: [1, 2],
  pre: [OR_RULE, AND_RULE],
  prompt: DIGIT_FORMS,
  args: [],
  more: {
    domain: "숫자 묶음 다섯, 상한 a×10^(L-1)(a는 2~9, L은 3 또는 4)",
    when: "상한의 맨 앞 숫자보다 작은 숫자가 묶음에 있다. 상한 자신을 셀 수 있는지가 갈린다.",
    branch: "0이 있고 상한 자신을 셈 / 0이 있고 상한 자신은 셀 수 없음 / 0이 없음",
    load: "답 600 이하",
    each: () =>
      withAt(spread(grid(span(0, 4), span(2, 9), [3, 4]), "numbers-from-digits-up-to-bound")),
    test: (form, a, L) => {
      const S: readonly number[] = DIGIT_SETS[form];
      const k = S.length;
      const firstLess = S.filter((d) => d > 0 && d < a).length;
      return (
        (firstLess === 0 && "앞자리가 작은 숫자 없음") ||
        (k ** L > 2000 && "수가 많음") ||
        (!S.includes(0) && !S.includes(a) && a > Math.max(...S) && "상한이 모든 수보다 큼")
      );
    },
    twin: (form, a, L) => [`${form},${a},${L}`],
    count: 5,
  },
  make(form: number, a: number, L: number, at: At) {
    const S: readonly number[] = DIGIT_SETS[form];
    const k = S.length;
    const z = S.includes(0) ? 1 : 0;
    const nz = k - z;
    const X = a * 10 ** (L - 1);
    const byLen = range(1, L - 1).map((len) => nz * k ** (len - 1));
    const below = byLen.reduce((s, x) => s + x, 0);
    const lessDigits = S.filter((d) => d > 0 && d < a);
    const firstLess = lessDigits.length;
    const top = firstLess * k ** (L - 1);
    const self = S.includes(a) && z ? 1 : 0;
    const v = below + top + self;
    need(v <= 600, "답이 큽니다.");
    const lenText = range(1, L - 1)
      .map((len) =>
        len === 1
          ? `한 자리 수는 $${nz}$개`
          : z
            ? `${["", "", "두", "세"][len]} 자리 수는 맨 앞자리에 $0$이 아닌 숫자 $${nz}$가지, 나머지 자리에 $${k}$가지씩이므로 $${prodT([nz, ...Array(len - 1).fill(k)])}$개`
            : `${["", "", "두", "세"][len]} 자리 수는 자리마다 $${k}$가지씩이므로 $${prodT(Array(len).fill(k))}$개`,
      )
      .join(", ");
    const selfText = S.includes(a)
      ? z
        ? ` 맨 앞자리가 $${a}$인 수 가운데 $${X}$ 이하인 것은 $${X}$ 하나뿐이고, $${X}$은 쓸 수 있는 숫자로 이루어져 있으므로 $1$개를 더한다.`
        : ` 맨 앞자리가 $${a}$인 수는 $${X}$보다 크거나, $${X}$처럼 $0$을 써야 하므로 세지 않는다.`
      : ` 숫자 $${a}$는 쓸 수 없으므로 맨 앞자리가 $${a}$인 수는 없다.`;
    const slips: [number, string][] = [
      [top + self, `${["", "", "두", "세", "네"][L]} 자리보다 자릿수가 적은 수를 빠뜨려 $${L}$자리 수만 세어 $${top + self}$로 구했다.`],
      [below, `$${L}$자리 수를 빠뜨려 $${sumT(byLen)}$로 구했다.`],
      [v - nz, `한 자리 수를 빠뜨려 $${v}-${nz}=${v - nz}$로 구했다.`],
      [v - byLen[1], `두 자리 수를 빠뜨려 $${v}-${byLen[1]}=${v - byLen[1]}$로 구했다.`],
      [below + nz * k ** (L - 1), `$${X}$ 이하라는 조건을 빠뜨리고 $${L}$자리 수를 모두 세어 $${below}+${nz * k ** (L - 1)}=${below + nz * k ** (L - 1)}$로 구했다.`],
    ];
    if (z) {
      const lead = range(1, L - 1).reduce((s, len) => s + k ** len, 0) + (firstLess + 1) * k ** (L - 1) + self;
      slips.push([
        lead,
        `맨 앞자리에도 $0$을 쓸 수 있다고 보아 자릿수마다 $${k}$가지씩 곱해 $${sumT([...range(1, L - 1).map((len) => k ** len), (firstLess + 1) * k ** (L - 1), self])}$로 구했다.`,
      ]);
    }
    if (S.includes(a))
      slips.push([below + (firstLess + 1) * k ** (L - 1), `맨 앞자리가 $${a}$인 $${L}$자리 수를 모두 세어 $${below}+${(firstLess + 1) * k ** (L - 1)}=${below + (firstLess + 1) * k ** (L - 1)}$로 구했다.`]);
    if (self) slips.push([v - 1, `$${X}$ 자신을 빠뜨려 $${v}-1=${v - 1}$로 구했다.`]);
    else if (S.includes(a)) slips.push([v + 1, `$0$을 쓸 수 없는데도 $${X}$ 자신을 세어 $${v}+1=${v + 1}$로 구했다.`]);
    if (z) slips.push([v + 1, `한 자리 수에 자연수가 아닌 $0$까지 세어 $${v}+1=${v + 1}$로 구했다.`]);
    return {
      branch: z ? (self ? "0이 있고 상한 자신을 셈" : "0이 있고 상한 자신은 셀 수 없음") : "0이 없음",
      form,
      slots: [X],
      answer: `$${v}$`,
      steps: [
        z
          ? `$${X}$은 $${L}$자리 수이므로 자릿수로 경우를 나눈다. 맨 앞자리에는 $0$을 쓸 수 없다.`
          : `$${X}$은 $${L}$자리 수이므로 자릿수로 경우를 나눈다.`,
        `${lenText}이다.`,
        `$${L}$자리 수 가운데 맨 앞자리가 ${lessDigits.map((d) => `$${d}$`).join(", ")}인 것은 모두 $${X}$보다 작으므로 $${prodT([firstLess, ...Array(L - 1).fill(k)])}$개이다.${selfText}`,
        `따라서 구하는 개수는 $${sumT([...byLen, top, self])}$이다.`,
      ],
      wrong: placed(v, slips, at),
    };
  },
  check([x], form) {
    fresh();
    const X = int(x);
    need(X <= 10000, "수가 큽니다.");
    const S = new Set(String(DIGIT_SETS[form].join("")));
    return res(count(range(1, X), (t) => [...String(t)].every((c) => S.has(c))));
  },
});

const CARD_PROMPT =
  "$1$부터 $@$까지의 자연수가 하나씩 적힌 카드 $@$장이 들어 있는 상자에서 카드 한 장을 꺼내 수를 확인하고 다시 넣은 뒤, 다시 카드 한 장을 꺼낸다. 처음에 꺼낸 카드의 수를 $a$, 나중에 꺼낸 카드의 수를 $b$라 할 때, $a+b$가 $@$의 배수인 경우의 수를 구하시오.";

const cardPairSum = spec({
  key: "two-draws-sum-multiple-by-remainder",
  format: "단답형",
  difficulty: "심화하",
  title: "다시 넣고 두 번 꺼낸 카드의 합이 배수인 경우",
  ability: "reasoning",
  plan: "수를 나머지로 나누어 묶고, 두 나머지의 합이 배수가 되는 짝마다 곱의 법칙으로 센 뒤 더한다.",
  why: "나머지의 짝을 빠짐없이 찾고(자기 자신과 짝이 되는 나머지 포함), 짝마다 순서를 따져야 한다.",
  concepts: [1, 2],
  pre: [OR_RULE, AND_RULE, MULTIPLE],
  prompt: CARD_PROMPT,
  args: [],
  more: {
    domain: "n은 10~30, m은 3~6",
    when: "n이 m의 배수인지, m이 짝수인지로 나머지의 개수와 짝이 갈린다.",
    branch: "나머지마다 개수가 같음 / 개수가 다르고 m이 홀수 / 개수가 다르고 m이 짝수",
    load: "답 300 이하",
    each: () => spread(grid(span(10, 30), span(3, 6)), "two-draws-sum-multiple-by-remainder"),
    test: (n, m) => n < 2 * m && "카드가 적음",
    twin: (n, m) => [`${n},${m}`],
    count: 5,
  },
  make(n: number, m: number) {
    const c = range(0, m - 1).map((r) => count(range(1, n), (t) => t % m === r));
    const terms: [string, number][] = range(0, Math.floor(m / 2)).map((r): [string, number] => {
      const s = (m - r) % m;
      return r === s
        ? [`두 나머지가 모두 $${r}$인 경우 $${c[r]}\\times ${c[r]}=${c[r] * c[r]}$`, c[r] * c[r]]
        : [
            `나머지가 차례로 $${r}$, $${s}$인 경우와 $${s}$, $${r}$인 경우 $${c[r]}\\times ${c[s]}\\times 2=${2 * c[r] * c[s]}$`,
            2 * c[r] * c[s],
          ];
    });
    const v = terms.reduce((t, [, x]) => t + x, 0);
    return {
      branch: n % m === 0 ? "나머지마다 개수가 같음" : m % 2 ? "개수가 다르고 m이 홀수" : "개수가 다르고 m이 짝수",
      slots: [n, n, m],
      answer: `$${v}$`,
      steps: [
        `$1$부터 $${n}$까지의 수를 $${m}$으로 나눈 나머지로 묶으면 ${c.map((x, r) => `나머지가 $${r}$인 수 $${x}$개`).join(", ")}이다.`,
        `$a+b$가 $${m}$의 배수가 되려면 $a$, $b$를 $${m}$으로 나눈 나머지의 합이 $0$ 또는 $${m}$이어야 한다.`,
        `${terms.map(([t]) => t).join(", ")}이다.`,
        `따라서 구하는 경우의 수는 $${sumT(terms.map(([, x]) => x))}$이다.`,
      ],
    };
  },
  check([n1, n2, m]) {
    fresh();
    const [N, N2, M] = [int(n1), int(n2), int(m)];
    need(N === N2 && N <= 100 && M >= 2, "카드의 수가 맞지 않습니다.");
    const cards = range(1, N);
    return res(count(tuples([cards, cards]), ([a, b]) => (a + b) % M === 0));
  },
});

const CONTAIN_PROMPT =
  "$0$부터 $@$까지의 숫자를 써서 만든 $@$자리 자연수 가운데 숫자 $@$를 적어도 하나 포함하는 것의 개수를 구하고, 그 과정을 서술하시오. (단, 같은 숫자를 여러 번 써도 된다.)";

function makeContain(m: number, L: number, k: number): HighCase {
  const T = m * (m + 1) ** (L - 1);
  const none = k === 0 ? m ** L : (m - 1) * m ** (L - 1);
  const v = T - none;
  const digits = range(0, m);
  const all = tuples(Array(L).fill(digits) as number[][]).filter((t) => t[0] !== 0);
  const once = count(all, (t) => t.filter((d) => d === k).length === 1);
  const noneWrong = k === 0 ? (m - 1) * m ** (L - 1) : m ** L;
  const rest = L - 1;
  // 다른 풀이: 숫자 k가 처음 나오는 자리 j로 나누어 바로 센다. 앞자리는 k를 쓰지 않고 뒤 자리는 아무 숫자나 쓴다.
  const ORD = ["첫째", "둘째", "셋째", "넷째"];
  const firstAt = range(k === 0 ? 2 : 1, L).map((j) => {
    const before = j === 1 ? [] : [k === 0 ? m : m - 1, ...Array(j - 2).fill(m)];
    const factors = [...before, ...Array(L - j).fill(m + 1)];
    return { j, factors, value: factors.reduce((s, x) => s * x, 1) };
  });
  need(firstAt.reduce((s, t) => s + t.value, 0) === v, "처음 나오는 자리로 나눈 합이 맞지 않습니다.");
  const firstText = firstAt
    .map(({ j, factors, value }) =>
      j === 1
        ? `맨 앞자리가 $${k}$이면 $${factors.length ? prodT(factors) : "1"}$개`
        : `${ORD[j - 1]} 자리에 처음 나오면 $${factors.length > 1 ? prodT(factors) : value}$개`,
    )
    .join(", ");
  return {
    branch: k === 0 ? "숫자 0을 포함" : L === 3 ? "0이 아닌 숫자, 세 자리" : "0이 아닌 숫자, 네 자리",
    slots: [m, L, k],
    answer: `$${v}$`,
    steps: [
      `숫자 $${k}$를 적어도 하나 포함하는 수는 전체에서 $${k}$를 하나도 포함하지 않는 수를 뺀 것이다. 맨 앞자리에는 $0$을 쓸 수 없다.`,
      ...rows(
        row(
          `맨 앞자리에는 $1$부터 $${m}$까지의 $${m}$가지, 나머지 $${rest}$자리에는 $0$부터 $${m}$까지의 $${m + 1}$가지씩 쓸 수 있으므로 $${L}$자리 자연수는 $${prodT([m, ...Array(rest).fill(m + 1)])}$개이다.`,
          `맨 앞자리에 $0$을 쓸 수 없음은 밝혔으나 전체의 개수를 잘못 셌다.`,
          startOf(
            `$0$부터 $${m}$까지의 숫자를 $${L}$자리에 늘어놓는 $${(m + 1) ** L}$가지에서 맨 앞자리가 $0$인 $${(m + 1) ** rest}$가지를 빼면 $${(m + 1) ** L}-${(m + 1) ** rest}=${T}$개이다. 또는 숫자 $${k}$가 처음 나오는 자리로 경우를 나누었다.`,
            T,
          ),
          [`맨 앞자리에도 $0$을 쓸 수 있다고 보아 $${(m + 1) ** L}$개로 셌다.`, (m + 1) ** L],
          T,
          (m + 1) ** L - none,
        ),
        row(
          k === 0
            ? `$0$을 하나도 쓰지 않으면 모든 자리에 $1$부터 $${m}$까지의 $${m}$가지씩 쓸 수 있으므로 $${prodT(Array(L).fill(m))}$개이다.`
            : `$${k}$를 하나도 쓰지 않으면 맨 앞자리에는 $0$과 $${k}$를 뺀 $${m - 1}$가지, 나머지 자리에는 $${k}$를 뺀 $${m}$가지씩 쓸 수 있으므로 $${prodT([m - 1, ...Array(rest).fill(m)])}$개이다.`,
          k === 0
            ? `$0$을 쓰지 않는 수를 세려 했으나 자리마다의 가짓수를 잘못 셌다.`
            : `$${k}$를 쓰지 않는 수를 세려 했으나 맨 앞자리의 가짓수를 잘못 셌다.`,
          startOf(
            k === 0
              ? `$0$을 쓰지 않는 수는 맨 앞자리를 정하는 $${m}$가지 각각에 다음 자리가 $${m}$가지씩 이어지는 수형도로 세어 $${m ** L}$개이다. 또는 처음 나오는 자리마다 그 앞자리에는 $0$을 쓰지 않고 뒤 자리에는 아무 숫자나 써서 ${firstText}로 세었다.`
              : `$${k}$를 뺀 $${m}$개의 숫자를 $${L}$자리에 늘어놓는 $${m ** L}$가지에서 맨 앞자리가 $0$인 $${m ** rest}$가지를 빼면 $${m ** L}-${m ** rest}=${none}$개이다. 또는 처음 나오는 자리마다 그 앞자리에는 $${k}$를 쓰지 않고 뒤 자리에는 아무 숫자나 써서 ${firstText}로 세었다.`,
            none,
          ),
          k === 0
            ? [`맨 앞자리에서 $0$을 한 번 더 빼어 $${prodT([m - 1, ...Array(rest).fill(m)])}$개로 셌다.`, noneWrong]
            : [`맨 앞자리도 $${k}$만 빼어 $${m}$가지로 보아 $${prodT(Array(L).fill(m))}$개로 셌다.`, noneWrong],
          none,
          T - noneWrong,
        ),
        row(
          `따라서 숫자 $${k}$를 적어도 하나 포함하는 수는 $${T}-${none}=${v}$개이다.`,
          `$${k}$를 포함하지 않는 수의 개수는 구했으나 전체에서 빼지 않았다.`,
          [`전체에서 빼거나, 처음 나오는 자리마다의 수를 더해 $${sumT(firstAt.map((t) => t.value))}$개이다.`, v],
          [`«적어도 하나»를 «하나만»으로 읽어 $${k}$가 꼭 한 번 나오는 수만 세어 $${once}$개로 구했다.`, once],
          v,
          once,
        ),
      ),
      `$${k}$를 포함하는 수와 포함하지 않는 수는 겹치지 않고, 둘을 합하면 $${L}$자리 자연수 전체이다.`,
    ],
  };
}

const digitContains = spec({
  key: "numbers-containing-a-digit",
  format: "서술형",
  difficulty: "심화하",
  title: "어떤 숫자를 적어도 하나 포함하는 자연수의 개수",
  ability: "reasoning",
  plan: "전체의 개수와 그 숫자를 포함하지 않는 수의 개수를 맨 앞자리의 조건에 맞게 각각 세어 뺀다.",
  why: "«적어도 하나»를 여집합으로 바꾸고, 맨 앞자리에 0을 쓸 수 없는 조건을 두 번 따져야 한다.",
  concepts: [2],
  pre: [AND_RULE, CASE],
  prompt: CONTAIN_PROMPT,
  args: [],
  more: {
    domain: "m은 3~9, L은 3 또는 4, 숫자 k는 0~m",
    when: "0이 아닌 k는 어느 것이나 같은 수를 낸다(이름만 바꾼 것) — k가 0인지만 갈린다.",
    branch: "숫자 0을 포함 / 0이 아닌 숫자, 세 자리 / 0이 아닌 숫자, 네 자리",
    load: "전체 3000개 이하",
    each: () => spread(grid(span(3, 9), [3, 4], span(0, 9)), "numbers-containing-a-digit"),
    test: (m, L, k) => (k > m && "쓸 수 없는 숫자") || (m * (m + 1) ** (L - 1) > 3000 && "수가 많음"),
    twin: (m, L, k) => [`${m},${L},${k === 0}`],
    audit: (m, L, k) => rubricFault(tryMake(() => makeContain(m, L, k))),
    count: 5,
  },
  make: (m: number, L: number, k: number) => makeContain(m, L, k),
  check([m, l, k]) {
    fresh();
    const [M, L, K] = [int(m), int(l), int(k)];
    need(M <= 9 && L <= 4 && K <= M, "조건이 알맞지 않습니다.");
    const all = tuples(Array(L).fill(range(0, M)) as number[][]).filter((t) => t[0] !== 0);
    const none = count(all, (t) => !t.includes(K));
    return res(all.length - none, [all.length], [none], [all.length - none]);
  },
});

/* ── 심화중 ─────────────────────────────────────────────────────────── */

/** 약수의 개수가 k인 수의 꼴: 꼴의 이름과 X 이하의 수 */
function shapes(k: number, X: number): { name: string; list: number[] }[] {
  const upto = (f: (v: number) => boolean) => range(2, X).filter(f);
  const fz = (v: number) => factorize(v).map(([, e]) => e).sort((a, b) => b - a).join(",");
  const of = (pat: string) => upto((v) => fz(v) === pat);
  if (k === 4) return [{ name: "p^{3}", list: of("3") }, { name: "pq", list: of("1,1") }];
  if (k === 6) return [{ name: "p^{5}", list: of("5") }, { name: "p^{2}q", list: of("2,1") }];
  return [{ name: "p^{7}", list: of("7") }, { name: "p^{3}q", list: of("3,1") }, { name: "pqr", list: of("1,1,1") }];
}

const kDivisorNumbers = spec({
  key: "numbers-with-k-divisors-up-to-x",
  format: "객관식",
  difficulty: "심화중",
  title: "약수의 개수가 정해진 자연수의 개수",
  ability: "reasoning",
  plan: "약수의 개수를 지수에 1을 더한 수의 곱으로 나타내는 방법으로 수의 꼴을 모두 찾고, 꼴마다 상한 이하인 수를 센다.",
  why: "약수의 개수 k를 곱으로 나누는 방법마다 수의 꼴이 하나씩이어서, 꼴을 빠뜨리지 않고 찾는 경우 나누기가 필요하다.",
  concepts: [1, 4],
  pre: [FACTORIZE, DIVISORS, OR_RULE],
  prompt: "$@$ 이하의 자연수 가운데 양의 약수의 개수가 $@$인 수의 개수는?",
  args: [],
  more: {
    domain: "약수의 개수 k는 4, 6, 8, 상한 X는 k=4이면 30~80, k=6이면 50~150, k=8이면 100~200(10의 배수)",
    when: "꼴마다 상한 이하인 수가 있다(k=8의 p⁷은 없을 수 있다).",
    branch: "약수 4개 / 약수 6개 / 약수 8개",
    load: "꼴마다 수 20개 이하",
    each: () =>
      withAt(
        spread(
          [
            ...span(3, 8).map((t) => [4, t * 10] as [number, number]),
            ...span(5, 15).map((t) => [6, t * 10] as [number, number]),
            ...span(10, 20).map((t) => [8, t * 10] as [number, number]),
          ],
          "numbers-with-k-divisors-up-to-x",
        ),
      ),
    test: (k, X) => {
      const sh = shapes(k, X);
      return (
        (sh.filter((s) => s.list.length).length < 2 && "꼴이 하나뿐") ||
        (sh.some((s) => s.list.length > 20) && "수가 많음")
      );
    },
    twin: (k, X) => [`${k},${X}`],
    count: 5,
  },
  make(k: number, X: number, at: At) {
    const sh = shapes(k, X);
    const counts = sh.map((s) => s.list.length);
    const v = counts.reduce((s, x) => s + x, 0);
    const head =
      k === 4
        ? `$4$를 $1$보다 큰 자연수의 곱으로 나타내면 $4$, $2\\times 2$이므로 서로 다른 소수 $p$, $q$에 대하여 수는 $p^{3}$ 또는 $pq$의 꼴이다.`
        : k === 6
          ? `$6$을 $1$보다 큰 자연수의 곱으로 나타내면 $6$, $3\\times 2$이므로 서로 다른 소수 $p$, $q$에 대하여 수는 $p^{5}$ 또는 $p^{2}q$의 꼴이다.`
          : `$8$을 $1$보다 큰 자연수의 곱으로 나타내면 $8$, $4\\times 2$, $2\\times 2\\times 2$이므로 서로 다른 소수 $p$, $q$, $r$에 대하여 수는 $p^{7}$, $p^{3}q$, $pqr$의 꼴이다.`;
    const lines = sh.map((s) =>
      s.list.length
        ? `$${s.name}$의 꼴은 ${s.list.map((t) => `$${t}$`).join(", ")}의 $${s.list.length}$개`
        : `$${s.name}$의 꼴은 $${X}$ 이하에 없다`,
    );
    const [pow, ...others] = counts;
    const slips: [number, string][] = [
      [v - pow, `한 소수의 거듭제곱인 $${sh[0].name}$의 꼴을 빠뜨려 $${v}-${pow}=${v - pow}$로 구했다.`],
      [pow + others[others.length - 1], `$${sh[0].name}$의 꼴과 $${sh[sh.length - 1].name}$의 꼴만 세어 $${pow}+${others[others.length - 1]}=${pow + others[others.length - 1]}$로 구했다.`],
    ];
    if (pow > 0)
      slips.push([pow, `한 소수의 거듭제곱인 $${sh[0].name}$의 꼴만 세어 $${pow}$로 구했다.`]);
    const proper = count(range(1, X), (t) => tau(t) === k + 2);
    slips.push([proper, `$1$과 자기 자신을 약수에서 빼고 세어, 약수가 $${k + 2}$개인 수의 개수 $${proper}$를 구했다.`]);
    const noOne = count(range(1, X), (t) => tau(t) === k + 1);
    slips.push([noOne, `$1$을 약수에서 빼고 세어, 약수가 $${k + 1}$개인 수의 개수 $${noOne}$를 구했다.`]);
    const pw = (e: number) => count(range(2, X), (t) => factorize(t).length === 1 && factorize(t)[0][1] === e);
    // 1을 소수로 잘못 보면 마지막 꼴의 한 소수 자리에 1이 들어간 수(그 꼴에서 소수 하나를 뺀 꼴)까지 센다.
    const oneAsPrime = [pw(1), pw(2), count(range(2, X), (t) => factorize(t).length === 2 && factorize(t).every(([, e]) => e === 1))][[4, 6, 8].indexOf(k)];
    const lastName = sh[sh.length - 1].name;
    slips.push([
      v + oneAsPrime,
      k === 6
        ? `$1$을 소수로 보아 $${lastName}$의 꼴에서 $q$를 $1$로 둔 $p^{2}$의 꼴인 수 $${oneAsPrime}$개까지 더해 $${v}+${oneAsPrime}=${v + oneAsPrime}$로 구했다.`
        : `$1$을 소수로 보아 $${lastName}$의 꼴에서 한 소수가 $1$인 수 $${oneAsPrime}$개까지 더해 $${v}+${oneAsPrime}=${v + oneAsPrime}$로 구했다.`,
    ]);
    if (k === 4) {
      const sq = pw(2);
      const two = count(range(2, X), (t) => factorize(t).length === 2);
      slips.push(
        [pow + 2 * others[0], `$pq$의 꼴에서 $p$, $q$를 바꾼 것을 다른 수로 세어 $${pow}+${2 * others[0]}=${pow + 2 * others[0]}$로 구했다.`],
        [v + sq, `$pq$의 꼴에서 $p=q$인 $p^{2}$의 꼴까지 세어 $${v}+${sq}=${v + sq}$로 구했다.`],
        [pow + two, `$pq$의 꼴 대신 서로 다른 소인수가 두 개인 수를 모두 세어 $${pow}+${two}=${pow + two}$로 구했다.`],
      );
    }
    if (k === 6) {
      const lt = count(sh[1].list, (t) => factorize(t)[0][1] === 2);
      slips.push(
        [pow + lt, `$p^{2}q$의 꼴에서 $p<q$인 것만 세어 $${pow}+${lt}=${pow + lt}$로 구했다.`],
        [v + pw(3), `$p^{2}q$의 꼴에서 $p=q$인 $p^{3}$의 꼴까지 세어 $${v}+${pw(3)}=${v + pw(3)}$로 구했다.`],
        [pow + 2 * others[0], `$p^{2}q$와 $pq^{2}$을 다른 꼴로 보아 같은 수를 두 번 세어 $${pow}+${2 * others[0]}=${pow + 2 * others[0]}$로 구했다.`],
        [pow + others[0] - lt, `$p^{2}q$의 꼴에서 $p>q$인 것만 세어 $${pow}+${others[0] - lt}=${pow + others[0] - lt}$로 구했다.`],
      );
    }
    if (k === 8) {
      const [p3q, pqr] = others;
      slips.push(
        [pow + pqr, `$p^{3}q$의 꼴을 빠뜨려 $${pow}+${pqr}=${pow + pqr}$로 구했다.`],
        [pow + p3q, `$pqr$의 꼴을 빠뜨려 $${pow}+${p3q}=${pow + p3q}$로 구했다.`],
        [pow + 2 * p3q + pqr, `$p^{3}q$와 $pq^{3}$을 다른 꼴로 보아 같은 수를 두 번 세어 $${pow}+${2 * p3q}+${pqr}=${pow + 2 * p3q + pqr}$로 구했다.`],
        [v + pw(4), `$p^{3}q$의 꼴에서 $p=q$인 $p^{4}$의 꼴까지 세어 $${v}+${pw(4)}=${v + pw(4)}$로 구했다.`],
        [pow + p3q + 6 * pqr, `$pqr$의 꼴에서 $p$, $q$, $r$의 차례를 바꾼 것을 다른 수로 세어 $${pow}+${p3q}+${6 * pqr}=${pow + p3q + 6 * pqr}$로 구했다.`],
      );
    }
    return {
      branch: `약수 ${k}개`,
      slots: [X, k],
      answer: `$${v}$`,
      steps: [
        `약수의 개수는 소인수분해했을 때 지수에 $1$을 더한 수의 곱이다.`,
        head,
        `${lines.join(", ")}이다.`,
        `따라서 구하는 개수는 $${sumT(counts)}$이다.`,
      ],
      wrong: placed(v, slips, at),
    };
  },
  check([x, k]) {
    fresh();
    const [X, K] = [int(x), int(k)];
    need(X <= 1000, "수가 큽니다.");
    return res(count(range(1, X), (t) => divisorsOf(t).length === K));
  },
});

const PASS_FORMS = [
  "$@$명이 공을 주고받는다. 처음에는 그 가운데 한 사람 A가 공을 가지고 있고, 공을 가진 사람은 자기를 뺀 나머지 사람 가운데 한 명에게 공을 던진다. 공을 $@$번 던진 뒤 공이 다시 A에게 있는 경우의 수를 구하시오.",
  "$@$명이 공을 주고받는다. 처음에는 그 가운데 한 사람 A가 공을 가지고 있고, 공을 가진 사람은 자기를 뺀 나머지 사람 가운데 한 명에게 공을 던진다. 공을 $@$번 던진 뒤 공이 A가 아닌 정해진 한 사람 B에게 있는 경우의 수를 구하시오.",
  "$@$명이 공을 주고받는다. 처음에는 그 가운데 한 사람 A가 공을 가지고 있고, 공을 가진 사람은 자기를 뺀 나머지 사람 가운데 한 명에게 공을 던진다. 공을 $@$번 던지는 동안 공이 A에게 꼭 두 번 오고, 그 두 번째가 마지막 던지기인 경우의 수를 구하시오.",
] as const;
const PASS_BRANCH = ["다시 A에게", "정해진 다른 사람에게", "A에게 두 번 옴"] as const;
/** A에게서 출발해 j번 던져 처음으로 A에게 돌아오는 경우의 수 */
const firstBack = (k: number, j: number) => (k - 1) * (k - 2) ** (j - 2);

const ballPassing = spec({
  key: "ball-passing-back-to-start",
  format: "단답형",
  difficulty: "심화중",
  title: "공을 주고받아 정해진 사람에게 오는 경우",
  ability: "reasoning",
  plan: "던질 때마다 공이 A에게 있는 경우와 A가 아닌 사람에게 있는 경우의 수를 표로 이어 세고 마지막 차례에서 묻는 사람의 경우를 고르거나, 처음 A에게 돌아오는 때로 나누어 센다.",
  why: "한 번 던질 때마다 앞 단계의 두 경우가 어떻게 이어지는지(곱의 법칙과 합의 법칙)를 차례로 따져야 한다.",
  concepts: [1, 2, 3],
  pre: [OR_RULE, AND_RULE],
  prompt: PASS_FORMS,
  args: [],
  more: {
    domain: "사람 수 k는 3~5, 던지는 횟수 n은 4~7",
    // 검토(HC10301 115 · 116 · 118): 세 번 던지거나 «처음으로 돌아옴»은 곱 한 줄로 끝나 심화중이 아니었다.
    // 그래서 네 번 이상 던지고, 셋째 틀은 «꼭 두 번 옴»(처음 돌아오는 때로 나눔 — 나눌 때가 둘 이상이게 다섯 번 이상)으로 바꾸었다.
    when: "표로 이어 세거나 경우를 둘 이상으로 나누어야 한다.",
    branch: "다시 A에게 / 정해진 다른 사람에게 / A에게 두 번 옴",
    load: "답 400 이하",
    each: () => spread(grid([0, 1, 2], span(3, 5), span(4, 7)), "ball-passing-back-to-start"),
    test: (form, k, n) => (form === 2 && n < 5 && "나눌 때가 하나뿐") || (passCount(form, k, n).v > 400 && "답이 큼"),
    twin: (form, k, n) => [`${k},${n}`],
    count: 5,
  },
  make(form: number, k: number, n: number) {
    const { a, o, v } = passCount(form, k, n);
    const table = range(1, n)
      .map((t) => `$${t}$번 던진 뒤 A에게 있는 경우 $${a[t]}$, 다른 사람에게 있는 경우 $${o[t]}$`)
      .join(", ");
    const js = range(2, n - 2);
    const steps =
      form === 2
        ? [
            `A에게서 출발해 $j$번 던졌을 때 처음으로 다시 A에게 오려면 첫째 던지기는 A가 아닌 사람에게, 마지막 던지기는 A에게 가고, 그 사이의 던지기는 A도 공을 가진 사람 자신도 아닌 사람에게 가야 하므로 $${k - 1}\\times ${k - 2}^{j-2}$가지이다.`,
            `A에게 처음 다시 오는 때를 $j$번째라 하면, 거기서 남은 $${n}-j$번을 던져 처음으로 다시 A에게 와야 한다. A에게 돌아오려면 두 번 이상 던져야 하므로 $j$는 ${js.map((j) => `$${j}$`).join(", ")} 가운데 하나이다.`,
            `${js.map((j) => `$j=${j}$이면 $${firstBack(k, j)}\\times ${firstBack(k, n - j)}=${firstBack(k, j) * firstBack(k, n - j)}$가지`).join(", ")}이다.`,
            `따라서 합의 법칙에 의하여 $${sumT(js.map((j) => firstBack(k, j) * firstBack(k, n - j)))}$이다.`,
          ]
        : [
            `공이 A에게 있으면 다음에 A가 아닌 사람 $${k - 1}$명 가운데 한 명에게 가고, A가 아닌 사람에게 있으면 다음에 A에게 가는 $1$가지와 A도 자기도 아닌 사람에게 가는 $${k - 2}$가지가 있다.`,
            `그러므로 한 번 더 던진 뒤 A에게 있는 경우의 수는 앞에서 다른 사람에게 있던 경우의 수와 같고, 다른 사람에게 있는 경우의 수는 앞에서 A에게 있던 경우의 수의 $${k - 1}$배와 다른 사람에게 있던 경우의 수의 $${k - 2}$배의 합이다.`,
            `차례로 세면 ${table}이다.`,
            form === 0
              ? `따라서 공이 다시 A에게 있는 경우의 수는 $${v}$이다.`
              : `A가 아닌 $${k - 1}$명은 처지가 같으므로 B에게 있는 경우의 수는 $${o[n]}\\div ${k - 1}=${v}$이다.`,
          ];
    return {
      branch: PASS_BRANCH[form],
      form,
      slots: [k, n],
      answer: `$${v}$`,
      steps,
    };
  },
  check([k, n], form) {
    fresh();
    const [K, N] = [int(k), int(n)];
    need(K >= 3 && K <= 6 && N <= 8, "조건이 알맞지 않습니다.");
    // 던지는 차례를 모두 늘어놓는다(사람 0이 A, 1이 B).
    let paths: number[][] = [[0]];
    for (let t = 0; t < N; t++)
      paths = paths.flatMap((p) => range(0, K - 1).filter((q) => q !== p[p.length - 1]).map((q) => [...p, q]));
    const ok = [
      (p: number[]) => p[N] === 0,
      (p: number[]) => p[N] === 1,
      (p: number[]) => p[N] === 0 && p.slice(1, N).filter((q) => q === 0).length === 1,
    ][form];
    return res(count(paths, ok));
  },
});
function passCount(form: number, k: number, n: number) {
  const a = [1];
  const o = [0];
  for (let t = 1; t <= n; t++) {
    a.push(o[t - 1]);
    o.push(a[t - 1] * (k - 1) + o[t - 1] * (k - 2));
  }
  const v =
    form === 0
      ? a[n]
      : form === 1
        ? o[n] / (k - 1)
        : range(2, n - 2).reduce((s, j) => s + firstBack(k, j) * firstBack(k, n - j), 0);
  return { a, o, v };
}

/** k를 1보다 큰 자연수의 곱으로 나타내는 방법(큰 인수부터) */
function splitsOf(k: number, most = k): number[][] {
  if (k === 1) return [[]];
  return range(2, Math.min(k, most))
    .filter((d) => k % d === 0)
    .reverse()
    .flatMap((d) => splitsOf(k / d, d).map((rest) => [d, ...rest]));
}
const SMALL_PRIMES = [2, 3, 5, 7, 11];
const fromShape = (shape: readonly number[], primes = SMALL_PRIMES) =>
  shape.reduce((s, f, i) => s * primes[i] ** (f - 1), 1);
const shapeT = (shape: readonly number[]) =>
  shape
    .map((f, i) => (f - 1 === 1 ? "pqrs"[i] : `${"pqrs"[i]}^{${f - 1}}`))
    .join("");

const ODD_PRIMES = [3, 5, 7, 11, 13];
const SMALLEST_FORMS = [
  "양의 약수의 개수가 $@$인 자연수 가운데 가장 작은 수를 구하고, 그 과정을 서술하시오.",
  "양의 약수의 개수가 $@$인 홀수 가운데 가장 작은 수를 구하고, 그 과정을 서술하시오.",
] as const;

function makeSmallest(form: number, k: number): HighCase {
  const P = form === 1 ? ODD_PRIMES : SMALL_PRIMES;
  const what = form === 1 ? "홀수" : "자연수";
  const shapes = splitsOf(k);
  const smallest = shapes.map((s) => fromShape(s, P));
  const N = Math.min(...smallest);
  // 흔한 오류: 큰 지수를 큰 소수에 주었다.
  const reversed = shapes.map((s) => fromShape([...s].reverse(), P));
  const bad = Math.min(...reversed);
  need(bad !== N, "흔한 오류의 값이 답과 같습니다.");
  const best = shapes[smallest.indexOf(N)];
  const powOf = (s: readonly number[]) => powT(s.map((f, j) => [P[j], f - 1] as [number, number]));
  const listText = shapes.map((s) => `$${s.length > 1 ? prodT(s).replace(/=.*/, "") : s[0]}$`).join(", ");
  const formText = shapes.map((s) => `$${shapeT(s)}$`).join(", ");
  const minText = shapes.map((s, i) => `$${shapeT(s)}$의 꼴에서는 $${powOf(s)}=${smallest[i]}$`).join(", ");
  const letters = "pqrs"
    .slice(0, Math.max(...shapes.map((s) => s.length)))
    .split("")
    .map((c) => `$${c}$`)
    .join(", ");
  // 빠뜨림 오류는 답을 바꾸는 꼴을 빠뜨린 것만 쓴다: 답의 꼴이 인수 셋 이상이면 «두 수의 곱까지만»,
  // 둘이면 «k 하나뿐»(그때 가장 작은 수는 소수의 k-1제곱이 된다).
  const kept = best.length >= 3 ? shapes.filter((s) => s.length <= 2) : [[k]];
  const keptMin = Math.min(...kept.map((s) => fromShape(s, P)));
  need(keptMin !== N, "빠뜨린 꼴이 답을 바꾸지 않습니다.");
  const missText =
    best.length >= 3
      ? `$${k}$를 두 수의 곱까지만 나타내어 인수가 셋 이상인 곱을 빠뜨려 꼴을 $${kept.length}$가지로 보고, 가장 작은 수를 $${keptMin}$으로 구했다.`
      : `$${k}$를 곱으로 나누지 않고 $p^{${k - 1}}$의 꼴만 보아 꼴을 $1$가지로 보고, 가장 작은 수를 $${keptMin}$으로 구했다.`;
  return {
    branch: form === 1 ? "홀수" : shapes.length === 2 ? "꼴이 둘" : "꼴이 셋 이상",
    form,
    slots: [k],
    answer: `$${N}$`,
    steps: pairSteps(
      form === 1
        ? `홀수는 소인수 $2$를 갖지 않는다. 약수의 개수는 소인수분해했을 때 지수에 $1$을 더한 수의 곱이므로, 먼저 $${k}$를 $1$보다 큰 자연수의 곱으로 나타내는 방법을 모두 찾는다.`
        : `약수의 개수는 소인수분해했을 때 지수에 $1$을 더한 수의 곱이므로, 먼저 $${k}$를 $1$보다 큰 자연수의 곱으로 나타내는 방법을 모두 찾는다.`,
      `같은 꼴에서는 큰 지수를 작은 소수에 줄수록 수가 작아진다. 그러므로 꼴마다 지수를 큰 것부터 ${P.slice(0, 4).map((p) => `$${p}$`).join(", ")}에 차례로 준다.`,
      `따라서 양의 약수의 개수가 $${k}$인 ${what} 가운데 가장 작은 수는 $${N}=${powOf(best)}$이다.`,
      rows(
        row(
          `$${k}$를 곱으로 나타내는 방법은 ${listText}의 $${shapes.length}$가지이므로, 서로 다른 ${form === 1 ? "홀수인 " : ""}소수 ${letters}에 대하여 수는 ${formText}의 꼴이다.`,
          `곱으로 나타내는 방법을 찾았으나 빠뜨린 꼴이 있다.`,
          startOf(
            `가장 큰 인수가 $${k}$, $${[...new Set(shapes.map((s) => s[0]))].filter((x) => x !== k).join("$, $")}$인 경우로 나누어 찾으면 수의 꼴은 $${shapes.length}$가지이다. 또는 작은 ${what}부터 빠짐없이 약수의 개수를 세어 나갔다.`,
            shapes.length,
          ),
          [missText, kept.length],
          shapes.length,
          keptMin,
        ),
        row(
          `${minText}이고, 이 가운데 가장 작은 수는 $${N}$이다.`,
          `꼴마다 가장 작은 수를 구했으나 견주는 과정이 빠졌거나, 한 꼴에서 지수를 작은 소수에 바르게 주지 않았다.`,
          [
            `작은 ${what}부터 차례로 약수의 개수를 세면, 약수가 $${k}$개인 수가 처음 나오는 것은 $${N}$이다.`,
            N,
          ],
          [`큰 지수를 큰 소수에 주어 꼴마다의 수를 ${reversed.map((x) => `$${x}$`).join(", ")}로 구하고 가장 작은 $${bad}$를 골랐다.`, bad],
          N,
          bad,
        ),
      ),
    ),
  };
}

const smallestWithKDivisors = spec({
  key: "smallest-number-with-k-divisors",
  format: "서술형",
  difficulty: "심화중",
  title: "약수의 개수가 정해진 가장 작은 자연수",
  ability: "reasoning",
  plan: "약수의 개수를 곱으로 나타내는 방법마다 수의 꼴을 정하고, 꼴마다 큰 지수를 작은 소수에 주어 가장 작은 수를 구한 뒤 견준다.",
  why: "꼴을 빠짐없이 찾는 경우 나누기와, 지수와 소수를 짝짓는 판단이 함께 필요하다.",
  concepts: [4],
  pre: [FACTORIZE, DIVISORS],
  prompt: SMALLEST_FORMS,
  args: [],
  more: {
    // 발문의 수가 k 하나뿐이어서 한 틀 안에서 k가 다른 k의 배수이면 상수배 열쇠(scaledKey)로 겹친다.
    // 그래서 범위를 30까지 넓히고 «가장 작은 홀수» 틀을 더했다(소수 3, 5, 7, 11에 지수를 준다).
    domain: "약수의 개수 k는 6~30 가운데 소수가 아닌 수. 발문 틀 둘(자연수 · 홀수)",
    when: "k가 소수이면 꼴이 하나뿐이다. 답이 크지 않다.",
    branch: "꼴이 둘 / 꼴이 셋 이상 / 홀수",
    load: "답 1000 이하",
    each: () => spread(grid([0, 1], span(6, 30)), "smallest-number-with-k-divisors"),
    test: (form, k) =>
      (splitsOf(k).length < 2 && "꼴이 하나") ||
      (tryMake(() => makeSmallest(form, k)) === null && "만들 수 없음") ||
      (Number(makeSmallest(form, k).answer.replace(/\$/g, "")) > 1000 && "답이 큼") ||
      // 검토(HC10301 126): 답이 작으면 작은 수부터 약수를 세어 바로 찾아 심화중의 판단이 서지 않는다.
      (Number(makeSmallest(form, k).answer.replace(/\$/g, "")) < 40 && "작은 수부터 세면 바로 나옴"),
    // 발문에 수 N이 나오지 않고 답으로 나오므로 «N의 약수» 열쇠(div:N)는 걸지 않는다.
    twin: (form, k) => [`${form},${k}`],
    audit: (form, k) => rubricFault(tryMake(() => makeSmallest(form, k))),
    count: 5,
  },
  make: (form: number, k: number) => makeSmallest(form, k),
  check([k], form) {
    fresh();
    const K = int(k);
    need(K >= 2 && K <= 30, "약수의 개수가 알맞지 않습니다.");
    let N = 1;
    // 상한을 걸고 찾는다 — 변조로 K가 소수가 되면 답이 2^(K-1)이라 끝없이 돈다(공통 시험이 멈췄다).
    while (N <= 5000 && (divisorsOf(N).length !== K || (form === 1 && N % 2 === 0))) N++;
    need(N <= 5000, "답이 큽니다.");
    // 곱으로 나타내는 방법의 수를 따로 센다: 큰 인수부터 고르는 차례로 늘어놓는다.
    const ways = (r: number, most: number): number =>
      r === 1 ? 1 : range(2, Math.min(r, most)).filter((d) => r % d === 0).reduce((s, d) => s + ways(r / d, d), 0);
    return res(N, [ways(K, K)], [N]);
  },
});

/* ── 심화상 ─────────────────────────────────────────────────────────── */

const LCM_FORMS = [
  "두 자연수 $a$, $b$의 최소공배수가 $@$인 순서쌍 $(a, b)$의 개수는?",
  "두 자연수 $a$, $b$의 최소공배수가 $@$이고 $a\\leq b$인 순서쌍 $(a, b)$의 개수는?",
  "두 자연수 $a$, $b$의 최소공배수가 $@$이고 $a$, $b$가 모두 짝수인 순서쌍 $(a, b)$의 개수는?",
] as const;
const LCM_BRANCH = ["순서 있음", "a≤b", "모두 짝수"] as const;

const lcmPairs = spec({
  key: "pairs-with-given-lcm",
  format: "객관식",
  difficulty: "심화상",
  title: "최소공배수가 정해진 두 자연수의 순서쌍",
  ability: "reasoning",
  plan: "소인수마다 두 수의 지수를 따로 정하고, 큰 쪽이 최소공배수의 지수가 되는 경우를 세어 곱한다.",
  why: "소인수마다 «둘 가운데 적어도 하나가 최대 지수»라는 조건을 경우로 나누어 세고, 소인수끼리는 곱의 법칙을 써야 한다.",
  concepts: [2, 4],
  pre: [FACTORIZE, DIVISORS, AND_RULE],
  prompt: LCM_FORMS,
  args: [],
  more: {
    // 처음에는 셋째 틀을 «최대공약수와 최소공배수»로 두었으나, 답(2의 거듭제곱)이 작아 정답이 ⑤에 놓일 수 없고
    // L/G가 제곱 인수가 없으면 «서로소» 조건이 쓰이지 않아 «모두 짝수»로 바꾸었다.
    domain: "최소공배수 L은 12~400(소인수 둘 또는 셋, 7 이하), 모두 짝수 틀은 L이 4의 배수",
    when: "지수가 모두 1이면 소인수마다 3가지로 같아 지수를 보는 판단이 쓰이지 않는다.",
    branch: "순서 있음 / a≤b / 모두 짝수",
    load: "답 120 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(12, 400)), "pairs-with-given-lcm")),
    test: (form, L) =>
      (factorize(L).length < 2 && "소인수 하나") ||
      (factorize(L).some(([p]) => p > 7) && "큰 소인수") ||
      (factorize(L).every(([, e]) => e === 1) && "지수가 모두 1") ||
      (form === 2 && L % 4 !== 0 && "2의 지수가 1 이하") ||
      (factorize(L).reduce((s, [, e]) => s * (2 * e + 1), 1) > 120 && "답이 큼"),
    twin: (form, L) => [`L:${L}`],
    same: (form, L) => [form === 2 ? `even-lcm:${L}` : DIV(L * L)],
    count: 5,
  },
  make(form: number, L: number, at: At) {
    const f = factorize(L);
    const T = f.reduce((s, [, e]) => s * (2 * e + 1), 1);
    const sq = f.reduce((s, [, e]) => s * (e + 1) ** 2, 1);
    const tauL = f.reduce((s, [, e]) => s * (e + 1), 1);
    const per = f.map(([p, e]) => `$${p}$의 지수는 둘 가운데 적어도 하나가 $${e}$이므로 $${e + 1}^{2}-${e}^{2}=${2 * e + 1}$가지`);
    let v: number;
    let steps: string[];
    let slips: [number, string][];
    if (form < 2) {
      v = form === 0 ? T : (T + 1) / 2;
      steps = [
        `$${L}=${powT(f)}$이므로 $a$, $b$는 $${L}$의 약수이고, 소인수마다 두 수의 지수를 정하면 된다.`,
        `소인수마다 두 지수는 $0$ 이상 최소공배수의 지수 이하이고, 그 가운데 큰 쪽이 최소공배수의 지수와 같아야 한다. ${per.join(", ")}이다.`,
        form === 0
          ? `소인수마다의 경우를 곱하면 $${prodT(f.map(([, e]) => 2 * e + 1))}$이다.`
          : `순서쌍 $(a, b)$는 모두 $${prodT(f.map(([, e]) => 2 * e + 1))}$개이고, 이 가운데 $a=b$인 것은 $(${L}, ${L})$ 하나뿐이다. 나머지 $${T - 1}$개는 $a$, $b$를 맞바꾼 둘씩 짝을 이루므로 $a\\leq b$인 것은 $${(T - 1) / 2}+1=${v}$개이다.`,
      ];
      // 검토(HC10301 133 · 135): a≤b 틀에서 아래 다섯은 a≤b를 쓰지 않은 값이므로 그것을 함께 적는다.
      const nob = form === 1 ? "$a\\leq b$의 조건도 쓰지 않고 " : "";
      slips = [
        [sq, `${nob}두 수를 $${L}$의 약수에서 아무렇게나 골라 $${prodT(f.map(([, e]) => (e + 1) ** 2))}$로 구했다.`],
        [tauL, `${nob}$a$를 정하면 $b$가 하나로 정해진다고 보아 $${L}$의 약수의 개수 $${tauL}$로 구했다.`],
        [f.reduce((s, [, e]) => s * (2 * e + 2), 1), `${nob}소인수마다 한쪽의 지수가 최대인 경우를 둘씩 세고 둘 다 최대인 경우를 빼지 않아 $${prodT(f.map(([, e]) => 2 * e + 2))}$로 구했다.`],
        [f.reduce((s, [, e]) => s * (2 * e), 1), `${nob}소인수마다 둘 다 최대 지수인 경우를 빠뜨려 $${prodT(f.map(([, e]) => 2 * e))}$로 구했다.`],
        [f.reduce((s, [, e]) => s + 2 * e + 1, 0), `${nob}소인수마다의 경우를 곱하지 않고 더해 $${sumT(f.map(([, e]) => 2 * e + 1))}$로 구했다.`],
        form === 0
          ? [(T + 1) / 2, `$a$, $b$를 맞바꾼 것을 같은 것으로 보아 $(${T}+1)\\div 2=${(T + 1) / 2}$로 구했다.`]
          : [T, `$a\\leq b$의 조건을 빠뜨리고 순서쌍을 모두 세어 $${T}$로 구했다.`],
        ...(form === 1
          ? ([
              [(T - 1) / 2, `$a=b$인 $(${L}, ${L})$을 빠뜨려 $(${T}-1)\\div 2=${(T - 1) / 2}$로 구했다.`],
              [(sq + tauL) / 2, `두 수를 $${L}$의 약수에서 $a\\leq b$가 되게 아무렇게나 골라 $(${sq}+${tauL})\\div 2=${(sq + tauL) / 2}$로 구했다.`],
            ] as [number, string][])
          : []),
      ];
    } else {
      // 2의 지수 e2(2 이상)는 둘 다 1 이상이고 큰 쪽이 e2: e2^2-(e2-1)^2=2e2-1가지
      const [, e2] = f[0];
      const rest = f.slice(1);
      const R = rest.reduce((s, [, e]) => s * (2 * e + 1), 1);
      const terms = [2 * e2 - 1, ...rest.map(([, e]) => 2 * e + 1)];
      v = (2 * e2 - 1) * R;
      steps = [
        `$${L}=${powT(f)}$이므로 $a$, $b$는 $${L}$의 약수이고, 소인수마다 두 수의 지수를 정하면 된다.`,
        `$a$, $b$가 모두 짝수이므로 $2$의 지수는 둘 다 $1$ 이상 $${e2}$ 이하이고, 그 가운데 큰 쪽이 $${e2}$이어야 하므로 $${e2}^{2}-${e2 - 1}^{2}=${2 * e2 - 1}$가지이다.`,
        `나머지 소인수의 지수는 $0$ 이상이고 큰 쪽이 최소공배수의 지수와 같아야 한다. ${per.slice(1).join(", ")}이다.`,
        `소인수마다의 경우를 곱하면 $${prodT(terms)}$이다.`,
      ];
      const tauEven = e2 * rest.reduce((s, [, e]) => s * (e + 1), 1);
      slips = [
        [T, `$a$, $b$가 모두 짝수라는 조건을 빠뜨리고 최소공배수가 $${L}$인 순서쌍을 모두 세어 $${prodT(f.map(([, e]) => 2 * e + 1))}$로 구했다.`],
        [e2 * e2 * R, `$2$의 지수를 둘 다 $1$ 이상으로만 놓고 큰 쪽이 $${e2}$이어야 하는 것을 빠뜨려 $${prodT([e2 * e2, ...terms.slice(1)])}$로 구했다.`],
        [R, `모두 짝수이면 $2$의 지수가 둘 다 $${e2}$이어야 한다고 보아 $2$의 지수를 $1$가지로 놓고 $${R}$로 구했다.`],
        [terms.reduce((a, b) => a + b, 0), `소인수마다의 경우를 곱하지 않고 더해 $${sumT(terms)}$로 구했다.`],
        [(2 * e2 - 2) * rest.reduce((s, [, e]) => s * 2 * e, 1), `소인수마다 둘 다 최대 지수인 경우를 빠뜨려 $${prodT([2 * e2 - 2, ...rest.map(([, e]) => 2 * e)])}$로 구했다.`],
        [tauEven, `$a$를 정하면 $b$가 하나로 정해진다고 보아 $${L}$의 짝수인 약수의 개수 $${tauEven}$으로 구했다.`],
      ];
    }
    return {
      branch: LCM_BRANCH[form],
      form,
      slots: [L],
      answer: `$${v}$`,
      steps,
      wrong: placed(v, slips, at),
    };
  },
  check(slots, form) {
    fresh();
    const L = int(slots[0]);
    need(L <= 1000, "수가 큽니다.");
    const ds = divisorsOf(L);
    const ok = (a: number, b: number) =>
      (a * b) / gcd(a, b) === L && (form !== 2 || (a % 2 === 0 && b % 2 === 0)) && (form !== 1 || a <= b);
    return res(count(tuples([ds, ds]), ([a, b]) => ok(a, b)));
  },
});

const RECIP_FORMS = [
  "등식 $\\frac{1}{x}+\\frac{1}{y}=\\frac{1}{@}$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.",
  "등식 $\\frac{1}{x}+\\frac{1}{y}=\\frac{1}{@}$을 만족시키는 자연수 $x$, $y$에 대하여 $x\\leq y$인 순서쌍 $(x, y)$의 개수를 구하시오.",
  "등식 $\\frac{1}{x}+\\frac{1}{y}=\\frac{1}{@}$을 만족시키는 자연수 $x$, $y$에 대하여 $x<y$인 순서쌍 $(x, y)$의 개수를 구하시오.",
] as const;

const reciprocalPairs = spec({
  key: "unit-fraction-sum-pairs",
  format: "단답형",
  difficulty: "심화상",
  title: "단위분수의 합으로 나타내는 자연수의 순서쌍",
  ability: "reasoning",
  plan: "분모를 없애고 (x-n)(y-n)=n²으로 바꾼 뒤, x, y가 n보다 크다는 것을 밝혀 n²의 양의 약수와 짝짓는다.",
  why: "식을 곱의 꼴로 바꾸는 판단, 두 인수가 양수임을 밝히는 판단, 약수의 개수를 세는 판단이 이어진다.",
  concepts: [4],
  pre: [FACTORIZE, DIVISORS],
  prompt: RECIP_FORMS,
  args: [],
  more: {
    domain: "n은 4~60, n²의 약수 9개 이상. 발문 틀 셋",
    when: "x=y인 순서쌍은 (2n, 2n) 하나이다.",
    branch: "순서쌍 모두 / x≤y / x<y",
    load: "n²의 약수 50개 이하",
    each: () => spread(grid([0, 1, 2], span(4, 60)), "unit-fraction-sum-pairs"),
    test: (form, n) => (tau(n * n) < 9 && "약수가 적음") || (tau(n * n) > 50 && "약수가 많음"),
    twin: (form, n) => [`${n}`],
    same: (form, n) => [DIV(n * n)],
    count: 5,
  },
  make(form: number, n: number) {
    const T = tau(n * n);
    const v = [T, (T + 1) / 2, (T - 1) / 2][form];
    const f = factorize(n);
    const last = [
      `$x-${n}$을 $${n * n}$의 양의 약수 가운데 하나로 정하면 $y$가 하나로 정해지므로 순서쌍의 개수는 $${prodT(f.map(([, e]) => 2 * e + 1))}$이다.`,
      `순서쌍 $${T}$개 가운데 $x=y$인 것은 $x-${n}=y-${n}=${n}$인 $(${2 * n}, ${2 * n})$ 하나이고, 나머지 $${T - 1}$개는 $x$, $y$를 맞바꾼 둘씩 짝을 이룬다. 따라서 $x\\leq y$인 것은 $${(T - 1) / 2}+1=${v}$개이다.`,
      `순서쌍 $${T}$개 가운데 $x=y$인 것은 $(${2 * n}, ${2 * n})$ 하나이고, 나머지 $${T - 1}$개는 $x$, $y$를 맞바꾼 둘씩 짝을 이룬다. 따라서 $x<y$인 것은 $${T - 1}\\div 2=${v}$개이다.`,
    ][form];
    return {
      branch: ["순서쌍 모두", "x≤y", "x<y"][form],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        `양변에 $${n}xy$를 곱하면 $${n}y+${n}x=xy$이므로 $xy-${n}x-${n}y+${n * n}=${n * n}$, 곧 $(x-${n})(y-${n})=${n * n}$이다.`,
        `$\\frac{1}{x}<\\frac{1}{${n}}$이므로 $x>${n}$이고, 같은 까닭으로 $y>${n}$이다. 따라서 $x-${n}$, $y-${n}$은 곱이 $${n * n}$인 두 자연수이다.`,
        `$${n * n}=${powT(f.map(([p, e]) => [p, 2 * e] as [number, number]))}$의 양의 약수의 개수는 $${prodT(f.map(([, e]) => 2 * e + 1))}$이다.`,
        last,
      ],
    };
  },
  check([n], form) {
    fresh();
    const N = int(n);
    need(N <= 100, "수가 큽니다.");
    // x를 N+1부터 N+N²까지 넣어 y가 자연수인지 본다.
    const xs = range(N + 1, N + N * N).filter((x) => (N * x) % (x - N) === 0);
    const pairs = xs.map((x) => [x, (N * x) / (x - N)]);
    const ok = [() => true, ([x, y]: number[]) => x <= y, ([x, y]: number[]) => x < y][form];
    return res(count(pairs, ok), [N * N]);
  },
});

const TILT_FORMS = [
  "가로 $@$칸, 세로 $@$칸으로 이루어진 바둑판 모양의 도형에서, 선이 만나는 점 네 개를 꼭짓점으로 하는 정사각형의 개수를 구하고, 그 과정을 서술하시오. (단, 한 칸은 정사각형이고, 변이 바둑판의 선과 평행하지 않은 정사각형도 센다.)",
  "가로 $@$칸, 세로 $@$칸으로 이루어진 바둑판 모양의 도형에서, 선이 만나는 점 네 개를 꼭짓점으로 하는 정사각형 가운데 변이 바둑판의 선과 평행하지 않은 것의 개수를 구하고, 그 과정을 서술하시오. (단, 한 칸은 정사각형이다.)",
] as const;

function makeTilt(form: number, m: number, n: number): HighCase {
  const sizes = range(1, n);
  const boxes = sizes.map((s) => (m - s + 1) * (n - s + 1));
  const inside = (s: number) => (form === 0 ? s : s - 1);
  const terms = sizes.map((s, i) => inside(s) * boxes[i]).filter((t) => t > 0);
  const v = terms.reduce((a, b) => a + b, 0);
  const axis = boxes.reduce((a, b) => a + b, 0);
  const wrongBoxes = sizes.map((s) => (m - s) * (n - s));
  // 다른 방법: 변을 가로 a칸, 세로 b칸 옮기는 것으로 보고 (a, b)마다 놓는 자리를 센다.
  const vecs = sizes.flatMap((s) => range(form === 0 ? 0 : 1, s - 1).map((b) => [s - b, b] as const));
  const byVec = vecs.map(([a, b]) => (m - a - b + 1) * (n - a - b + 1));
  const wrongAll = form === 0 ? axis : v + axis;
  return {
    branch: form === 1 ? "기울어진 것만" : m === n ? "모두, 정사각형 판" : "모두, 직사각형 판",
    form,
    slots: [m, n],
    answer: `$${v}$`,
    steps: pairSteps(
      `정사각형마다 그 정사각형을 꼭 맞게 둘러싸고 변이 바둑판의 선과 평행한 정사각형(둘러싼 정사각형)이 하나씩 정해진다. 그러므로 둘러싼 정사각형의 한 변의 칸 수로 경우를 나눈다.`,
      `한 변이 $s$칸인 둘러싼 정사각형의 네 변에서 꼭짓점이 놓이는 자리는 모서리에서 $0$칸, $1$칸, $\\cdots$, $s-1$칸 떨어진 $s$가지이므로, 그 안에 꼭 맞게 들어가는 정사각형은 변이 평행한 것 $1$개와 기울어진 것 $s-1$개이다.`,
      `따라서 구하는 정사각형의 개수는 $${v}$이다.`,
      rows(
        row(
          `한 변이 $s$칸인 둘러싼 정사각형은 가로로 $${m + 1}-s$개, 세로로 $${n + 1}-s$개의 자리에 놓이므로 $s=${sizes.join(", ")}$일 때 차례로 ${boxes.map((x) => `$${x}$`).join(", ")}개이다.`,
          `둘러싼 정사각형으로 경우를 나누었으나 크기마다 놓이는 자리의 수를 잘못 셌다.`,
          startOf(
            `정사각형의 한 변을 가로 $a$칸, 세로 $b$칸 옮기는 것으로 나타내면 ($a\\geq 1$, $b\\geq ${form === 0 ? 0 : 1}$) 그 정사각형은 가로 $a+b$칸, 세로 $a+b$칸을 차지하므로 놓이는 자리는 $(${m + 1}-a-b)\\times(${n + 1}-a-b)$개이고, $(a, b)$를 $a+b$가 작은 것부터, 같으면 $b$가 작은 것부터 늘어놓으면 차례로 ${byVec.map((x) => `$${x}$`).join(", ")}개이다.`,
            byVec.join(","),
          ),
          [`크기 $s$의 자리를 가로 $${m}-s$개, 세로 $${n}-s$개로 보아 차례로 ${wrongBoxes.map((x) => `$${x}$`).join(", ")}개로 셌다.`, wrongBoxes.join(",")],
          boxes.join(","),
          sizes.reduce((t, s, i) => t + inside(s) * wrongBoxes[i], 0),
        ),
        row(
          form === 0
            ? `둘러싼 정사각형 하나마다 $s$개씩이므로 $${sizes.map((s, i) => `${s}\\times ${boxes[i]}`).join("+")}=${v}$이다.`
            : `둘러싼 정사각형 하나마다 기울어진 것이 $s-1$개씩이므로 $${sizes.slice(1).map((s, i) => `${s - 1}\\times ${boxes[i + 1]}`).join("+")}=${v}$이다.`,
          `크기마다의 개수는 구했으나 둘러싼 정사각형 하나에 들어가는 정사각형의 수를 곱하지 않았다.`,
          [`$(a, b)$마다의 개수를 모두 더하면 $${sumT(byVec)}$이다.`, byVec.reduce((a, b) => a + b, 0)],
          form === 0
            ? [`변이 평행한 정사각형만 세어 $${sumT(boxes)}$로 구했다.`, axis]
            : [`변이 평행한 정사각형까지 세어 $${v}+${axis}=${wrongAll}$로 구했다.`, wrongAll],
          v,
          form === 0 ? axis : wrongAll,
        ),
      ),
    ),
  };
}

const tiltedSquares = spec({
  key: "squares-on-lattice-points",
  format: "서술형",
  difficulty: "심화상",
  title: "바둑판의 점을 꼭짓점으로 하는 정사각형(기울어진 것 포함)",
  ability: "problem_solving",
  plan: "정사각형마다 둘러싼 정사각형을 정해 그 크기로 경우를 나누고, 둘러싼 정사각형 하나에 들어가는 정사각형의 수를 곱해 더한다.",
  why: "기울어진 정사각형을 빠짐없이 세는 기준(둘러싼 정사각형)을 세우는 판단과, 크기마다의 곱의 법칙 · 합의 법칙이 필요하다.",
  concepts: [1, 2],
  pre: [OR_RULE, AND_RULE],
  prompt: TILT_FORMS,
  args: [],
  more: {
    domain: "가로 m칸 2~6, 세로 n칸 2~5(m≥n). 발문 틀 둘",
    when: "기울어진 정사각형은 한 변이 2칸 이상인 둘러싼 정사각형 안에만 있다.",
    branch: "모두, 정사각형 판 / 모두, 직사각형 판 / 기울어진 것만",
    load: "답 300 이하",
    each: () => spread(grid([0, 1], span(2, 6), span(2, 5)), "squares-on-lattice-points"),
    // 세로 2칸이면 기울어진 정사각형이 한 변 2칸의 둘러싼 정사각형 안에만 있어 심화상의 경우 나누기가 되지 않는다.
    test: (form, m, n) => (m < n && "차례") || (n < 3 && "기울어진 것이 적음"),
    twin: (form, m, n) => [`${m},${n}`],
    audit: (form, m, n) => rubricFault(tryMake(() => makeTilt(form, m, n))),
    count: 5,
  },
  make: (form: number, m: number, n: number) => makeTilt(form, m, n),
  check([m, n], form) {
    fresh();
    const [M, N] = [int(m), int(n)];
    need(M <= 8 && N <= 8, "칸이 많습니다.");
    // 점 P와 변의 이동 (a, b) (a≥1, b≥0)로 정사각형 P, P+(a,b), P+(a-b,a+b), P+(-b,a)를 모두 늘어놓는다.
    const inside = (x: number, y: number) => x >= 0 && x <= M && y >= 0 && y <= N;
    const all = tuples([range(0, M), range(0, N), range(1, M), range(0, M)]).filter(
      ([x, y, a, b]) => inside(x + a, y + b) && inside(x + a - b, y + a + b) && inside(x - b, y + a),
    );
    const v = count(all, ([, , , b]) => form === 0 || b > 0);
    const boxes = range(1, Math.min(M, N)).map((s) => (M - s + 1) * (N - s + 1));
    return res(v, boxes, [v]);
  },
});

export const xk01Extra: readonly HighSpec[] = [
  multiplesOfTwo,
  commonDivisorCount,
  productPairs,
  squaresInGrid,
  threeDiceSum,
  divisorSum,
  digitsUpToBound,
  cardPairSum,
  digitContains,
  kDivisorNumbers,
  ballPassing,
  smallestWithKDivisors,
  lcmPairs,
  reciprocalPairs,
  tiltedSquares,
];
