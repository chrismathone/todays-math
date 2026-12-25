/**
 * HC20207 H2 — Bₖ 를 k 의 약수의 집합이라 할 때 Bₐ∩Bₙ=B_g 이고 N 이하인 자연수 n 의 개수 · 합(심화하 단답형 · 묶음 G — 검토 HC20207a 나-6 으로 D 에서 옮김).
 * Bₐ∩Bₙ 은 a 와 n 의 공약수의 집합, 곧 최대공약수의 약수의 집합이므로 조건은 «a 와 n 의 최대공약수가 g».
 * n=g×t 로 두면 t 는 a/g 와 서로소여야 한다(공통인 소인수가 있으면 최대공약수가 g 보다 커진다).
 *
 * a/g 의 소인수가 둘 이상이다(지우는 배수가 두 갈래). 같은 문항: (a, g) 가 같은 것(N 만 다른 것) — 묻는 것이 달라도 하나.
 * 흔한 잘못(g 의 배수 전부 · a/g 의 배수만 지움 · a 의 배수만 지움)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { GCD, GCD_DIVISORS } from "./pre";
import {
  divisors,
  factor,
  factorTex,
  gcd,
  listMath,
  multiplesUpTo,
  span,
  sum,
  sumTex,
} from "./sets";

/** [a, g, N, 꼴(0 개수 · 1 합)] */
type A = [number, number, number, number];
const of = (xs: readonly number[], form: number) =>
  form ? sum(xs) : xs.length;
const partners = (a: number, g: number, N: number) =>
  multiplesUpTo(g, N).filter((n) => gcd(a, n) === g);
const ASK = ["개수를", "합을"];

export const gcdPartnerCount = spec<A>({
  key: "gcd-partner-count",
  format: "단답형",
  difficulty: "심화하",
  title: "약수의 집합의 교집합이 주어질 때 다른 수",
  ability: "reasoning",
  plan: "교집합을 최대공약수의 약수의 집합으로 바꾸어 «최대공약수가 g» 로 읽고, n=g×t 에서 t 가 a/g 의 소인수를 갖지 않는 것만 남긴다.",
  why: "n 이 g 의 배수이기만 하면 최대공약수가 g 보다 커질 수 있다 — a/g 의 소인수를 하나라도 더 가지면 빠진다.",
  concepts: [1, 3],
  pre: [GCD, GCD_DIVISORS],
  bundle: "G",
  prompt: ASK.map(
    (w) =>
      `자연수 $k$의 양의 약수 전체의 집합을 $B_{k}$라 하자. $B_{@}\\cap B_{n}=B_{@}$인 $@$ 이하의 모든 자연수 $n$의 ${w} 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "a 는 12 ~ 90, g 는 a 의 1 과 a 가 아닌 약수이고 a/g 의 소인수가 둘 이상, N 은 30 ~ 100",
    when: "n 이 셋 ~ 열 · 흔한 잘못의 값이 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "개수 / 합",
    load: "g 의 배수 스물 이하",
    each: () => {
      const out: A[] = [];
      for (let a = 12; a <= 90; a += 1)
        for (const g of divisors(a))
          if (g > 1 && g < a)
            for (let N = 30; N <= 100; N += 1)
              for (const f of [0, 1]) out.push([a, g, N, f]);
      const h = ([a, g, N, f]: A) => (a * 7 + g * 11 + N * 5 + f * 3) % 29;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (a, g, N, form) => {
      if (factor(a / g).length < 2) return "a/g 의 소인수가 하나";
      if (Math.floor(N / g) > 20) return "g 의 배수가 많음";
      const ns = partners(a, g, N);
      if (ns.length < 3 || ns.length > 10) return "n 의 수";
      const v = of(ns, form);
      const M = multiplesUpTo(g, N);
      const slip = [
        of(M, form),
        of(
          M.filter((n) => (n / g) % (a / g) !== 0),
          form,
        ),
        of(
          M.filter((n) => n % a !== 0),
          form,
        ),
      ];
      if (slip.includes(v)) return "잘못해도 같음";
      const near = [
        partners(a + 1, g, N),
        partners(a, g + 1, N),
        partners(a, g, N + 1),
      ].map((x) => of(x, form));
      if (near.includes(v)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (a, g) => `${a}:${g}`,
    same: (a, g) => [`H2:${a}:${g}`],
    // 묶음 G 의 바탕(교집합 → 최대공약수)만 하고 서로소를 가리지 않은 답: g 의 배수 전부
    drop: (a, g, N, form) => `$${of(multiplesUpTo(g, N), form)}$`,
  },
  make(a, g, N, form) {
    const q = a / g;
    const ps = factor(q).map(([p]) => p);
    const ns = partners(a, g, N);
    const ts = span(1, Math.floor(N / g));
    return {
      branch: ["개수", "합"][form],
      form,
      slots: [a, g, N],
      answer: `$${of(ns, form)}$`,
      steps: [
        `$B_{${a}}\\cap B_{n}$은 $${a}$와 $n$의 공약수의 집합이고, 공약수는 최대공약수의 양의 약수이므로 조건은 $${a}$와 $n$의 최대공약수가 $${g}$인 것이다.`,
        `$n=${g}\\times t$로 두면 $${a}=${g}\\times ${q}$이고 $${q}=${factorTex(q)}$이므로, $t$가 ${ps.map((p) => `$${p}$`).join(", ")} 가운데 하나라도 양의 약수로 가지면 최대공약수가 $${g}$보다 커진다.`,
        `$n\\le ${N}$이므로 $t$는 $${ts.length}$ 이하의 자연수이고, 이 가운데 ${ps.map((p) => `$${p}$`).join(", ")}의 배수가 아닌 $t$는 ${listMath(ns.map((n) => n / g))}이다.`,
        `따라서 $n$은 ${listMath(ns)}이다.`,
        form
          ? `모든 $n$의 합은 $${sumTex(ns)}=${sum(ns)}$이다.`
          : `$n$의 개수는 $${ns.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, g, N] = slots.map(int);
    need(a >= 1 && g >= 1 && N >= 1 && N <= 2000 && a <= 2000);
    // n 마다 a 와 n 을 모두 나누는 가장 큰 수를 위에서부터 찾는다
    const ns: number[] = [];
    for (let n = 1; n <= N; n += 1) {
      let d = Math.min(a, n);
      while (a % d || n % d) d -= 1;
      if (d === g) ns.push(n);
    }
    return res(form ? ns.reduce((s, x) => s + x, 0) : ns.length);
  },
});
