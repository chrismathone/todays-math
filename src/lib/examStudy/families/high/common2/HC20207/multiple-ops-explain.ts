/**
 * HC20207 B5 — U={1, …, N} 에서 Aₖ 를 k 의 배수의 집합이라 할 때, Aₘ∩Aₙ 의 모든 원소의 합 p 와 Aₘ−Aₙ 의 원소의 개수 q 로
 * p+q 를 구하는 과정(응용 서술형 · 묶음 F — 검토 HC20207a 가-6 으로 기본에서 옮김). 공배수는 최소공배수의 배수이므로 Aₘ∩Aₙ=A_L(L 은 최소공배수)이다.
 *
 * 두 수는 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다(곱과 최소공배수가 다르게). 같은 문항: 두 수를 맞바꾼 것 ·
 * 상수배한 것(두 수를 최대공약수로 나눈 짝이 같은 것).
 * 기준마다의 흔한 오류(곱의 배수 · 최대공약수의 배수 · 차집합의 방향 · 개수 대신 합)는 끝까지 이어 정답과 다른 수다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import {
  cap,
  factorTex,
  gcd,
  lcm,
  listMath,
  minus,
  multiplesUpTo,
  rosterTex,
  sum,
  sumTex,
} from "./sets";

/** [N, m, n] — 교집합 Aₘ∩Aₙ 과 차집합 Aₘ−Aₙ 에 같은 m, n 을 쓴다 */
type A = [number, number, number];

export function partsB5(N: number, m: number, n: number) {
  const am = multiplesUpTo(m, N);
  const an = multiplesUpTo(n, N);
  const L = lcm(m, n);
  const c = cap(am, an);
  const d = minus(am, an);
  return { am, an, L, c, d, p: sum(c), q: d.length, value: sum(c) + d.length };
}
/** 발문의 다섯 자리 [N, m, n, m, n] 를 따로 읽는 값(변조 시험과 같은 셈) */
const valueOf = (N: number, m1: number, n1: number, m2: number, n2: number) =>
  sum(cap(multiplesUpTo(m1, N), multiplesUpTo(n1, N))) +
  minus(multiplesUpTo(m2, N), multiplesUpTo(n2, N)).length;

export function errorsB5(N: number, m: number, n: number) {
  const t = partsB5(N, m, n);
  return {
    // 기준 1: 최소공배수 대신 두 수의 곱의 배수로 봄
    product: sum(multiplesUpTo(m * n, N)) + t.q,
    // 기준 1: 최대공약수의 배수로 봄
    gcd: sum(multiplesUpTo(gcd(m, n), N)) + t.q,
    // 기준 2: Aₘ−Aₙ 대신 Aₙ−Aₘ
    swap: t.p + minus(t.an, t.am).length,
    // 기준 3: q 대신 Aₘ−Aₙ 의 원소의 합
    size: t.p + sum(t.d),
  };
}

const PROMPT =
  "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 원소 가운데 자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. " +
  "집합 $A_{@}\\cap A_{@}$의 모든 원소의 합을 $p$, 집합 $A_{@}-A_{@}$의 원소의 개수를 $q$라 할 때, $p+q$의 값을 구하는 과정을 서술하시오.";

export const multipleOpsExplain = spec<A>({
  key: "multiple-ops-explain",
  format: "서술형",
  difficulty: "응용",
  title: "배수의 집합의 교집합과 차집합",
  ability: "understanding",
  plan: "두 수의 최소공배수를 구해 교집합을 그 배수의 집합으로 나타내고, Aₘ 에서 n 의 배수를 빼어 차집합을 늘어놓는다.",
  why: "공배수는 최소공배수의 배수이다 — 두 수의 곱의 배수로 보면 공배수를 빠뜨린다. 차집합은 앞의 집합에서 뺀다.",
  concepts: [1, 2],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "F",
  prompt: [PROMPT, PROMPT],
  args: [],
  more: {
    domain:
      "N 은 30 ~ 100, m · n 은 2 ~ 30 이고 최대공약수가 1 보다 크며 어느 하나가 다른 하나의 배수가 아니다",
    when: "교집합 · 차집합의 원소가 둘 이상이다. 흔한 오류마다 정답과 다른 값이다. 수 하나를 바꾸면 값이 달라진다.",
    branch: "작은 수의 배수에서 뺌 / 큰 수의 배수에서 뺌",
    load: "Aₘ · Aₙ 의 원소 열다섯 이하",
    each: () => {
      const out: A[] = [];
      for (let N = 30; N <= 100; N += 1)
        for (let m = 2; m <= 30; m += 1)
          for (let n = 2; n <= 30; n += 1) if (m !== n) out.push([N, m, n]);
      const key = ([N, m, n]: A) => (N * 7 + m * 11 + n * 5) % 17;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (N, m, n) => {
      const g = gcd(m, n);
      if (g === 1) return "서로소";
      if (m % n === 0 || n % m === 0) return "한쪽이 다른 쪽의 배수";
      const t = partsB5(N, m, n);
      if (t.am.length > 15 || t.an.length > 15) return "원소가 많음";
      if (t.c.length < 2 || t.d.length < 2) return "원소 수";
      if (!minus(t.an, t.am).length) return "Aₙ−Aₘ 가 빔";
      for (const [name, v] of Object.entries(errorsB5(N, m, n)))
        if (v === t.value) return name;
      const near = [
        valueOf(N + 1, m, n, m, n),
        valueOf(N, m + 1, n, m, n),
        valueOf(N, m, n + 1, m, n),
        valueOf(N, m, n, m + 1, n),
        valueOf(N, m, n, m, n + 1),
      ];
      if (near.includes(t.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (N, m, n) => {
      const g = gcd(m, n);
      return [m / g, n / g].sort((a, b) => a - b).join(":");
    },
    same: (N, m, n) => {
      const g = gcd(m, n);
      return [`F5:${[m / g, n / g].sort((a, b) => a - b).join(":")}`];
    },
    audit: (N, m, n) => {
      const v = partsB5(N, m, n).value;
      for (const [name, w] of Object.entries(errorsB5(N, m, n)))
        if (w === v) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(N, m, n) {
    const t = partsB5(N, m, n);
    const e = errorsB5(N, m, n);
    const removed = cap(t.am, t.an);
    return {
      branch: m < n ? "작은 수의 배수에서 뺌" : "큰 수의 배수에서 뺌",
      form: m < n ? 0 : 1,
      slots: [N, m, n, m, n],
      answer: `$${t.value}$`,
      steps: [
        `$U=\\{1, 2, 3, \\cdots, ${N}\\}$이고 $A_{k}$는 $U$의 원소 가운데 $k$의 배수 전체의 집합이다.`,
        [
          `$${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 최소공배수는 $${t.L}$이다. $${m}$과 $${n}$의 공배수는 최소공배수 $${t.L}$의 배수이므로 $A_{${m}}\\cap A_{${n}}=A_{${t.L}}=${rosterTex(t.c)}$이고 $p=${sumTex(t.c)}=${t.p}$이다.`,
          "교집합을 최소공배수의 배수로 나타냈거나 두 집합을 원소나열법으로 바르게 나타냈으나 원소나 합을 잘못 구했다.",
          `두 집합을 원소나열법으로 나타내어 공통인 원소를 찾아도 된다.`,
          `최소공배수 대신 두 수의 곱 $${m * n}$의 배수로 보았다(답 $${e.product}$).`,
          undefined,
          {
            points: 2,
            evidence: `$A_{${m}}\\cap A_{${n}}=${rosterTex(t.c)}$ · $p=${t.p}$`,
          },
        ],
        [
          `$A_{${m}}=${rosterTex(t.am)}$에서 $${n}$의 배수 ${listMath(removed)}를 빼면 $A_{${m}}-A_{${n}}=${rosterTex(t.d)}$이므로 $q=${t.q}$이다.`,
          "차집합을 바르게 구했으나 원소의 개수를 잘못 셌다.",
          "벤다이어그램에서 $A_{" +
            m +
            "}$에만 속하는 원소를 하나씩 세어도 된다.",
          `$A_{${m}}-A_{${n}}$ 대신 $A_{${n}}-A_{${m}}$을 구했다(답 $${e.swap}$).`,
          undefined,
          {
            points: 2,
            evidence: `$A_{${m}}-A_{${n}}=${rosterTex(t.d)}$ · $q=${t.q}$`,
          },
        ],
        [
          `따라서 $p+q=${t.p}+${t.q}=${t.value}$이다.`,
          "",
          "구한 $p$, $q$를 넣어 계산하면 된다.",
          `$q$ 대신 $A_{${m}}-A_{${n}}$의 모든 원소의 합을 더했다(답 $${e.size}$).`,
          undefined,
          {
            points: 1,
            evidence: `구한 $p$, $q$로 세운 $p+q=${t.p}+${t.q}$ — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `구하는 값은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [N, m1, n1, m2, n2] = slots.map(int);
    need(N >= 2 && N <= 100 && m1 >= 2 && n1 >= 2 && m2 >= 2 && n2 >= 2);
    // 원소마다 정의대로 판정한다
    const both: number[] = [];
    let q = 0;
    for (let x = 1; x <= N; x += 1) {
      if (x % m1 === 0 && x % n1 === 0) both.push(x);
      if (x % m2 === 0 && x % n2 !== 0) q += 1;
    }
    const p = both.reduce((a, b) => a + b, 0);
    // 채점 줄마다: 교집합의 가장 작은 원소(최소공배수)와 p · q · p+q
    return res(p + q, [both[0], p], [q], [p + q]);
  },
});
