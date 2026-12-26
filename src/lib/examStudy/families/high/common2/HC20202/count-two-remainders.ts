/**
 * HC20202 A5 — N 이하의 자연수 가운데 a 로 나눈 나머지와 b 로 나눈 나머지가 모두 r 인 수의 집합의 원소의 개수(응용 단답형).
 *
 * x − r 이 a 와 b 의 공배수, 곧 최소공배수 L 의 배수이므로 x = Lk + r 이다. 흔한 오류 «a·b 의 배수로 셈»은 a, b 가
 * 최대공약수가 1 이 아닐 때 다른 개수가 되고, «k = 0 인 x = r 을 빠뜨림»은 r 이 0 이 아닐 때 다른 개수가 된다 — 고른 조건마다
 * 둘 가운데 하나 이상이 다른 답이다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { gcd } from "../sets/core";
import { DIVISORS } from "./pre";

/** [a, b, r, N] */
type A = [number, number, number, number];
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
export function rosterA5(a: number, b: number, r: number, N: number) {
  return range(1, N).filter((x) => x % a === r && x % b === r);
}

/** 나누어떨어지면 정수로 쓴다 */
const frac = (n: number, d: number) =>
  n % d === 0 ? `${n / d}` : `\\dfrac{${n}}{${d}}`;
/** k 의 값: 넷 이하면 늘어놓고, 그보다 많으면 줄임표로 */
const ks = (from: number, to: number) =>
  to - from < 4
    ? Array.from({ length: to - from + 1 }, (_, i) => from + i).join(", ")
    : `${from}, ${from + 1}, \\cdots, ${to}`;
export const countTwoRemainders = spec<A>({
  key: "count-two-remainders",
  format: "단답형",
  difficulty: "응용",
  title: "두 수로 나눈 나머지가 같은 수의 집합의 원소의 개수",
  ability: "problem_solving",
  plan: "x − r 이 두 수의 공배수임을 보고, 최소공배수의 배수에 r 을 더한 꼴로 원소를 나타내어 센다.",
  why: "두 나머지 조건을 «최소공배수의 배수 + r» 하나로 바꾸고, 범위의 끝과 x=r 인 경우를 확인해야 한다.",
  concepts: [3],
  pre: [DIVISORS],
  prompt:
    "$@$ 이하의 자연수 가운데 $@$로 나눈 나머지와 $@$로 나눈 나머지가 모두 $@$인 수의 집합을 $A$라 할 때, $n(A)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "a, b 는 3 ~ 15(최대공약수가 1 인 짝 · 아닌 짝) · r 은 0 ~ min(a, b)−1 · N 은 100 ~ 300",
    when: "«a·b 의 배수로 셈» · «x=r 을 빠뜨림» 가운데 하나 이상이 다른 개수다. 원소는 셋 이상 열둘 이하.",
    branch:
      "나머지가 0 / 나머지가 0 이 아니고 최대공약수가 1 / 나머지가 0 이 아니고 최대공약수가 1 이 아님",
    load: "원소 열두 개 이하",
    each: () => {
      const out: A[] = [];
      for (const N of [100, 200, 150, 300, 250])
        for (const r of [1, 0, 3, 2, 5])
          for (let a = 3; a <= 15; a += 1)
            for (let b = a + 1; b <= 15; b += 1) out.push([a, b, r, N]);
      return out;
    },
    test: (a, b, r, N) => {
      const xs = rosterA5(a, b, r, N);
      const ab = range(1, N).filter((x) => x % (a * b) === r).length;
      const noR = r > 0 ? xs.length - 1 : xs.length;
      return (
        (xs.length < 3 && "원소가 적음") ||
        (xs.length > 12 && "원소가 많음") ||
        (r >= Math.min(a, b) && "나머지가 큼") ||
        (b % a === 0 && "한 조건이 다른 조건에 들어 있음") ||
        ([a, b, r, N].includes(xs.length) && "답이 발문에 있음") ||
        (ab === xs.length && noR === xs.length && "오류가 다른 답이 되지 않음")
      );
    },
    count: 10,
    // 최소공배수와 나머지가 0 인지가 같으면 같은 꼴
    twin: (a, b, r) => `${lcm(a, b)},${r > 0}`,
  },
  make(a, b, r, N) {
    const L = lcm(a, b);
    const xs = rosterA5(a, b, r, N);
    const k0 = r === 0 ? 1 : 0;
    const K = k0 + xs.length - 1;
    const gcdLine =
      gcd(a, b) === 1
        ? `$${a}$와 $${b}$의 최대공약수는 $1$이므로 최소공배수는 $${a}\\times ${b}=${L}$이다.`
        : `$${a}$와 $${b}$의 최소공배수는 $${L}$이다($${a}\\times ${b}=${a * b}$의 배수만 세면 빠지는 수가 생긴다).`;
    return {
      branch:
        r === 0
          ? "나머지가 0"
          : gcd(a, b) === 1
            ? "나머지가 0 이 아니고 최대공약수가 1"
            : "나머지가 0 이 아니고 최대공약수가 1 이 아님",
      slots: [N, a, b, r],
      answer: `$${xs.length}$`,
      steps: [
        r === 0
          ? `$x$가 $${a}$로도 $${b}$로도 나누어떨어지면 $x$는 $${a}$와 $${b}$의 공배수, 곧 최소공배수의 배수이다.`
          : `$x$를 $${a}$로 나눈 나머지와 $${b}$로 나눈 나머지가 모두 $${r}$이면 $x-${r}$은 $${a}$와 $${b}$의 공배수, 곧 최소공배수의 배수이다.`,
        gcdLine,
        // 재검토 HC20202a 붙임 1(91 · 93 · 94 · 95): 나누어떨어지는 분수는 정수로, 줄임표에 들어갈 수가 없으면 늘어놓는다
        r === 0
          ? `따라서 $x=${L}k$($k$는 자연수)이고, $${L}k\\le ${N}$에서 $k\\le ${frac(N, L)}$이므로 $k=${ks(1, K)}$이다.`
          : `따라서 $x=${L}k+${r}$($k$는 $0$ 이상의 정수)이고, $k=0$일 때의 $x=${r}$도 원소이다. $${L}k+${r}\\le ${N}$에서 $k\\le ${frac(N - r, L)}$이므로 $k=${ks(0, K)}$이다.`,
        `가장 큰 원소는 $${L}\\times ${K}${r ? `+${r}` : ""}=${xs.at(-1)}$이므로 $n(A)=${xs.length}$이다.`,
      ],
    };
  },
  check(slots) {
    const [N, a, b, r] = slots.map(int) as [number, number, number, number];
    need(a > 1 && b > 1 && r >= 0 && r < Math.min(a, b) && N > Math.max(a, b));
    const xs = range(1, N).filter((x) => x % a === r && x % b === r);
    need(xs.length >= 3);
    // 최소공배수(원소의 간격) · 가장 큰 원소 · 범위의 끝 N 이 해설에 그대로 있어야 한다
    return res(xs.length, [xs[1]! - xs[0]!], [xs.at(-1)!], [N], [xs.length]);
  },
});
