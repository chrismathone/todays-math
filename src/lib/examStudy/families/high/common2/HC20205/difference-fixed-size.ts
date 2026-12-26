/**
 * HC20205 M1 — U={1, …, n}, A={x | x 는 m 의 약수}, B={x | x 는 d 의 약수}(d 는 m 의 약수) 에서 A−X=B, n(X) ≥ k 인 U 의
 * 부분집합 X 의 개수(심화중 단답형 · 묶음 X1).
 *
 * 판단 둘 이상(심화중 — 얽힘): ① A−X=B 를 둘로 — B 의 원소는 X 에 들지 않고(X∩A=A−B), A−B 의 원소는 꼭 X 에 든다
 * ② A 밖의 원소는 자유 ③ n(X) ≥ k 는 꼭 드는 원소의 개수를 뺀 «A 밖에서 고를 개수»의 아래 끝이 되고, 그 위의 크기마다
 * 조합을 더한다 — ①이 ③의 끝을 정한다. 설계 고침: n(X)=k 이면 조합 하나뿐이라 ≥ 로 크기를 여럿 두었다.
 * 같은 문항: n(A) · n(B) · A 밖의 원소의 수 · 고를 개수의 아래 끝이 같은 것.
 * 흔한 잘못: B 를 X 에 넣음 · n(X)=k 만 셈 · B 를 자유로 봄 · 크기를 보지 않음 · 등호를 뺌 — 모두 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, DIVISORS } from "./pre";
import { choose, divisors, listMath, minus, rosterTex, span } from "./sets";

/** [n, m, d, k] */
type A = [number, number, number, number];
const tail = (f: number, from: number) => span(Math.max(0, from), f).reduce((s, j) => s + choose(f, j), 0);
export function partsM1(n: number, m: number, d: number, k: number) {
  const U = span(1, n);
  const a = divisors(m);
  const b = divisors(d);
  const must = minus(a, b);
  const free = minus(U, a);
  const [p, f] = [must.length, free.length];
  const low = k - p;
  return { U, a, b, must, free, p, f, low, value: tail(f, low) };
}
export function errorsM1(n: number, m: number, d: number, k: number) {
  const t = partsM1(n, m, d, k);
  return [
    tail(t.f, k - t.b.length), // B 를 X 에 넣고 A−B 를 뺌
    choose(t.f, t.low), // n(X)=k 만
    tail(t.f + t.b.length, t.low), // B 를 자유로
    2 ** t.f, // 크기를 안 봄
    tail(t.f, t.low + 1), // 등호를 뺌
  ];
}
/** 발문의 네 수로 U 의 부분집합을 모두 보아 정의대로 센 X 의 개수 */
export function solveM1(n: number, m: number, d: number, k: number) {
  need(n >= 1 && n <= 14);
  const U = span(1, n);
  const a = U.filter((x) => m % x === 0);
  const b = U.filter((x) => d % x === 0);
  let total = 0;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const X = U.filter((_, i) => mask & (1 << i));
    if (X.length < k) continue;
    if (minus(a, X).join() !== b.join()) continue;
    total += 1;
  }
  return total;
}

export const differenceFixedSize = spec<A>({
  key: "difference-fixed-size",
  format: "단답형",
  difficulty: "심화중",
  title: "차집합이 주어질 때 원소의 개수의 조건을 만족시키는 집합의 개수",
  ability: "reasoning",
  plan: "A−X=B 를 «A−B 는 꼭 넣고 B 는 넣지 않음»으로 바꾸고, n(X) ≥ k 에서 A 밖에서 고를 개수의 범위를 정해 크기마다 조합을 더한다.",
  why: "A−X=B 는 A 의 원소 가운데 B 의 것만 X 밖에 있다는 뜻이다 — 꼭 넣는 원소의 개수가 n(X) 의 조건을 A 밖의 조건으로 바꾼다.",
  concepts: [3, 6, 8],
  pre: [DIVISORS, COMBINATION],
  bundle: "X1",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$에 대하여 $A-X=B$, $n(X)\\ge @$를 만족시키는 $U$의 부분집합 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "n 8 ~ 12, m 은 n 이하로 약수가 넷 ~ 여섯, d 는 m 의 1 이 아닌 약수(d < m), k 는 꼭 넣는 개수 + 1 ~",
    when: "고를 크기가 둘 이상 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "고를 크기가 둘 · 셋 / 넷 이상",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1)
        for (let m = 6; m <= n; m += 1) {
          const dm = divisors(m).length;
          if (dm < 4 || dm > 6) continue;
          for (const d of divisors(m)) if (d > 1 && d < m) for (let k = 2; k <= n; k += 1) out.push([n, m, d, k]);
        }
      const key = ([n, m, d, k]: A) => (n * 7 + m * 5 + d * 11 + k * 3) % 17;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (n, m, d, k) => {
      const t = partsM1(n, m, d, k);
      const sizes = t.f - Math.max(0, t.low) + 1;
      if (t.low < 1 || sizes < 2 || t.f < 3) return "고를 크기";
      if (t.value > 400) return "개수가 큼";
      if (errorsM1(n, m, d, k).includes(t.value)) return "잘못해도 같음";
      const up = [
        [n + 1, m, d, k],
        [n, m + 1, d, k],
        [n, m, d + 1, k],
        [n, m, d, k + 1],
      ] as A[];
      if (up.some((u) => solveM1(...u) === t.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, d, k) => {
      const t = partsM1(n, m, d, k);
      return `${t.a.length}:${t.b.length}:${t.f}:${t.low}`;
    },
    same: (n, m, d, k) => {
      const t = partsM1(n, m, d, k);
      return [`M1:${t.a.length}:${t.b.length}:${t.f}:${t.low}`];
    },
    // 묶음 X1 의 바탕(꼭 넣고 빼기 · 고르기)만 하고 B 를 X 에 넣은 답
    drop: (n, m, d, k) => errorsM1(n, m, d, k)[0],
  },
  make(n, m, d, k) {
    const t = partsM1(n, m, d, k);
    const js = span(t.low, t.f);
    const terms = js.map((j) => `{}_{${t.f}}\\mathrm{C}_{${j}}`).join("+");
    const nums = js.map((j) => choose(t.f, j)).join("+");
    return {
      branch: js.length <= 3 ? "고를 크기가 둘 · 셋" : "고를 크기가 넷 이상",
      slots: [n, m, d, k],
      answer: `$${t.value}$`,
      steps: [
        `$U=${rosterTex(t.U)}$, $A=${rosterTex(t.a)}$, $B=${rosterTex(t.b)}$이다.`,
        `$A-X=B$이면 $A$의 원소 가운데 $X$에 속하지 않는 것이 $B$의 원소뿐이다. 곧 ${listMath(t.b)}는 $X$에 속하지 않고, $A-B$의 원소 ${listMath(t.must)}는 $X$에 꼭 속한다.`,
        `$A$에 속하지 않는 원소 ${listMath(t.free)}의 $${t.f}$개는 넣어도 넣지 않아도 된다. $n(X)\\ge ${k}$이려면 이 가운데 $${k}-${t.p}=${t.low}$개 이상을 넣어야 한다.`,
        `그 가짓수는 $${terms}=${nums}=${t.value}$이다.`,
        `따라서 구하는 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, m, d, k] = slots.map(int);
    return res(solveM1(n, m, d, k));
  },
});
