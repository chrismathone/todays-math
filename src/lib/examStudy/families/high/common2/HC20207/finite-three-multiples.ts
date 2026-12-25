/**
 * HC20207 A6 — U={1, …, N} 에서 세 배수의 집합의 연산에 드는 원소의 합(응용 단답형 · 묶음 F).
 * 식(셋): 0 (Aₘ∩Aₙ)−Aₚ · 1 (Aₘ−Aₙ)∩Aₚ · 2 Aₘ∩(Aₙ∪Aₚ). 교집합은 최소공배수의 배수의 집합으로 바꾸고, 차집합은 그 가운데
 * 빼는 수의 배수를 지운다. 2 는 (Aₘ∩Aₙ)∪(Aₘ∩Aₚ) 로 나눈다(앞 차시의 분배법칙).
 *
 * 교집합으로 묶는 짝은 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다(식 2 는 두 짝 모두 한쪽이 아니고 하나 이상이 서로소가 아니다).
 * 같은 문항: 세 수를 같은 수배한 것 · N 만 다른 것 · 식에서 맞바꾸어도 같은 두 수를 맞바꾼 것(0 의 m, n · 2 의 n, p).
 * 흔한 잘못(최소공배수 대신 곱 · 차집합의 방향 · 합집합을 교집합으로)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import {
  cap,
  cup,
  gcd,
  lcm,
  minus,
  multiplesUpTo,
  rosterTex,
  sum,
  sumTex,
} from "./sets";

/** [N, m, n, p, 식] */
type A = [number, number, number, number, number];
const EXPR = [
  "(A_{@}\\cap A_{@})-A_{@}",
  "(A_{@}-A_{@})\\cap A_{@}",
  "A_{@}\\cap(A_{@}\\cup A_{@})",
];
/** 식대로 집합을 정의에서 바로 구한다(곱 · 이웃 값 · 방향을 바꾼 셈에도 쓴다) */
function setOf(N: number, m: number, n: number, p: number, form: number) {
  const [am, an, ap] = [m, n, p].map((k) => multiplesUpTo(k, N));
  if (form === 0) return minus(cap(am, an), ap);
  if (form === 1) return cap(minus(am, an), ap);
  return cap(am, cup(an, ap));
}
const valueOf = (N: number, m: number, n: number, p: number, form: number) =>
  sum(setOf(N, m, n, p, form));
/** 최소공배수 대신 곱의 배수로 본 값 */
function productSlip(N: number, m: number, n: number, p: number, form: number) {
  const M = (k: number) => multiplesUpTo(k, N);
  if (form === 0) return sum(minus(M(m * n), M(p)));
  if (form === 1) return sum(minus(M(m * p), M(n)));
  return sum(cup(M(m * n), M(m * p)));
}
/** 차집합의 방향을 거꾸로(0 · 1) · 합집합을 교집합으로(2) 본 값 */
function turnSlip(N: number, m: number, n: number, p: number, form: number) {
  const [am, an, ap] = [m, n, p].map((k) => multiplesUpTo(k, N));
  if (form === 0) return sum(minus(ap, cap(am, an)));
  if (form === 1) return sum(cap(minus(an, am), ap));
  return sum(cap(am, cap(an, ap)));
}
/** 최소공배수를 실제로 구해야 하는 짝: 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다 */
const real = (a: number, b: number) =>
  gcd(a, b) > 1 && a % b !== 0 && b % a !== 0;
/** 어느 하나가 다른 하나의 배수(교집합이 한쪽 그대로) */
const plain = (a: number, b: number) => a % b === 0 || b % a === 0;
/**
 * 식을 정리해 남는 집합(범위를 뺀 배수 조건)이 열쇠다 — 차집합은 «L 의 배수에서 R(=L 과 빼는 수의 최소공배수)의 배수를 뺀 것»,
 * 합집합은 «L₁ 의 배수 ∪ L₂ 의 배수». 세 수를 같은 수배한 것은 둘째 열쇠(g 로 나눈 값)가 막는다. (Aₘ−Aₙ)∩Aₚ 와 (Aₘ∩Aₚ)−Aₙ, 그리고
 * (A₆−A₅)∩A₄ 와 (A₆−A₁₀)∩A₄ 처럼 식의 모양만 다른 짝이 한 열쇠가 된다(검토 HC20207a 가-1 · HC20207b 1).
 */
const keyOf = (
  m: number,
  n: number,
  p: number,
  form: number,
  scaled = false,
) => {
  const g = scaled ? gcd(gcd(m, n), p) : 1;
  if (form === 2) {
    const ls = [lcm(m, n), lcm(m, p)].map((x) => x / g).sort((x, y) => x - y);
    return `U:${ls.join(":")}`;
  }
  const [a, b, c] = form === 0 ? [m, n, p] : [m, p, n];
  const L = lcm(a, b);
  return `D:${L / g}:${lcm(L, c) / g}`;
};
const PROMPT = EXPR.map(
  (e) =>
    `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 원소 가운데 자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. 집합 $${e}$의 모든 원소의 합을 구하시오.`,
);

export const finiteThreeMultiples = spec<A>({
  key: "finite-three-multiples",
  format: "단답형",
  difficulty: "응용",
  title: "세 배수의 집합의 연산",
  ability: "calculation",
  plan: "교집합을 최소공배수의 배수의 집합으로 바꾸어 원소를 늘어놓고, 차집합이면 빼는 수의 배수를 지우고 합집합이면 두 집합을 모은다.",
  why: "두 배수의 집합의 교집합은 최소공배수의 배수의 집합이다 — 곱의 배수로 보면 공배수를 빠뜨린다. 차집합은 앞의 집합에서 뺀다.",
  concepts: [1, 2],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "F",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "N 은 30 ~ 100, m · n · p 는 2 ~ 12 의 서로 다른 수",
    when: "답의 원소가 둘 ~ 여덟 · 지우는 원소가 하나 이상(식 0 · 1) · 두 조각이 모두 비지 않음(식 2) · 곱 · 방향의 잘못이 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "차집합 / 합집합",
    load: "Aₘ 의 원소 열다섯 이하",
    each: () => {
      const out: A[] = [];
      for (let N = 30; N <= 100; N += 1)
        for (let m = 2; m <= 12; m += 1)
          for (let n = 2; n <= 12; n += 1)
            for (let p = 2; p <= 12; p += 1)
              if (m !== n && n !== p && m !== p)
                for (let f = 0; f < 3; f += 1) out.push([N, m, n, p, f]);
      const h = ([N, m, n, p, f]: A) =>
        (N * 7 + m * 11 + n * 5 + p * 3 + f * 13) % 29;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (N, m, n, p, form) => {
      if (multiplesUpTo(m, N).length > 15) return "원소가 많음";
      if (form === 0 && !real(m, n)) return "최소공배수가 곱이거나 한쪽";
      if (form === 1 && !real(m, p)) return "최소공배수가 곱이거나 한쪽";
      if (
        form === 2 &&
        (plain(m, n) || plain(m, p) || !(real(m, n) || real(m, p)))
      )
        return "최소공배수가 곱이거나 한쪽";
      const s = setOf(N, m, n, p, form);
      if (s.length < 2 || s.length > 8) return "원소 수";
      const M = (k: number) => multiplesUpTo(k, N);
      if (form === 0 && cap(M(lcm(m, n)), M(p)).length === 0)
        return "지우는 원소가 없음";
      if (form === 1 && cap(M(lcm(m, p)), M(n)).length === 0)
        return "지우는 원소가 없음";
      if (form === 2 && (!M(lcm(m, n)).length || !M(lcm(m, p)).length))
        return "조각이 빔";
      if (
        form === 2 &&
        (lcm(m, n) % lcm(m, p) === 0 || lcm(m, p) % lcm(m, n) === 0)
      )
        return "한 조각이 다른 조각을 품음";
      const v = sum(s);
      if (productSlip(N, m, n, p, form) === v) return "곱으로 봐도 같음";
      if (turnSlip(N, m, n, p, form) === v) return "방향을 바꿔도 같음";
      // 지운 원소의 합을 답으로 써도 맞으면 틀린 풀이가 정답을 낸다
      if (form !== 2) {
        const [a, b, c] = form === 0 ? [m, n, p] : [m, p, n];
        if (sum(cap(M(lcm(a, b)), M(c))) === v) return "지운 원소의 합이 같음";
      }
      const near = [
        [N + 1, m, n, p],
        [N, m + 1, n, p],
        [N, m, n + 1, p],
        [N, m, n, p + 1],
      ];
      if (
        near.some(
          ([a, b, c, d]) =>
            b >= 2 && c >= 2 && d >= 2 && valueOf(a, b, c, d, form) === v,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (_N, m, n, p, form) => keyOf(m, n, p, form),
    same: (_N, m, n, p, form) => [
      `A6:${keyOf(m, n, p, form)}`,
      `A6g:${keyOf(m, n, p, form, true)}`,
    ],
    // 묶음 F 의 바탕(교집합을 최소공배수의 배수로)은 하고 셋째 집합과의 연산을 거꾸로 본 답
    drop: (N, m, n, p, form) => `$${turnSlip(N, m, n, p, form)}$`,
  },
  make(N, m, n, p, form) {
    const M = (k: number) => multiplesUpTo(k, N);
    const s = setOf(N, m, n, p, form);
    const last = `따라서 구하는 합은 $${sumTex(s)}=${sum(s)}$이다.`;
    const head = `$U=\\{1, 2, 3, \\cdots, ${N}\\}$이고, 두 수의 공배수는 최소공배수의 배수이므로 $A_{a}\\cap A_{b}$는 $a$와 $b$의 최소공배수의 배수의 집합이다.`;
    if (form === 2) {
      const [L1, L2] = [lcm(m, n), lcm(m, p)];
      return {
        branch: "합집합",
        form,
        slots: [N, m, n, p],
        answer: `$${sum(s)}$`,
        steps: [
          head,
          `$A_{${m}}\\cap(A_{${n}}\\cup A_{${p}})=(A_{${m}}\\cap A_{${n}})\\cup(A_{${m}}\\cap A_{${p}})$이다.`,
          `$A_{${m}}\\cap A_{${n}}=A_{${L1}}=${rosterTex(M(L1))}$, $A_{${m}}\\cap A_{${p}}=A_{${L2}}=${rosterTex(M(L2))}$이다.`,
          `두 집합을 합하면 $${rosterTex(s)}$이다.`,
          last,
        ],
      };
    }
    const [a, b, c] = form === 0 ? [m, n, p] : [m, p, n];
    const L = lcm(a, b);
    const removed = cap(M(L), M(c));
    return {
      branch: "차집합",
      form,
      slots: [N, m, n, p],
      answer: `$${sum(s)}$`,
      steps: [
        head,
        form === 0
          ? `$A_{${m}}\\cap A_{${n}}=A_{${L}}=${rosterTex(M(L))}$이다.`
          : `$(A_{${m}}-A_{${n}})\\cap A_{${p}}$는 $A_{${m}}\\cap A_{${p}}$에서 $${n}$의 배수를 뺀 집합이고, $A_{${m}}\\cap A_{${p}}=A_{${L}}=${rosterTex(M(L))}$이다.`,
        `이 가운데 $${c}$의 배수는 $${rosterTex(removed)}$이므로 빼면 $${rosterTex(s)}$이다.`,
        last,
      ],
    };
  },
  check(slots, form) {
    const [N, m, n, p] = slots.map(int);
    need(N >= 1 && N <= 1000 && [m, n, p].every((k) => k >= 1));
    // 1 부터 N 까지 수마다 식의 뜻(배수인가)을 그대로 따진다
    const is = (x: number, k: number) => x % k === 0;
    let total = 0;
    for (let x = 1; x <= N; x += 1) {
      const inside =
        form === 0
          ? is(x, m) && is(x, n) && !is(x, p)
          : form === 1
            ? is(x, m) && !is(x, n) && is(x, p)
            : is(x, m) && (is(x, n) || is(x, p));
      if (inside) total += x;
    }
    return res(total);
  },
});
