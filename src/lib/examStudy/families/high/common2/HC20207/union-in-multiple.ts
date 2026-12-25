/**
 * HC20207 A2 — Aₖ 를 k 의 배수의 집합이라 할 때 Aₘ∪Aₙ⊂Aₖ 를 만족시키는 자연수 k 의 합 · 개수(응용 단답형 · 묶음 U).
 * 합집합이 Aₖ 에 포함되려면 Aₘ⊂Aₖ 이고 Aₙ⊂Aₖ, 곧 m 과 n 이 모두 k 의 배수이다 — k 는 두 수의 공약수, 최대공약수의 약수이다.
 *
 * 두 수는 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다. 같은 문항: 최대공약수가 같은 것(k 의 집합이 같다) — B2 의
 * 열쇠(`B2:꼴:최대공약수`)도 함께 차지해 B2 와 같은 최대공약수를 쓰지 않는다(답이 B2 와 같은 수가 된다).
 * 흔한 잘못(최소공배수의 약수 · 한 수의 약수만)은 늘 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { GCD, GCD_DIVISORS } from "./pre";
import { divisors, factorTex, gcd, lcm, listMath, sum, sumTex } from "./sets";

/** [m, n, 꼴(0 합 · 1 개수)] */
type A = [number, number, number];
const value = (m: number, n: number, form: number) => {
  const d = divisors(gcd(m, n));
  return form ? d.length : sum(d);
};
const ASK = ["합을", "개수를"];

export const unionInMultiple = spec<A>({
  key: "union-in-multiple",
  format: "단답형",
  difficulty: "응용",
  title: "배수의 집합의 합집합을 포함하는 배수의 집합",
  ability: "understanding",
  plan: "합집합이 Aₖ 에 포함될 조건을 두 집합이 각각 포함될 조건으로 나누고, 각각을 «m 이 k 의 배수»로 읽어 두 수의 공약수, 곧 최대공약수의 약수를 구한다.",
  why: "Aₘ∪Aₙ⊂Aₖ 는 Aₘ⊂Aₖ 와 Aₙ⊂Aₖ 가 함께 성립하는 것이다 — 교집합처럼 최소공배수로 바꾸면 틀린다.",
  concepts: [4],
  pre: [GCD, GCD_DIVISORS],
  bundle: "U",
  prompt: ASK.map(
    (a) =>
      `자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $A_{@}\\cup A_{@}\\subset A_{k}$를 만족시키는 모든 자연수 $k$의 ${a} 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "m · n 은 6 ~ 60, 최대공약수가 4 이상이고 어느 하나가 다른 하나의 배수가 아니다",
    when: "최대공약수의 약수 셋 이상 · 열 이하. 최소공배수의 약수 · 한 수의 약수로 구한 값이 정답과 다르다. 수 하나를 바꾸면 값이 달라진다.",
    branch: "합 / 개수",
    load: "최대공약수의 약수 열 이하 · 두 수 60 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 6; m <= 60; m += 1)
        for (let n = 6; n <= 60; n += 1)
          if (m !== n) for (const f of [0, 1]) out.push([m, n, f]);
      const h = ([m, n, f]: A) => (m * 11 + n * 17 + f * 3) % 23;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (m, n, form) => {
      const g = gcd(m, n);
      if (g < 4) return "최대공약수가 작음";
      if (m % n === 0 || n % m === 0) return "한쪽이 다른 쪽의 배수";
      const d = divisors(g);
      if (d.length < 3 || d.length > 10) return "약수의 수";
      const v = value(m, n, form);
      const slip = [divisors(lcm(m, n)), divisors(m), divisors(n)].map((x) =>
        form ? x.length : sum(x),
      );
      if (slip.includes(v)) return "잘못해도 같음";
      if ([value(m + 1, n, form), value(m, n + 1, form)].includes(v))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (m, n) => `${gcd(m, n)}`,
    same: (m, n) => {
      const g = gcd(m, n);
      return [`A2:${g}`, `B2:0:${g}`, `B2:1:${g}`];
    },
    drop: (m, n, form) => {
      // 묶음 U 의 판단(합집합의 포함 → 두 포함)을 빼고 교집합처럼 최소공배수로 읽은 풀이
      const d = divisors(lcm(m, n));
      return `$${form ? d.length : sum(d)}$`;
    },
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
        `$A_{${m}}\\cup A_{${n}}\\subset A_{k}$이려면 $A_{${m}}\\subset A_{k}$이고 $A_{${n}}\\subset A_{k}$이어야 한다.`,
        `$A_{${m}}\\subset A_{k}$이려면 $${m}$의 배수가 모두 $k$의 배수여야 하므로 $${m}$이 $k$의 배수, 곧 $k$는 $${m}$의 양의 약수이다. 마찬가지로 $k$는 $${n}$의 양의 약수이다.`,
        `$${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 두 수의 최대공약수는 $${factorTex(g)}=${g}$이고, $k$는 두 수의 공약수, 곧 $${g}$의 양의 약수 ${listMath(d)}이다.`,
        form
          ? `따라서 $k$의 개수는 $${d.length}$이다.`
          : `따라서 모든 $k$의 합은 $${sumTex(d)}=${sum(d)}$이다.`,
        `구하는 값은 $${value(m, n, form)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, n] = slots.map(int);
    need(m >= 2 && n >= 2 && m <= 200 && n <= 200);
    // k 마다 m, n 이 모두 k 의 배수인지 본다
    const ks: number[] = [];
    for (let k = 1; k <= Math.min(m, n); k += 1)
      if (m % k === 0 && n % k === 0) ks.push(k);
    return res(form ? ks.length : ks.reduce((a, b) => a + b, 0), [
      ks[ks.length - 1]!,
    ]);
  },
});
