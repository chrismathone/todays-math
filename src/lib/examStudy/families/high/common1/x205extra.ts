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
import { R, im, mul } from "./equations/check";
import { surd } from "./equations/kit";
import { grid, span, spread } from "./grid";

const PARTS = "h1-02-01-c3";
const MULTIPLY = "h1-02-02-c3";
const CYCLE = "h1-02-04-c1";
const ROOT_MUL = "m3-01-03-c1";
const ABS = "m1-02-02-c3";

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
    [value(m, n - 1), "지수를 하나 적게 곱했다."],
    [value(m, n + 1), "지수를 하나 많게 곱했다."],
  ];
  return distinct(right, list);
}
const powerOfRoot = spec({
  key: "power-of-a-root-of-negative",
  format: "객관식",
  difficulty: "심화하",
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
    const iv = ["1", "i", "-1", "-i"][u];
    return {
      branch: u === 1 ? "값의 허수부분이 양수" : "값의 허수부분이 음수",
      slots: [-m, n],
      answer: `$${value(m, n)}$`,
      steps: [
        `$\\sqrt{-${m}}=\\sqrt{${m}}i$이므로 $(\\sqrt{-${m}})^{${n}}=(\\sqrt{${m}})^{${n}}\\times i^{${n}}$이다.`,
        `$(\\sqrt{${m}})^{${n}}=(\\sqrt{${m}})^{${n - 1}}\\times \\sqrt{${m}}=${n === 3 ? "" : `${m}^{${(n - 1) / 2}}\\sqrt{${m}}=`}${surd([K, m])}$이다.`,
        `$${n}=4\\times ${Math.floor(n / 4)}+${u}$이므로 $i^{${n}}=${iv}$이다.`,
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
      steps: [
        `자연수 $k$에 대하여 $T_k=\\sqrt{k-${a}}\\sqrt{${a}-k}$라 하면 $S=T_1+T_2+\\cdots+T_{${N}}$이다. $k=${a}$이면 $T_k=0$이다.`,
        [
          `$k$가 $${a}$보다 작으면 $k-${a}$가 음수이므로 $\\sqrt{k-${a}}=\\sqrt{${a}-k}i$이고, $T_k=(\\sqrt{${a}-k})^2i=(${a}-k)i$이다. 예를 들어 $T_{1}=${a - 1}i$이다.`,
          `$k$가 $${a}$보다 작을 때 음수인 근호를 바르게 찾았다.`,
          `$${a}-k=t$로 놓으면 $t$가 양수이므로 $\\sqrt{-t}\\sqrt{t}=\\sqrt{t}i\\times \\sqrt{t}=ti$로 구해도 된다.`,
          `$k$가 $${a}$보다 작을 때 $T_k=-(${a}-k)$로 보았다.`,
        ],
        [
          `$k$가 $${a}$보다 크면 $${a}-k$가 음수이므로 $\\sqrt{${a}-k}=\\sqrt{k-${a}}i$이고, $T_k=(\\sqrt{k-${a}})^2i=(k-${a})i$이다. 예를 들어 $T_{${N}}=${N - a}i$이다.`,
          `$k$가 $${a}$보다 클 때 음수인 근호를 바르게 찾았다.`,
          `$k-${a}=t$로 놓으면 $t$가 양수이므로 $\\sqrt{t}\\sqrt{-t}=\\sqrt{t}\\times \\sqrt{t}i=ti$로 구해도 된다.`,
          `$k$가 $${a}$보다 클 때 $T_k=-(k-${a})i$로 보았다.`,
        ],
        `따라서 모든 $k$에 대하여 $T_k=|k-${a}|i$이다.`,
        [
          `$k$가 $1$부터 $${a - 1}$까지일 때 $|k-${a}|$의 합은 $1+2+\\cdots+${a - 1}=${low}$이고, $k$가 $${a + 1}$부터 $${N}$까지일 때의 합은 $1+2+\\cdots+${N - a}=${high}$이다.`,
          `두 범위 가운데 한 범위의 합을 바르게 구했다.`,
          `$|k-${a}|$의 값을 차례로 늘어놓아 더해도 된다.`,
          `한 범위의 합만 더했다.`,
        ],
        `그러므로 $S=(${low}+${high})i=${v}i$이다.`,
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
    return res(
      plus(low, high),
      eq("T_{1}", T(1)),
      eq(`T_{${int(N)}}`, T(int(N))),
      [int(im(low)), int(im(high))],
    );
  },
});

export const x205Extra: readonly HighSpec[] = [
  powerOfRoot,
  oppositeRootProducts,
];
