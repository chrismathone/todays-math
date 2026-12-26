/**
 * HC20207 A1 — Aₖ 를 k 의 배수의 집합이라 할 때 Aₘ∩Aₙ⊂Aₖ 를 만족시키는 자연수 k 의 개수 · 합(응용 단답형 · 묶음 M).
 * Aₘ∩Aₙ=A_L(L 은 최소공배수)이고, A_L⊂Aₖ 이려면 L 이 k 의 배수, 곧 k 는 L 의 약수이다.
 *
 * 두 수는 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다(곱과 최소공배수가 다르게). 같은 문항: 두 수를 맞바꾼 것 ·
 * 상수배한 것(두 수를 최대공약수로 나눈 짝이 같은 것) · 최소공배수가 같은 것(k 의 집합이 같다) — 묻는 것이 달라도 하나.
 * 흔한 잘못(곱의 약수 · 최대공약수의 약수 — 포함을 거꾸로 보아 «둘 다의 약수»로)은 늘 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import { divisors, factorTex, gcd, lcm, listMath, sum, sumTex } from "./sets";

/** [m, n, 꼴(0 개수 · 1 합)] */
type A = [number, number, number];
const value = (m: number, n: number, form: number) => {
  const d = divisors(lcm(m, n));
  return form ? sum(d) : d.length;
};
const ASK = ["개수를", "합을"];
const key = (m: number, n: number) => {
  const g = gcd(m, n);
  return [m / g, n / g].sort((a, b) => a - b).join(":");
};

export const capSubsetCount = spec<A>({
  key: "cap-subset-count",
  format: "단답형",
  difficulty: "응용",
  title: "배수의 집합의 교집합을 포함하는 배수의 집합",
  ability: "understanding",
  plan: "두 배수의 집합의 교집합을 최소공배수의 배수의 집합으로 바꾸고, 그 집합이 Aₖ 에 포함될 조건을 «최소공배수가 k 의 배수»로 읽어 최소공배수의 약수를 센다.",
  why: "A_L⊂Aₖ 는 L 의 배수가 모두 k 의 배수라는 뜻이라 k 는 L 의 약수이다 — 포함을 거꾸로 보면 k 를 L 의 배수로 보거나 공약수로 센다.",
  concepts: [2, 4],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "M",
  prompt: ASK.map(
    (a) =>
      `자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $A_{@}\\cap A_{@}\\subset A_{k}$를 만족시키는 모든 자연수 $k$의 ${a} 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "m · n 은 4 ~ 30, 최대공약수가 1 보다 크고 어느 하나가 다른 하나의 배수가 아니다",
    when: "최소공배수 60 이하 · 약수 열둘 이하. 곱의 약수 · 최대공약수의 약수로 구한 값이 정답과 다르다. 수 하나를 바꾸면 값이 달라진다.",
    branch: "개수 / 합",
    load: "최소공배수의 약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 4; m <= 30; m += 1)
        for (let n = 4; n <= 30; n += 1)
          if (m !== n) for (const f of [0, 1]) out.push([m, n, f]);
      const h = ([m, n, f]: A) => (m * 13 + n * 7 + f * 5) % 19;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (m, n, form) => {
      const g = gcd(m, n);
      if (g === 1) return "서로소";
      if (m % n === 0 || n % m === 0) return "한쪽이 다른 쪽의 배수";
      const L = lcm(m, n);
      if (L > 60 || divisors(L).length > 12) return "최소공배수가 큼";
      const v = value(m, n, form);
      const slip = [divisors(m * n), divisors(g)].map((d) =>
        form ? sum(d) : d.length,
      );
      if (slip.includes(v)) return "잘못해도 같음";
      if ([value(m + 1, n, form), value(m, n + 1, form)].includes(v))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (m, n, form) => `${form}:${key(m, n)}`,
    same: (m, n) => [`A1:${key(m, n)}`, `A1L:${lcm(m, n)}`],
    drop: (m, n, form) => {
      // 묶음 M 의 바탕(교집합 → 최소공배수)만 하고 포함을 거꾸로 본 풀이: 공약수(최대공약수의 약수)로 센다
      const d = divisors(gcd(m, n));
      return `$${form ? sum(d) : d.length}$`;
    },
  },
  make(m, n, form) {
    const L = lcm(m, n);
    const d = divisors(L);
    return {
      branch: ["개수", "합"][form],
      form,
      slots: [m, n],
      answer: `$${value(m, n, form)}$`,
      steps: [
        `$${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 $${m}$과 $${n}$의 최소공배수는 $${factorTex(L)}=${L}$이다.`,
        `두 수의 공배수는 최소공배수의 배수이므로 $A_{${m}}\\cap A_{${n}}=A_{${L}}$이다.`,
        `$A_{${L}}\\subset A_{k}$이려면 $${L}$의 배수가 모두 $k$의 배수여야 하므로 $${L}$이 $k$의 배수, 곧 $k$는 $${L}$의 양의 약수이다.`,
        `$${L}$의 양의 약수는 ${listMath(d)}이다.`,
        form
          ? `따라서 모든 $k$의 합은 $${sumTex(d)}=${sum(d)}$이다.`
          : `따라서 $k$의 개수는 $${d.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, n] = slots.map(int);
    need(m >= 2 && n >= 2 && m <= 100 && n <= 100);
    // 두 수의 가장 작은 공배수를 하나씩 찾아 올라가고, 그 수를 나누는 k 를 센다
    let c = Math.max(m, n);
    while (c % m || c % n) c += 1;
    const ks: number[] = [];
    for (let k = 1; k <= c; k += 1) if (c % k === 0) ks.push(k);
    return res(form ? ks.reduce((a, b) => a + b, 0) : ks.length, [c]);
  },
});
