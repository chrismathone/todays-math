/**
 * HC20202 H6 — A_k = {x ∣ x 는 k 의 양의 약수} 의 n(A_k) = d 인 N 이하의 자연수 k 의 개수(심화하 서술형).
 *
 * 약수의 개수는 소인수분해의 지수에 1 을 더해 곱한 것이다. d = 4 이면 4 = 4 = 2 × 2 로 k = p³ 또는 pq, d = 6 이면
 * 6 = 6 = 3 × 2 로 k = p⁵ 또는 p²q (p, q 는 서로 다른 소수). 채점 줄 셋: 두 꼴 → 첫째 꼴의 수 → 둘째 꼴의 수.
 * 흔한 오류: 둘째 꼴만 생각함 · 1 도 첫째 꼴로 넣음 · p = q 인 경우(p², p³)도 둘째 꼴로 넣음 — 끝까지 이으면 다른 개수다.
 *
 * 재검토 HC20202a(결정 14 · 20 · 붙임 2 의 5 · 6 · 11 · 22): 상한이 한 수씩 이어진 209 · 211 · 213 에서 209 만, 212 · 214 에서
 * 212 만 남긴다. 한 꼴을 빠뜨린 실수는 한 기준에서만 깎고, 약수를 나열한 풀이는 기준 2 · 3 에서도 점수를 받는다.
 */
import { int, need, res } from "../../check";
import { lastSound, spec } from "../../spec";
import { divisors } from "../sets/core";
import { DIVISORS } from "./pre";

/** [d, N] */
type A = [number, number];
const PRIMES = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71,
  73, 79, 83, 89, 97,
];
export function partsH6(d: number, N: number) {
  const e = d === 4 ? 3 : 5;
  const first = PRIMES.filter((p) => p ** e <= N).map((p) => p ** e);
  const second: { k: number; tex: string }[] = [];
  for (const p of PRIMES)
    for (const q of PRIMES) {
      if (p === q) continue;
      if (d === 4 && p > q) continue;
      const k = d === 4 ? p * q : p * p * q;
      if (k <= N)
        second.push({
          k,
          tex: d === 4 ? `${p}\\times ${q}` : `${p}^2\\times ${q}`,
        });
    }
  second.sort((x, y) => x.k - y.k);
  // p = q 인 경우(둘째 꼴로 잘못 넣는 값): d = 4 이면 p², d = 6 이면 p³
  const same = PRIMES.map((p) => (d === 4 ? p * p : p ** 3)).filter(
    (k) => k <= N,
  );
  const answer = first.length + second.length;
  return {
    e,
    first,
    second,
    same,
    answer,
    errors: {
      onlySecond: second.length,
      withOne: answer + 1,
      withSame: answer + same.length,
    },
  };
}

export const divisorCountEquals = spec<A>({
  key: "divisor-count-equals",
  format: "서술형",
  difficulty: "심화하",
  title: "약수의 집합의 원소의 개수가 정해진 자연수의 개수",
  ability: "reasoning",
  plan: "약수의 개수를 소인수분해의 지수로 나타내어 k 의 꼴을 두 가지로 나누고, 꼴마다 N 이하인 수를 센다.",
  why: "약수의 개수 d 를 곱으로 나누는 두 경우를 모두 세우고, 둘째 꼴에서 두 소수가 서로 달라야 함을 판단해야 한다.",
  concepts: [3],
  pre: [DIVISORS],
  prompt:
    "자연수 $k$로 만든 집합 $A_k=\\{x\\mid x\\text{는 }k\\text{의 양의 약수}\\}$에 대하여 $n(A_k)=@$인 $@$ 이하의 자연수 $k$의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "d 는 4(N 은 30 ~ 60) 또는 6(N 은 40 ~ 100)",
    when: "첫째 꼴의 수가 하나 이상이고, 둘째 꼴의 수가 열여섯 이하이며, p = q 인 값이 하나 이상 N 이하이다.",
    branch: "약수가 넷 / 여섯",
    load: "둘째 꼴의 수 열여섯 이하",
    // 남길 일곱을 적어 둔다(재검토 HC20202a — 상한만 한 수씩 다른 짝을 지움)
    each: () => [
      [4, 38],
      [6, 63],
      [4, 30],
      [6, 40],
      [4, 33],
      [6, 45],
      [6, 50],
    ],
    test: (d, N) => {
      const t = partsH6(d, N);
      return (
        (t.first.length === 0 && "첫째 꼴이 없음") ||
        (t.second.length > 16 && "둘째 꼴이 많음") ||
        (t.same.length === 0 && "p = q 인 값이 없음") ||
        ([d, N].includes(t.answer) && "답이 발문에 있음")
      );
    },
    count: 10,
    // N 만 바꾸어 개수가 같으면 같은 문항
    twin: (d, N) => `${d},${partsH6(d, N).answer}`,
    audit: (d, N) => {
      const t = partsH6(d, N);
      // 이 감사는 약수를 직접 세어 맞댄다
      let n = 0;
      for (let k = 1; k <= N; k += 1) if (divisors(k).length === d) n += 1;
      if (n !== t.answer) return "직접 센 개수와 다르다";
      return (
        Object.values(t.errors).includes(t.answer) && "오류의 답이 정답과 같다"
      );
    },
  },
  make(d, N) {
    const t = partsH6(d, N);
    const p1 = d === 4 ? "p^3" : "p^5";
    const p2 = d === 4 ? "pq" : "p^2q";
    const split =
      d === 4
        ? "$4$를 $1$보다 큰 자연수의 곱으로 나타내면 $4$ 또는 $2\\times 2$"
        : "$6$을 $1$보다 큰 자연수의 곱으로 나타내면 $6$ 또는 $3\\times 2$";
    const firstAll = `$${t.first.join(", ")}$`;
    const firstMiss =
      t.first.length === 1
        ? `$${t.first[0]}$${lastSound(String(t.first[0])) ? "을" : "를"} 구했으나 다른 수를 더 넣었다.`
        : `$${p1}$ 꼴의 수를 구했으나 하나를 빠뜨리거나 더 넣었다.`;
    const sameTex = d === 4 ? "p^2" : "p^3";
    return {
      branch: d === 4 ? "약수가 넷" : "약수가 여섯",
      slots: [d, N],
      answer: `$${t.answer}$`,
      steps: [
        `$k$를 소인수분해한 지수에 각각 $1$을 더해 곱한 값이 약수의 개수이다.`,
        [
          `${split}이므로 $n(A_k)=${d}$인 $k$는 $k=${p1}$ 또는 $k=${p2}$($p$, $q$는 서로 다른 소수) 꼴이다.`,
          "두 꼴 가운데 하나만 세웠다(빠진 꼴은 뒤의 두 기준 가운데 한 곳에서만 깎는다).",
          `$1$부터 차례로 약수를 나열하여 약수가 $${d}$개인 수를 찾아도 된다.`,
          `$k=${p2}$ 꼴만 생각하였다(답 $${t.errors.onlySecond}$).`,
        ],
        [
          `$${p1}\\le ${N}$인 것은 $${t.first.join(", ")}$의 $${t.first.length}$개이다.`,
          firstMiss,
          `소수 $p$를 작은 것부터 넣어 $${p1}$이 $${N}$을 넘을 때까지 세어도 된다. 약수를 나열하여 찾은 수 가운데 ${firstAll}${t.first.length === 1 ? "가" : "이"} 있으면 된다.`,
          `$p$가 소수여야 함을 보지 않고 $1=1^${t.e}$도 넣었다(답 $${t.errors.withOne}$).`,
        ],
        [
          `$${p2}\\le ${N}$인 것은 $${t.second.map((x) => x.k).join(", ")}$의 $${t.second.length}$개이다.`,
          `$${p2}$ 꼴의 수를 구했으나 하나를 빠뜨리거나 더 넣었다.`,
          `$${t.second.map((x) => `${x.k}=${x.tex}`).join(", ")}$처럼 소인수분해를 적어 세어도 된다. 약수를 나열하여 풀었으면 나머지 수를 빠짐없이 찾았으면 된다.`,
          `$p=q$인 $${sameTex}$ 꼴의 $${t.same.join(", ")}$도 넣었다(답 $${t.errors.withSame}$).`,
        ],
        `따라서 구하는 개수는 $${t.first.length}+${t.second.length}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 2);
    const [d, N] = slots.map(int) as [number, number];
    need(d >= 2 && N >= 2);
    // 이 검사는 약수를 직접 센다 — 줄마다: 첫째 꼴(한 소수의 거듭제곱)의 개수 · 둘째 꼴의 개수와 범위의 끝 N
    const ks: number[] = [];
    for (let k = 1; k <= N; k += 1) if (divisors(k).length === d) ks.push(k);
    const isPow = (k: number) => PRIMES.some((p) => p ** (d - 1) === k);
    const a = ks.filter(isPow).length;
    need(a >= 1);
    return res(ks.length, [d], [a], [ks.length - a, N]);
  },
});
