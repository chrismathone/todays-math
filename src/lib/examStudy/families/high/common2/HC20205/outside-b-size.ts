/**
 * HC20205 M4 — U={1, …, n}, A={x | x 는 m 의 약수}, B={x | x 는 d 의 약수} 에서 A−X=∅, n(X−B)≤k 인 U 의 부분집합 X 의
 * 개수(심화중 단답형 · 묶음 X1).
 *
 * 판단 둘 이상(심화중): ① A−X=∅ 이면 A⊂X — A−B 의 원소는 이미 X−B 에 들어 있다 ② B−A 의 원소는 X−B 에 들지 않으므로
 * 넣든 빼든 자유(2^n(B−A)) ③ A∪B 밖의 원소는 넣으면 X−B 에 들므로 n(X−B)≤k 에서 많아야 k−n(A−B) 개 — 크기마다 조합을
 * 더한다. 설계 고침: = 이면 조합 하나뿐이라 ≤ 로 크기를 여럿 두었다.
 * 같은 문항: n(A−B) · n(B−A) · A∪B 밖의 수 · k 가 같은 것.
 * 흔한 잘못: A−B 를 빼지 않음 · B−A 를 자유로 안 봄 · ≤ 를 = 로 · B−A 를 X−B 에 넣음 — 모두 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, DIVISORS } from "./pre";
import { choose, divisors, listMath, minus, rosterTex, span } from "./sets";

/** [n, m, d, k] */
type A = [number, number, number, number];
const head = (f: number, to: number) => span(0, Math.min(f, to)).reduce((s, j) => s + choose(f, j), 0);
export function partsM4(n: number, m: number, d: number, k: number) {
  const U = span(1, n);
  const a = divisors(m);
  const b = divisors(d);
  const ab = minus(a, b);
  const ba = minus(b, a);
  const out = minus(U, [...a, ...b]);
  const [p, q, f] = [ab.length, ba.length, out.length];
  const top = k - p;
  return { U, a, b, ab, ba, out, p, q, f, top, value: top < 0 ? 0 : head(f, top) * 2 ** q };
}
export function errorsM4(n: number, m: number, d: number, k: number) {
  const t = partsM4(n, m, d, k);
  return [
    head(t.f, k) * 2 ** t.q, // A−B 가 이미 X−B 에 든 것을 안 뺌
    head(t.f, t.top), // B−A 를 자유로 안 봄
    choose(t.f, t.top) * 2 ** t.q, // ≤ 를 = 로
    head(t.f + t.q, t.top), // B−A 도 X−B 에 드는 것으로
  ];
}
/** 발문의 네 수로 U 의 부분집합을 모두 보아 정의대로 센 X 의 개수 */
export function solveM4(n: number, m: number, d: number, k: number) {
  need(n >= 1 && n <= 14);
  const U = span(1, n);
  const a = U.filter((x) => m % x === 0);
  const b = U.filter((x) => d % x === 0);
  let total = 0;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const X = U.filter((_, i) => mask & (1 << i));
    if (minus(a, X).length) continue;
    if (minus(X, b).length > k) continue;
    total += 1;
  }
  return total;
}

export const outsideBSize = spec<A>({
  key: "outside-b-size",
  format: "단답형",
  difficulty: "심화중",
  title: "차집합의 원소의 개수의 조건을 만족시키는 집합의 개수",
  ability: "reasoning",
  plan: "A⊂X 로 A−B 가 이미 X−B 에 든 것을 세고, B−A 는 자유, A∪B 밖에서 고를 수 있는 개수의 위 끝을 정해 크기마다 조합을 더한다.",
  why: "X−B 의 원소는 X 의 원소 가운데 B 밖의 것이다 — A 의 원소가 이미 그 안에 있고, B 의 원소는 넣어도 세지 않는다.",
  concepts: [3, 6, 8],
  pre: [DIVISORS, COMBINATION],
  bundle: "X1",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$에 대하여 $A-X=\\varnothing$, $n(X-B)\\le @$를 만족시키는 $U$의 부분집합 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "n 8 ~ 12, m · d ≤ n 은 서로 약수가 아님, k 는 n(A−B)+1 ~",
    when: "고를 크기가 둘 이상이고 A∪B 밖을 다 넣을 수는 없음 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "B−A 가 하나 / 둘 이상",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1)
        for (let m = 4; m <= n; m += 1)
          for (let d = 4; d <= n; d += 1) {
            if (m % d === 0 || d % m === 0) continue;
            for (let k = 1; k <= 6; k += 1) out.push([n, m, d, k]);
          }
      const key = ([n, m, d, k]: A) => (n * 7 + m * 5 + d * 11 + k * 3) % 19;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (n, m, d, k) => {
      const t = partsM4(n, m, d, k);
      if (t.top < 1 || t.top >= t.f || t.q < 1 || t.p < 1) return "고를 크기";
      if (t.value > 500) return "개수가 큼";
      if (errorsM4(n, m, d, k).includes(t.value)) return "잘못해도 같음";
      const up = [
        [n + 1, m, d, k],
        [n, m + 1, d, k],
        [n, m, d + 1, k],
        [n, m, d, k + 1],
      ] as A[];
      if (up.some((u) => u[0] <= 14 && solveM4(...u) === t.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, d, k) => {
      const t = partsM4(n, m, d, k);
      return `${t.p}:${t.q}:${t.f}:${t.top}`;
    },
    same: (n, m, d, k) => {
      const t = partsM4(n, m, d, k);
      return [`M4:${t.p}:${t.q}:${t.f}:${t.top}`];
    },
    // 묶음 X1 의 바탕(꼭 넣기 · 자유)만 하고 A−B 가 이미 X−B 에 든 것을 안 뺀 답
    drop: (n, m, d, k) => errorsM4(n, m, d, k)[0],
  },
  make(n, m, d, k) {
    const t = partsM4(n, m, d, k);
    const js = span(0, t.top);
    const terms = js.map((j) => `{}_{${t.f}}\\mathrm{C}_{${j}}`).join("+");
    const nums = js.map((j) => choose(t.f, j)).join("+");
    const sumV = head(t.f, t.top);
    return {
      branch: t.q === 1 ? "B−A 가 하나" : "B−A 가 둘 이상",
      slots: [n, m, d, k],
      answer: `$${t.value}$`,
      steps: [
        `$A=${rosterTex(t.a)}$, $B=${rosterTex(t.b)}$이다.`,
        `$A-X=\\varnothing$이면 $A\\subset X$이므로 $A-B$의 원소 ${listMath(t.ab)}의 $${t.p}$개는 이미 $X-B$에 속한다.`,
        `$B-A$의 원소 ${listMath(t.ba)}는 $X$에 넣어도 $X-B$에 속하지 않으므로 넣든 빼든 된다. 그 가짓수는 $2^{${t.q}}$이다.`,
        `$A\\cup B$에 속하지 않는 원소 ${listMath(t.out)}의 $${t.f}$개는 넣으면 $X-B$에 속하므로, $n(X-B)\\le ${k}$이려면 이 가운데 $${k}-${t.p}=${t.top}$개 이하를 넣는다. 그 가짓수는 $${terms}=${nums}=${sumV}$이다.`,
        `따라서 구하는 개수는 $${sumV}\\times 2^{${t.q}}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, m, d, k] = slots.map(int);
    return res(solveM4(n, m, d, k));
  },
});
