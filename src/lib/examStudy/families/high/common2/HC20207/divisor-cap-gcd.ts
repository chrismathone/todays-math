/**
 * HC20207 B2 — Bₖ 를 k 의 약수의 집합이라 할 때 Bₘ∩Bₙ 의 모든 원소의 합 · 원소의 개수(기본 단답형 · 묶음 D).
 * 두 수의 공약수는 최대공약수의 약수이므로 Bₘ∩Bₙ=B_g(g 는 최대공약수)이다.
 *
 * 어느 하나가 다른 하나의 약수가 아니다(작은 수가 답이 되지 않게). 같은 문항: 묻는 것 · 최대공약수가 같은 것
 * (최대공약수가 같으면 교집합이 같다) · 두 수를 맞바꾼 것.
 * 흔한 잘못(최소공배수의 약수 · 작은 수의 약수)은 늘 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { GCD, GCD_DIVISORS } from "./pre";
import {
  divisors,
  factorTex,
  gcd,
  lcm,
  listMath,
  rosterTex,
  sum,
  sumTex,
} from "./sets";

/** [m, n, 꼴(0 합 · 1 개수)] */
type A = [number, number, number];
const value = (m: number, n: number, form: number) => {
  const d = divisors(gcd(m, n));
  return form ? d.length : sum(d);
};
const ASK = ["모든 원소의 합을", "원소의 개수를"];

export const divisorCapGcd = spec<A>({
  key: "divisor-cap-gcd",
  format: "단답형",
  difficulty: "기본",
  title: "약수의 집합의 교집합",
  ability: "calculation",
  plan: "두 수를 소인수분해해 최대공약수를 구하고, 교집합이 최대공약수의 약수의 집합임을 써서 원소를 늘어놓는다.",
  why: "Bₘ∩Bₙ 은 두 수의 공약수의 집합이고, 공약수는 최대공약수의 약수이다 — 최소공배수의 약수가 아니다.",
  concepts: [1, 3],
  pre: [GCD, GCD_DIVISORS],
  bundle: "D",
  prompt: ASK.map(
    (a) =>
      `자연수 $k$의 양의 약수 전체의 집합을 $B_{k}$라 하자. 집합 $B_{@}\\cap B_{@}$의 ${a} 구하시오.`,
  ),
  args: [],
  more: {
    domain: "m < n ≤ 120, 최대공약수 6 이상이고 약수가 넷 이상",
    when: "어느 하나가 다른 하나의 약수가 아니다 · 최소공배수의 약수 · 작은 수의 약수로 구한 값이 정답과 다르다.",
    branch: "합 / 개수",
    load: "약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 12; m <= 90; m += 1)
        for (let n = m + 1; n <= 120; n += 1)
          for (const f of [0, 1]) out.push([m, n, f]);
      const key = ([m, n]: A) => (m * 5 + n * 7) % 13;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (m, n, form) => {
      const g = gcd(m, n);
      if (n % m === 0) return "한쪽이 다른 쪽의 약수";
      if (g < 6 || divisors(g).length < 4) return "최대공약수가 작음";
      if (divisors(m).length > 12 || divisors(n).length > 12)
        return "약수가 많음";
      const v = value(m, n, form);
      const slip = [divisors(lcm(m, n)), divisors(m)].map((d) =>
        form ? d.length : sum(d),
      );
      if (slip.includes(v)) return "잘못해도 같음";
      return false;
    },
    count: 10,
    twin: (m, n, form) => `${form}:${gcd(m, n)}`,
    // 같은 두 수를 합과 개수로 한 번씩 묻지 않는다(검토 HC20207a 가-1 · 26 과 35, 27 과 28)
    same: (m, n, form) => [`B2:${form}:${gcd(m, n)}`, `B2p:${m}:${n}`],
    drop: (m, n, form) =>
      form ? divisors(lcm(m, n)).length : sum(divisors(lcm(m, n))),
  },
  make(m, n, form) {
    const g = gcd(m, n);
    const d = divisors(g);
    return {
      branch: ["합", "개수"][form],
      form,
      slots: [m, n],
      answer: `$${value(m, n, form)}$`,
      steps: [
        `$B_{${m}}\\cap B_{${n}}$은 $${m}$의 양의 약수이면서 $${n}$의 양의 약수인 수, 곧 $${m}$과 $${n}$의 공약수의 집합이다.`,
        `$${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 최대공약수는 $${factorTex(g)}=${g}$이다.`,
        `두 수의 공약수는 최대공약수의 양의 약수이므로 $B_{${m}}\\cap B_{${n}}=B_{${g}}=${rosterTex(d)}$이다.`,
        form
          ? `따라서 원소는 ${listMath(d)}이고 원소의 개수는 $${d.length}$이다.`
          : `따라서 모든 원소의 합은 $${sumTex(d)}=${sum(d)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, n] = slots.map(int);
    need(m >= 2 && n >= 2);
    // 두 수를 모두 나누는 수를 하나씩 찾는다
    const both: number[] = [];
    for (let x = 1; x <= Math.min(m, n); x += 1)
      if (m % x === 0 && n % x === 0) both.push(x);
    return res(form ? both.length : both.reduce((a, b) => a + b, 0));
  },
});
