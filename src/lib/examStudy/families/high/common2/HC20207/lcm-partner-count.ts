/**
 * HC20207 H1 — Aₖ 를 k 의 배수의 집합이라 할 때 Aₐ∩Aₙ=A_L 을 만족시키는 자연수 n 의 개수 · 합(심화하 단답형 · 묶음 G — 검토 HC20207a 나-6 으로 M 에서 옮김).
 * Aₐ∩Aₙ 은 a 와 n 의 최소공배수의 배수의 집합이므로 조건은 «a 와 n 의 최소공배수가 L». 소인수마다 지수로 나눈다:
 * a 의 지수가 L 보다 작은 소인수는 n 이 L 의 지수를 꼭 가지고(고정), 같은 소인수는 n 의 지수가 0 ~ 그 지수(자유)이다.
 *
 * 고정 · 자유 소인수가 하나 이상씩이다(두 판단이 모두 든다). 같은 문항: 개수는 지수의 꼴(소인수마다 (L 의 지수, a 의 지수))이
 * 같은 것 · 합은 (a, L) 이 같은 것.
 * 흔한 잘못(곱이 L 이라 보아 n=L/a 하나 · L 의 약수 전부 · 자유 소인수도 L 의 지수로 고정)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import {
  divisors,
  factor,
  factorTex,
  lcm,
  listMath,
  sum,
  sumTex,
} from "./sets";

/** [a, L, 꼴(0 개수 · 1 합)] */
type A = [number, number, number];
/** 소인수마다 [소수, L 의 지수, a 의 지수] */
const primes = (a: number, L: number) =>
  factor(L).map(([p, e]) => {
    let f = 0;
    while (a % p ** (f + 1) === 0) f += 1;
    return [p, e, f] as [number, number, number];
  });
/** 조건을 만족시키는 n 을 정의대로 모두 찾는다(만드는 쪽의 셈 — 검산기는 따로 센다) */
const partners = (a: number, L: number) =>
  divisors(L).filter((n) => lcm(a, n) === L);
const of = (xs: readonly number[], form: number) =>
  form ? sum(xs) : xs.length;
const ASK = ["개수를", "합을"];

export const lcmPartnerCount = spec<A>({
  key: "lcm-partner-count",
  format: "단답형",
  difficulty: "심화하",
  title: "배수의 집합의 교집합이 주어질 때 다른 수",
  ability: "reasoning",
  plan: "교집합을 최소공배수의 배수의 집합으로 바꾸어 «최소공배수가 L» 로 읽고, 소인수마다 a 의 지수와 L 의 지수를 견주어 n 의 지수가 정해지는지 자유인지 나눈다.",
  why: "a 의 지수가 L 보다 작은 소인수는 n 이 채워야 하고, 이미 같은 소인수는 n 의 지수가 그 이하면 된다 — 곱이 L 인 것만 보면 경우를 빠뜨린다.",
  concepts: [2, 4],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "G",
  prompt: ASK.map(
    (w) =>
      `자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $A_{@}\\cap A_{n}=A_{@}$인 모든 자연수 $n$의 ${w} 구하시오.`,
  ),
  args: [],
  more: {
    domain: "L 은 12 ~ 360, a 는 L 의 1 과 L 이 아닌 약수",
    when: "고정 · 자유 소인수가 하나 이상씩 · n 이 셋 이상 · 흔한 잘못의 값이 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "개수 / 합",
    load: "L 의 약수 스물넷 이하",
    each: () => {
      const out: A[] = [];
      for (let L = 12; L <= 360; L += 1)
        for (const a of divisors(L))
          if (a > 1 && a < L) for (const f of [0, 1]) out.push([a, L, f]);
      const h = ([a, L, f]: A) => (a * 7 + L * 11 + f * 5) % 23;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (a, L, form) => {
      if (divisors(L).length > 24) return "약수가 많음";
      const ps = primes(a, L);
      if (!ps.some(([, e, f]) => f < e) || !ps.some(([, e, f]) => f === e))
        return "고정 · 자유가 다 들지 않음";
      const ns = partners(a, L);
      if (ns.length < 3) return "n 이 적음";
      const v = of(ns, form);
      const slip = [
        of([L / a], form),
        of(divisors(L), form),
        of([L], form),
        of(
          divisors(L).filter((n) => n % (L / a) === 0),
          form,
        ),
      ];
      if (slip.includes(v)) return "잘못해도 같음";
      if (
        [
          of(partners(a + 1, L), form),
          L + 1 > 0 ? of(partners(a, L + 1), form) : v,
        ].includes(v)
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (a, L, form) =>
      form
        ? `1:${a}:${L}`
        : `0:${primes(a, L)
            .map(([, e, f]) => `${e}${f}`)
            .sort()
            .join("|")}`,
    same: (a, L, form) => [
      `H1n:${L}:${primes(a, L)
        .filter(([, e, f]) => f < e)
        .map(([p]) => p)
        .join(",")}`,
      form
        ? `H1:1:${a}:${L}`
        : `H1:0:${primes(a, L)
            .map(([, e, f]) => `${e}${f}`)
            .sort()
            .join("|")}`,
    ],
    // 묶음 G 의 바탕(교집합 → 최소공배수)만 하고 소인수마다 나누지 않은 풀이: 곱이 L 이라 보아 n=L/a 하나
    drop: (a, L, form) => `$${of([L / a], form)}$`,
  },
  make(a, L, form) {
    const ps = primes(a, L);
    const ns = partners(a, L);
    const fixed = ps.filter(([, e, f]) => f < e);
    const free = ps.filter(([, e, f]) => f === e);
    const pow = (p: number, e: number) => (e === 1 ? `${p}` : `${p}^{${e}}`);
    const base = fixed.reduce((s, [p, e]) => s * p ** e, 1);
    return {
      branch: ["개수", "합"][form],
      form,
      slots: [a, L],
      answer: `$${of(ns, form)}$`,
      steps: [
        `$A_{${a}}\\cap A_{n}$은 $${a}$와 $n$의 공배수의 집합이고, 공배수는 최소공배수의 배수이므로 조건은 $${a}$와 $n$의 최소공배수가 $${L}$인 것이다.`,
        `$${a}=${factorTex(a)}$, $${L}=${factorTex(L)}$이므로 $n$은 $${L}$의 양의 약수이다.`,
        `$${fixed.map(([p]) => p).join("$, $")}$의 지수는 $${a}$가 $${L}$보다 작으므로 $n$이 ${fixed.map(([p, e]) => `$${pow(p, e)}$`).join(", ")}을 꼭 가져야 한다. $${free.map(([p]) => p).join("$, $")}$의 지수는 $${a}$가 이미 $${L}$과 같으므로 $n$의 지수는 그 이하이면 된다.`,
        `따라서 $n$은 $${free.reduce((s, [p, e]) => s * p ** e, 1)}$의 양의 약수에 $${base}$를 곱한 수이고, ${listMath(ns)}이다.`,
        form
          ? `모든 $n$의 합은 $${sumTex(ns)}=${sum(ns)}$이다.`
          : `$n$의 개수는 $${ns.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, L] = slots.map(int);
    need(a >= 1 && L >= 1 && L <= 5000);
    // n 을 1 부터 올리며 a 와 n 의 가장 작은 공배수를 직접 찾는다(최소공배수는 L 보다 클 수 없으므로 n ≤ L)
    const ns: number[] = [];
    for (let n = 1; n <= L; n += 1) {
      let c = Math.max(a, n);
      while (c % a || c % n) c += 1;
      if (c === L) ns.push(n);
    }
    return res(form ? ns.reduce((s, x) => s + x, 0) : ns.length);
  },
});
