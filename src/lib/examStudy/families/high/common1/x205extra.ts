/**
 * HC10205 음수의 제곱근 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 새 유형은 네
 * 문항(갈래 둘에 둘씩 — 갈래의 상한이 절반이다)이고, 문항 수는 유형의 수로 늘린다(총괄 2026-12-24).
 * 오답 설명은 그 보기의 값을 실제로 계산한 잘못이고(`highExpansionHC10205.test.ts`가 설명대로 다시 계산해 견준다),
 * 채점의 오류는 정답에 이르지 않으며 대안은 정답에 이른다. 판별식과 이차부등식은 뒤 차시라 쓰지 않는다.
 *
 * 검산(check)은 풀이와 다른 길로 값을 구한다: 음수의 제곱근을 √a·i로 바꾸어 실제로 곱한다(부호 규칙을 쓰지 않는다).
 */
import { E, eq, int, need, plus, range, res, type Sum } from "../check";
import { spec, type HighSpec, type Wrong } from "../spec";
import { R, div, gmul, mul, rn, show } from "./equations/check";
import { cnum, surd } from "./equations/kit";
import { grid, span, spread } from "./grid";

const PARTS = "h1-02-01-c3";
const MULTIPLY = "h1-02-02-c3";
const CYCLE = "h1-02-04-c1";
const ROOT_MUL = "m3-01-03-c1";
const ABS = "m1-02-02-c3";
const INEQUALITY = "m2-03-02-c3";
const ROOT_DIV = "m3-01-03-c2";

const root = (text: string) => R(`\\sqrt{${text}}`);
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};

/* ── 심화하 객관식: 음수의 제곱근의 거듭제곱 ── */
/** (√m)^n·u를 글로: n이 홀수면 근호가 남는다. u는 i^n의 값(1, i, -1, -i 차례의 번호 0~3). */
function powerText(m: number, n: number, u: number): string {
  const k = m ** Math.floor(n / 2) * (u >= 2 ? -1 : 1);
  const imag = u % 2 === 1;
  if (n % 2) return imag ? surd([k, m], true) : surd([k, m]);
  return imag ? (k === 1 ? "i" : k === -1 ? "-i" : `${k}i`) : `${k}`;
}
const value = (m: number, n: number) => powerText(m, n, n % 4);
function powerWrongs(m: number, n: number) {
  const right = value(m, n);
  const u = n % 4;
  const list: Wrong[] = [
    [powerText(m, n, (u + 2) % 4), `$i^{${n}}$의 부호를 반대로 정했다.`],
    [powerText(m, n, u % 2 ? (u === 1 ? 0 : 2) : u), "$i$를 빠뜨렸다."],
    // 근호 안에서 먼저 거듭제곱하면 (-m)^n의 부호로만 i가 정해진다.
    [
      n % 2 ? surd([m ** Math.floor(n / 2), m], true) : `${m ** (n / 2)}`,
      `근호 안에서 먼저 거듭제곱하여 $\\sqrt{(-${m})^{${n}}}$으로 보았다.`,
    ],
    [value(m, n - 1), `$\\sqrt{-${m}}$을 한 번 적게 곱했다.`],
    [value(m, n + 1), `$\\sqrt{-${m}}$을 한 번 많게 곱했다.`],
  ];
  return distinct(right, list);
}
/** i^n을 구하는 까닭: n이 3이면 i²×i, 그보다 크면 i⁴=1로 묶는다(검토 49). */
const powerOfI = (n: number) => {
  const iv = ["1", "i", "-1", "-i"][n % 4];
  const [q, u] = [Math.floor(n / 4), n % 4];
  const block = q === 1 ? "i^4" : `(i^4)^{${q}}`;
  const rest = u === 1 ? "i" : `i^{${u}}`;
  return n === 3
    ? `$i^{3}=i^2\\times i=-i$이다.`
    : `$i^4=1$이고 $${n}=4\\times ${q}+${u}$이므로 $i^{${n}}=${block}\\times ${rest}=${iv}$이다.`;
};
const powerOfRoot = spec({
  key: "power-of-a-root-of-negative",
  format: "객관식",
  // 검토 46~49: √-m=√m·i로 바꾸어 거듭제곱하면 끝나고 경우 나누기가 없어 응용으로 옮겼다.
  difficulty: "응용",
  title: "음수의 제곱근의 거듭제곱",
  ability: "calculation",
  plan: "음수의 제곱근을 √m·i로 바꾸어 (√m)^n과 i^n으로 나누어 계산한다.",
  why: "근호 안에서 먼저 거듭제곱하면 값이 달라지므로 √m·i로 바꾼 뒤 i의 거듭제곱을 따로 정해야 한다.",
  concepts: [1, 2],
  pre: [ROOT_MUL, CYCLE],
  prompt: "$(\\sqrt{@})^{@}$의 값은?",
  args: [],
  more: {
    domain: "근호 안은 -2, -3, -5, -6, -7, 지수는 3, 5, 7, 9",
    when: "지수가 홀수라 보기가 모두 근호나 i를 품는다(짝수이면 보기가 정수라 작은 차례로 놓여 정답 자리가 쏠린다).",
    branch: "값의 허수부분이 양수 / 음수",
    load: "값의 계수 7⁴ 이하",
    each: () =>
      spread(
        grid([2, 3, 5, 6, 7], [3, 5, 7, 9]),
        "power-of-a-root-of-negative",
      ),
    test: (m, n) =>
      (powerWrongs(m, n).length < 4 && "오답이 모자람") ||
      (m ** Math.floor(n / 2) > 400 && "값이 큼"),
    twin: (m, n) => [m, n].join(","),
    count: 4,
  },
  make(m: number, n: number) {
    const u = n % 4;
    const K = m ** Math.floor(n / 2);
    return {
      branch: u === 1 ? "값의 허수부분이 양수" : "값의 허수부분이 음수",
      slots: [-m, n],
      answer: `$${value(m, n)}$`,
      steps: [
        `$\\sqrt{-${m}}=\\sqrt{${m}}i$이므로 $(\\sqrt{-${m}})^{${n}}=(\\sqrt{${m}})^{${n}}\\times i^{${n}}$이다.`,
        `$(\\sqrt{${m}})^{${n}}=(\\sqrt{${m}})^{${n - 1}}\\times \\sqrt{${m}}=${n === 3 ? "" : `${m}^{${(n - 1) / 2}}\\sqrt{${m}}=`}${surd([K, m])}$이다.`,
        powerOfI(n),
        `따라서 구하는 값은 $${surd([K, m])}\\times ${u === 1 ? "i" : "(-i)"}=${value(m, n)}$이다.`,
      ],
      wrong: powerWrongs(m, n),
    };
  },
  check([a, n]) {
    const N = int(n);
    need(N > 2);
    const r = root(String(a));
    const v = range(2, N).reduce<Sum>((s) => mul(s, r), r);
    return res(v, eq(`\\sqrt{${a}}`, r));
  },
});

/* ── 심화중 서술형: √(k-a)√(a-k)의 합 ── */
/** 1부터 n까지의 합의 식. 넷까지는 모두 쓰고, 그보다 많으면 줄임표로 쓴다(검토 59 · 63~65). */
export const sumText = (n: number) =>
  n <= 4 ? span(1, n).join("+") : `1+2+\\cdots+${n}`;
/** «k가 lo부터 hi까지일 때». 둘뿐이면 «lo, hi일 때»로 쓴다(검토 62). */
const whenRange = (lo: number, hi: number) =>
  hi - lo === 1
    ? `$k$가 $${lo}$, $${hi}$일 때`
    : `$k$가 $${lo}$부터 $${hi}$까지일 때`;
const sumBelow = (a: number) => (a * (a - 1)) / 2;
const sumAbove = (a: number, N: number) => ((N - a) * (N - a + 1)) / 2;
const oppositeRootProducts = spec({
  key: "sum-of-products-of-opposite-roots",
  format: "서술형",
  difficulty: "심화중",
  title: "근호 안의 부호가 서로 반대인 두 제곱근의 곱의 합",
  ability: "reasoning",
  plan: "k가 a보다 작을 때와 클 때로 나누어 어느 쪽 근호 안이 음수인지 정하고, 곱이 |k-a|i임을 보인 뒤 더한다.",
  why: "두 근호 가운데 어느 것이 음수의 제곱근인지가 k에 따라 바뀌므로 경우를 나누어 같은 꼴로 모아야 한다.",
  concepts: [1, 2],
  pre: [ROOT_MUL, ABS, PARTS],
  prompt:
    "$S=\\sqrt{1-@}\\sqrt{@-1}+\\sqrt{2-@}\\sqrt{@-2}+\\cdots+\\sqrt{@-@}\\sqrt{@-@}$일 때, $S$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "a는 3~12, 마지막 수 N은 a+2~25",
    when: "a보다 작은 쪽과 큰 쪽에 모두 자연수가 있고 두 쪽의 합이 다르다.",
    branch: "a보다 작은 쪽의 합이 큼 / 작음",
    load: "N 25 이하",
    each: () =>
      spread(
        grid(span(3, 12), span(5, 25)).filter(([a, N]) => N >= a + 2),
        "sum-of-products-of-opposite-roots",
      ),
    test: (a, N) => sumBelow(a) === sumAbove(a, N) && "두 쪽의 합이 같음",
    twin: (a, N) => [a, N].join(","),
    count: 4,
  },
  make(a: number, N: number) {
    const [low, high] = [sumBelow(a), sumAbove(a, N)];
    const v = low + high;
    return {
      branch:
        low > high ? "a보다 작은 쪽의 합이 큼" : "a보다 작은 쪽의 합이 작음",
      slots: [a, a, a, a, N, a, a, N],
      answer: `$${v}i$`,
      // 검토 63~66: 만점 문장에서 «예를 들어 T₁»을 빼고, 가운데 항이 0임을 기준 3에서 본다. 한 번에 |k-a|i로
      // 구하는 풀이와 항을 하나씩 더하는 풀이를 기준 1 · 2의 다른 풀이로 둔다.
      steps: [
        `자연수 $k$에 대하여 $T_k=\\sqrt{k-${a}}\\sqrt{${a}-k}$라 하면 $S=T_1+T_2+\\cdots+T_{${N}}$이다.`,
        [
          `$k$가 $${a}$보다 작으면 $k-${a}$가 음수이므로 $\\sqrt{k-${a}}=\\sqrt{${a}-k}i$이고, $T_k=(\\sqrt{${a}-k})^2i=(${a}-k)i$이다. 따라서 ${whenRange(1, a - 1)}의 합은 $(${sumText(a - 1)})i=${low}i$이다.`,
          `$k$가 $${a}$보다 작을 때 $T_k$는 바르게 구했으나 그 합을 잘못 구했다.`,
          `두 근호 가운데 한 수만 음수이므로 $\\sqrt{k-${a}}\\sqrt{${a}-k}=\\sqrt{-(k-${a})^2}=|k-${a}|i$로 한 번에 구해도 되고, 항을 하나씩 계산하여 더해도 된다.`,
          `두 근호를 모두 $\\sqrt{${a}-k}i$로 보아 $i^2=-1$을 곱해 $T_k=-(${a}-k)$로 보았다.`,
        ],
        [
          `$k$가 $${a}$보다 크면 $${a}-k$가 음수이므로 $\\sqrt{${a}-k}=\\sqrt{k-${a}}i$이고, $T_k=(\\sqrt{k-${a}})^2i=(k-${a})i$이다. 따라서 ${whenRange(a + 1, N)}의 합은 $(${sumText(N - a)})i=${high}i$이다.`,
          `$k$가 $${a}$보다 클 때 $T_k$는 바르게 구했으나 그 합을 잘못 구했다.`,
          `두 근호 가운데 한 수만 음수이므로 $\\sqrt{k-${a}}\\sqrt{${a}-k}=|k-${a}|i$로 한 번에 구해도 되고, 항을 하나씩 계산하여 더해도 된다.`,
          `두 근호를 모두 $\\sqrt{k-${a}}i$로 보아 $i^2=-1$을 곱해 $T_k=-(k-${a})$로 보았다.`,
        ],
        `곧 $k$가 $${a}$가 아니면 $T_k=|k-${a}|i$이다.`,
        [
          `$k=${a}$이면 두 근호 안이 모두 $0$이므로 가운데 항은 $T_{${a}}=0$이다. 그러므로 $S=(${low}+${high})i=${v}i$이다.`,
          `두 범위의 합은 바르게 구했으나 가운데 항이 $0$임을 밝히지 않았다.`,
          `$|k-${a}|$의 값을 차례로 늘어놓아 더해도 된다.`,
          `한 범위의 합만 더했다.`,
        ],
      ],
    };
  },
  check([a1, a2, a3, a4, N, a5, a6, N2]) {
    const a = int(a1);
    need([a2, a3, a4, a5, a6].every((t) => int(t) === a) && int(N) === int(N2));
    const T = (k: number) => mul(root(String(k - a)), root(String(a - k)));
    const part = (lo: number, hi: number) =>
      lo > hi
        ? E("0")
        : range(lo, hi)
            .map(T)
            .reduce((s, t) => plus(s, t));
    const [low, high] = [part(1, a - 1), part(a + 1, int(N))];
    const S = plus(low, high);
    return res(S, low, high, [eq(`T_{${a}}`, T(a)), S]);
  },
});

/* ── 심화하 단답형: √(x-a)√(x-b)가 실수가 되는 정수 ── */
/** x-a를 글로(a는 0이 아니다) */
const minusText = (a: number) => (a > 0 ? `-${a}` : `+${-a}`);
const paren = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** √p√q가 실수인가: 음수의 제곱근을 √(-p)·i로 바꾸어 실제로 곱한다. */
const realProduct = (p: number, q: number) =>
  Math.abs(gmul(rn(p), rn(q))[1]) < 1e-9;
const realRootProduct = spec({
  key: "integers-making-a-root-product-real",
  format: "단답형",
  difficulty: "심화하",
  title: "두 제곱근의 곱이 실수가 되는 정수의 개수",
  ability: "reasoning",
  plan: "두 근호 안의 부호를 따져 한 수만 음수이고 다른 수가 양수인 경우에만 순허수가 됨을 이용한다.",
  why: "두 수가 모두 음수이면 i가 두 번 곱해져 실수가 되고, 한 수가 0이면 값이 0이므로 순허수가 되는 경우만 골라내야 한다.",
  concepts: [1, 3],
  pre: [ROOT_MUL, INEQUALITY],
  prompt: [
    "$\\sqrt{x@}\\sqrt{x@}$의 값이 실수가 되는 정수 $x$ 가운데 절댓값이 $@$ 이하인 것의 개수를 구하시오.",
    "$\\sqrt{x@}\\sqrt{@-x}$의 값이 실수가 되는 정수 $x$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 일차식 x-a와 x-b 또는 x-a와 b-x(a < b, 0이 아닌 -9~9, b-a는 2 이상), 앞의 꼴은 절댓값의 상한 N이 5~12",
    when: "앞의 꼴은 a, b가 모두 절댓값 N 이하이다.",
    branch: "두 식의 x의 계수가 같음 / 두 식의 x의 계수가 반대",
    load: "상수항의 절댓값 9 이하",
    each: () =>
      spread(
        [
          ...grid([0], span(-9, 9), span(-9, 9), span(5, 12)).filter(
            ([, a, b, N]) => a && b && b - a >= 2 && a >= -N && b <= N,
          ),
          ...grid([1], span(-9, 9), span(-9, 9), [0]).filter(
            ([, a, b]) => a && b && b - a >= 2,
          ),
        ],
        "integers-making-a-root-product-real",
      ),
    // 두 일차식을 함께 옮긴 조건은 같은 판단이다. 두 상수항의 차(와 상한)가 같으면 같은 문항으로 본다.
    twin: (form, a, b, N) => [form, b - a, N].join(","),
    count: 4,
  },
  make(form: number, a: number, b: number, N: number) {
    const [A, B] = [`x${minusText(a)}`, form ? `${b}-x` : `x${minusText(b)}`];
    const inside = b - a - 1;
    const v = form ? b - a + 1 : 2 * N + 1 - inside;
    // 재검토 69 · 71: 한 수가 0이고 다른 수가 음수인 경우가 어디에도 들지 않았다.
    const rule = `두 실수 $p$, $q$가 모두 $0$ 이상이면 $\\sqrt{p}\\sqrt{q}=\\sqrt{pq}$, 모두 음수이면 $\\sqrt{p}\\sqrt{q}=-\\sqrt{pq}$이므로 값이 실수이다. 한 수가 $0$이면 그 제곱근이 $0$이라 곱이 $0$이므로 실수이다. 한 수만 음수이고 다른 수가 양수이면 음수의 제곱근만 $i$를 품으므로 값은 $0$이 아닌 순허수이다.`;
    return {
      branch: form ? "두 식의 x의 계수가 반대" : "두 식의 x의 계수가 같음",
      form,
      slots: form ? [minusText(a), b] : [minusText(a), minusText(b), N],
      answer: `$${v}$`,
      steps: form
        ? [
            rule,
            `$${A}$가 음수이면 $${B}$는 양수이고, $${B}$가 음수이면 $${A}$는 양수이다. 따라서 $x$가 $${a}$보다 작거나 $${b}$보다 크면 값이 순허수이다.`,
            `$x$가 $${a}$ 이상 $${b}$ 이하이면 두 식이 모두 $0$ 이상이므로 값이 실수이다.`,
            `그러므로 구하는 개수는 $${b}-${paren(a)}+1=${v}$이다.`,
          ]
        : [
            rule,
            `$${A}$는 $${B}$보다 크므로, 한 식만 음수이고 다른 식이 양수인 것은 $x$가 $${a}$보다 크고 $${b}$보다 작을 때이다. 그 밖의 정수에서는 두 식이 모두 $0$ 이상이거나 모두 $0$ 이하이므로 값이 실수이다.`,
            `$${a}$보다 크고 $${b}$보다 작은 정수는 $${inside}$개이다.`,
            `절댓값이 $${N}$ 이하인 정수는 $${2 * N + 1}$개이므로 구하는 개수는 $${2 * N + 1}-${inside}=${v}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const a = -int(slots[0]);
    if (form) {
      const b = int(slots[1]);
      const hit = range(-60, 60).filter((x) => realProduct(x - a, b - x));
      need(hit.length > 0 && hit.length < 121);
      return res(hit.length);
    }
    const [b, N] = [-int(slots[1]), int(slots[2])];
    const hit = range(-N, N).filter((x) => realProduct(x - a, x - b));
    return res(hit.length, 2 * N + 1 - hit.length, 2 * N + 1);
  },
});

/* ── 기본 서술형: 성질을 잘못 쓴 계산의 잘못된 곳 ── */
const gcdOf = (a: number, b: number): number =>
  b ? gcdOf(b, a % b) : Math.abs(a);
const wrongStep = spec({
  key: "find-the-misused-root-rule",
  format: "서술형",
  difficulty: "기본",
  title: "제곱근의 성질을 잘못 쓴 계산 바로잡기",
  ability: "reasoning",
  plan: "음수의 제곱근을 √a·i로 바꾸어 다시 계산하고, 그 값과 다른 등호를 찾아 성질이 성립하는 조건과 견준다.",
  why: "양수에서 성립하던 √a√b=√ab, √a/√b=√(a/b)를 근호 안이 음수일 때 그대로 쓰면 부호가 바뀐다는 것을 짚어야 한다.",
  concepts: [1, 2],
  pre: [ROOT_MUL, ROOT_DIV],
  prompt: [
    "다음은 $\\sqrt{@}\\times \\sqrt{@}$의 값을 구한 과정이다.\n\n$\\sqrt{@}\\times \\sqrt{@}=\\sqrt{(@)\\times (@)}=\\sqrt{@}=@$\n\n이 과정에서 처음으로 잘못된 곳을 찾아 그 까닭을 쓰고, 바른 값을 구하시오.",
    "다음은 $\\dfrac{\\sqrt{@}}{\\sqrt{@}}$의 값을 구한 과정이다.\n\n$\\dfrac{\\sqrt{@}}{\\sqrt{@}}=\\sqrt{\\dfrac{@}{@}}=\\sqrt{@}=@$\n\n이 과정에서 처음으로 잘못된 곳을 찾아 그 까닭을 쓰고, 바른 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "곱: -mx², -my²(m은 1, 2, 3, 5, 6, 7, x < y는 서로소, 절댓값 50 이하) · 몫: k²mq², -mq²(k는 2~5, m은 2, 3, 5, 6, 7, q는 1, 2, 절댓값 100 이하)",
    when: "곱은 두 수가 모두 음수, 몫은 분자가 양수이고 분모가 음수라 성질을 그대로 쓰면 부호가 바뀐다.",
    branch: "두 음수의 곱 / 양수를 음수로 나눈 몫",
    load: "근호 안의 절댓값 100 이하",
    each: () =>
      spread(
        [
          ...grid([0], [1, 2, 3, 5, 6, 7], span(1, 4), span(2, 5))
            .filter(
              ([, m, x, y]) => x < y && gcdOf(x, y) === 1 && m * y * y <= 50,
            )
            .map(([f, m, x, y]) => [f, -m * x * x, -m * y * y]),
          ...grid([1], [2, 3, 5, 6, 7], span(2, 5), [1, 2])
            .filter(([, m, k, q]) => k * k * m * q * q <= 100)
            .map(([f, m, k, q]) => [f, k * k * m * q * q, -m * q * q]),
        ],
        "find-the-misused-root-rule",
      ),
    // 근호 안을 같은 수배 한 조건은 같은 계산이다. 곱은 두 수의 비, 몫은 몫의 크기로 짓는다.
    twin: (form, a, b) => {
      const g = gcdOf(a, b);
      return form ? [1, a / -b].join(",") : [0, a / g, b / g].join(",");
    },
    // 재검토 27 · 29: «두 방법으로 곱하기»(two-ways-of-multiplying-roots)의 늘린 문항과 같은 두 수의 곱이면 한쪽의
    // 과정과 답이 다른 쪽을 다 준다. 이 차시는 차시 전체의 «같은 수» 열쇠를 쓰지 않으므로 그 두 음수의 짝을 여기서
    // 뺀다(`highExpansionHC10205.test.ts`가 두 유형이 같은 짝을 쓰지 않는지 본다).
    // 근호 안을 같은 수배 한 짝(비가 같은 짝)도 같은 계산이므로 비로 견준다.
    // 재검토(12-24 셋째) 24: 공개 판의 두 방법으로 곱하기(-2 · -8, -5 · -20, -3 · -27)와 비가 같은 짝도 뺀다. 그 문항은
    // 바꾸지 않고 빼므로 수를 하나 줄여야 하는데, 갈래 하나가 전체의 절반을 넘지 못해 셋은 고를 수 없다(두 갈래가
    // 하나씩이면 셋째를 둘 곳이 없다). 둘만 두고, 뒤의 몫 문항(72 · -8)도 함께 빠진다.
    test: (form, a, b) =>
      !form &&
      ["1,16", "4,9", "1,4", "1,9"].includes(
        `${-a / gcdOf(a, b)},${-b / gcdOf(a, b)}`,
      ) &&
      "두 방법으로 곱하기와 같은 두 수",
    count: 2,
  },
  make(form: number, a: number, b: number) {
    const k = Math.round(Math.sqrt(Math.abs(form ? a / b : a * b)));
    const v = form ? cnum(0, -k) : `${-k}`;
    const [lhs, rule, inner, shown] = form
      ? [
          `\\dfrac{\\sqrt{${a}}}{\\sqrt{${b}}}`,
          "\\dfrac{\\sqrt{a}}{\\sqrt{b}}=\\sqrt{\\dfrac{a}{b}}",
          `\\sqrt{\\dfrac{${a}}{${b}}}=\\sqrt{${a / b}}=${cnum(0, k)}`,
          `\\sqrt{\\dfrac{${a}}{${b}}}`,
        ]
      : [
          `\\sqrt{${a}}\\times \\sqrt{${b}}`,
          "\\sqrt{a}\\sqrt{b}=\\sqrt{ab}",
          `\\sqrt{(${a})\\times (${b})}=\\sqrt{${a * b}}=${k}`,
          `\\sqrt{(${a})\\times (${b})}`,
        ];
    return {
      branch: form ? "양수를 음수로 나눈 몫" : "두 음수의 곱",
      form,
      slots: form
        ? [a, b, a, b, a, b, a / b, cnum(0, k)]
        : [a, b, a, b, a, b, a * b, k],
      answer: `첫째 등호가 잘못되었고 바른 값은 $${v}$`,
      steps: [
        `양수 $a$에 대하여 $\\sqrt{-a}=\\sqrt{a}i$이다.${form ? " 또 $\\dfrac{1}{i}=\\dfrac{i}{i^2}=-i$이다." : ""}`,
        [
          `첫째 등호 $${lhs}=${shown}$가 잘못되었다. $${inner}$이지만, $${rule}$는 ${form ? "$a$가 양수이고 $b$가 음수이면" : "$a$, $b$가 모두 음수이면"} 성립하지 않는다.`,
          "잘못된 등호는 찾았으나 그 까닭을 쓰지 않았다.",
          "음수의 제곱근을 허수단위로 나타내어 계산한 값과 주어진 값이 다름을 보여도 된다.",
          `$${inner}$의 계산이 잘못되었다고 보았다.`,
        ],
        form
          ? [
              `바르게 계산하면 $${lhs}=\\dfrac{\\sqrt{${a}}}{\\sqrt{${-b}}i}=\\dfrac{${k}}{i}=${v}$이다.`,
              // 재검토(12-24 셋째) 24: 부분 점수에 빠진 것을 적는다.
              "분모를 허수단위로 바르게 나타냈으나 몫의 값을 구하지 못했다.",
              `분모와 분자에 $i$를 곱하여 $\\dfrac{\\sqrt{${a}}i}{\\sqrt{${-b}}i^2}$로 계산해도 된다.`,
              "분모의 $i$를 없앨 때 부호를 바꾸지 않았다.",
            ]
          : [
              `바르게 계산하면 $${lhs}=\\sqrt{${-a}}i\\times \\sqrt{${-b}}i=\\sqrt{${a * b}}i^2=${v}$이다.`,
              "두 수를 허수단위로 바르게 나타냈으나 곱의 값을 구하지 못했다.",
              `두 수가 모두 음수일 때 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$임을 써서 $-\\sqrt{${a * b}}$로 구해도 된다.`,
              "$i^2$을 $1$로 계산했다.",
            ],
        `곧 주어진 과정의 값 $${form ? cnum(0, k) : k}$는 바른 값과 부호가 반대이다.`,
        `따라서 처음으로 잘못된 곳은 첫째 등호이고, 바른 값은 $${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b] = [int(slots[0]), int(slots[1])];
    // 보기로 보인 잘못된 계산의 수도 모두 발문의 두 수에서 다시 구해 견준다.
    need([2, 4].every((j) => int(slots[j]) === a && int(slots[j + 1]) === b));
    const inside = form ? a / b : a * b;
    need(int(slots[6]) === inside);
    need(String(slots[7]) === show(root(String(inside))));
    const r = form
      ? div(root(String(a)), root(String(b)))
      : mul(root(String(a)), root(String(b)));
    const name = form
      ? `\\dfrac{\\sqrt{${a}}}{\\sqrt{${b}}}`
      : `\\sqrt{${a}}\\times \\sqrt{${b}}`;
    const shown = form
      ? eq(`\\sqrt{\\dfrac{${a}}{${b}}}`, root(String(a / b)))
      : eq(`\\sqrt{(${a})\\times (${b})}`, root(String(a * b)));
    // 성질을 그대로 쓴 값은 바른 값과 달라야 한다.
    need(show(r) !== show(root(String(form ? a / b : a * b))));
    return res(
      `첫째 등호가 잘못되었고 바른 값은 $${show(r)}$`,
      shown,
      eq(name, r),
    );
  },
});

/**
 * 재검토(12-24 셋째) 24: «잘못 쓴 성질 찾기»의 곱(-5 · -20)이 공개 판의 두 방법으로 곱하기와 같은 두 수였다. 그 문항을
 * 바꾸지 않고 빼면 이 유형은 문항이 셋이 되는데, 고르는 일은 한 갈래가 전체의 절반을, 한 답이 전체의 셋째 몫을
 * 넘지 못하게 한다(`pickMore`). 갈래가 둘(곱 · 몫)이면 셋은 고를 수 없고 둘은 답의 상한이 0이라, 넷을 두려면 새 곱
 * 문항이 들어와야 한다. 새 문항으로 채우지 않으므로 이 유형을 통째로 뺀다(남은 셋도 함께 빠진다). 글은 다시 쓸 때를
 * 위해 둔다.
 */
export const x205Dropped: readonly HighSpec[] = [wrongStep];

export const x205Extra: readonly HighSpec[] = [
  powerOfRoot,
  oppositeRootProducts,
  realRootProduct,
];
