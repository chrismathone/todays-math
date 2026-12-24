/**
 * HC20205 H5 — U={1, …, n}(n 짝수), A={x∈U | x 는 k 의 배수가 아님} 일 때 Xᶜ={n+1−x | x∈X} 이고 X−A=∅ 인 U 의 부분집합
 * X 의 개수(심화하 단답형 · 묶음 X2).
 *
 * 판단 둘 이상(심화하): ① Xᶜ={n+1−x | x∈X} 이면 짝 (x, n+1−x) 마다 꼭 하나만 X 에 든다(x∈X 이면 n+1−x∉X, x∉X 이면
 * x∈Xᶜ 이므로 n+1−x∈X) ② X−A=∅ 이면 X⊂A, 곧 X 에 k 의 배수가 없다 — k 의 배수가 든 짝은 다른 원소로 정해지고,
 * k 의 배수가 없는 짝만 고를 수 있다. n 이 짝수라 가운데 원소가 없다(설계 고침 — 홀수이면 X 가 없어 답이 0 이 된다).
 * k 는 n+1 의 약수가 아니게 두어 두 원소가 모두 k 의 배수인 짝이 없다(답 0 을 두지 않는다).
 * 같은 문항: 짝의 수 · 고를 수 있는 짝의 수가 같은 것.
 * 흔한 잘못: X−A=∅ 를 안 봄(2^(n/2)) · A⊂X 로 봄(0) · X⊂A 만 봄(2^n(A)) — 모두 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { SUBSET_COUNT } from "./pre";
import { listMath, norm, span } from "./sets";

/** [n, k] */
type A = [number, number];
export function partsH5(n: number, k: number) {
  const pairs = span(1, n / 2).map((x) => [x, n + 1 - x] as const);
  const inA = (x: number) => x % k !== 0;
  const both = pairs.filter(([x, y]) => inA(x) && inA(y));
  const one = pairs.filter(([x, y]) => inA(x) !== inA(y));
  const none = pairs.filter(([x, y]) => !inA(x) && !inA(y));
  const a = span(1, n).filter(inA);
  return {
    pairs,
    both,
    one,
    none,
    a,
    value: none.length ? 0 : 2 ** both.length,
  };
}
/** 발문의 세 수 [n, k, n+1] 로 U 의 부분집합을 모두 보아 정의대로 센 X 의 개수 */
export function solveH5(n: number, k: number, m: number) {
  need(n >= 1 && n <= 16 && k >= 1);
  const U = span(1, n);
  let total = 0;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const X = U.filter((_, i) => mask & (1 << i));
    if (X.some((x) => x % k === 0)) continue;
    const C = U.filter((x) => !X.includes(x));
    if (norm(X.map((x) => m - x)).join() !== C.join()) continue;
    total += 1;
  }
  return total;
}

export const complementByPairing = spec<A>({
  key: "complement-by-pairing",
  format: "단답형",
  difficulty: "심화하",
  title: "여집합이 짝으로 정해지는 집합의 개수",
  ability: "reasoning",
  plan: "Xᶜ 의 조건을 짝 (x, n+1−x) 마다 꼭 하나만 X 에 든다로 바꾸고, X⊂A 로 짝마다 고를 수 있는 가짓수를 센다.",
  why: "여집합이 X 의 짝으로 정해지면 짝마다 한쪽만 X 에 든다 — 거기에 X⊂A 가 더해지면 한쪽만 A 에 드는 짝은 고를 수 없다.",
  concepts: [2, 3, 6, 8],
  pre: [SUBSET_COUNT],
  bundle: "X2",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 $A=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수가 아니다}\\}$에 대하여 $X^{C}=\\{@-x\\mid x\\in X\\}$, $X-A=\\varnothing$을 만족시키는 $U$의 부분집합 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "n 은 6 ~ 14 의 짝수, k 는 2 ~ 7 이고 n+1 의 약수가 아님",
    when: "고를 수 있는 짝 · 정해지는 짝이 하나 이상 · 흔한 잘못이 모두 정답과 다르다.",
    branch: "고를 수 있는 짝이 하나 · 둘 / 셋 이상",
    load: "원소 열넷 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 6; n <= 14; n += 2)
        for (let k = 2; k <= 7; k += 1) out.push([n, k]);
      return out;
    },
    test: (n, k) => {
      if ((n + 1) % k === 0) return "두 원소가 모두 배수인 짝";
      const t = partsH5(n, k);
      if (!t.both.length || !t.one.length) return "짝의 꼴";
      if ([2 ** (n / 2), 2 ** t.a.length].includes(t.value))
        return "잘못해도 같음";
      if (
        solveH5(n + 1, k, n + 1) === t.value ||
        solveH5(n, k + 1, n + 1) === t.value
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, k) => `${n}:${partsH5(n, k).both.length}`,
    same: (n, k) => [`H5:${n}:${partsH5(n, k).both.length}`],
    // 묶음 X2 의 바탕(짝마다 하나)만 하고 X−A=∅ 를 안 본 답
    drop: (n) => 2 ** (n / 2),
  },
  make(n, k) {
    const t = partsH5(n, k);
    const pairText = t.pairs.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
    const multiples = span(1, n).filter((x) => x % k === 0);
    const forced = t.one.map(([x, y]) => (x % k ? x : y));
    return {
      branch:
        t.both.length <= 2
          ? "고를 수 있는 짝이 하나 · 둘"
          : "고를 수 있는 짝이 셋 이상",
      slots: [n, k, n + 1],
      answer: `$${t.value}$`,
      steps: [
        `$x\\in X$이면 $${n + 1}-x\\in X^{C}$이므로 $${n + 1}-x\\notin X$이다. $x\\notin X$이면 $x\\in X^{C}$이므로 $x=${n + 1}-y$인 $y\\in X$가 있고, 곧 $${n + 1}-x\\in X$이다.`,
        `따라서 짝 ${pairText}마다 꼭 하나만 $X$에 속한다.`,
        `$X-A=\\varnothing$이면 $X\\subset A$이므로 $X$에는 $${k}$의 배수 ${listMath(multiples)}가 없다. ${multiples.length === 1 ? "이것이 든 짝에서는" : "이들이 든 짝에서는"} 다른 원소 ${listMath(forced)}가 $X$에 속하고, $${k}$의 배수가 없는 짝 ${t.both.map(([x, y]) => `$(${x}, ${y})$`).join(", ")}에서는 어느 쪽이든 고를 수 있다.`,
        `고를 수 있는 짝이 $${t.both.length}$개이므로 $X$의 개수는 $2^{${t.both.length}}=${t.value}$이다.`,
        `따라서 구하는 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, k, m] = slots.map(int);
    return res(solveH5(n, k, m));
  },
});
