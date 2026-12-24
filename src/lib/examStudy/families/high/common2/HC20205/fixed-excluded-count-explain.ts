/**
 * HC20205 A7 — U={1, …, n}, A={x | x 는 m 의 약수}, B={x | x∈U, x 는 k 의 배수} 일 때 A−X=∅, X−B=X, n(X)=r 인 U 의 부분집합
 * X 의 개수(응용 서술형 · 묶음 X1). A−X=∅ 이면 A⊂X(꼭 넣음), X−B=X 이면 X∩B=∅(빼야 함), 나머지에서 r−n(A) 개를 고른다.
 *
 * n(X)=r 을 둔 까닭: 그것이 없으면 «X−B=X 를 B⊂X 로» 잘못 읽어도 개수가 2 의 거듭제곱으로 같다(설계의 기준 2 오류가
 * 정답과 같아진다). A, B 는 서로소. 같은 문항: n(A) · n(B) · 남은 원소의 개수 · r 이 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, DIVISORS } from "./pre";
import {
  choose,
  cap,
  divisors,
  listMath,
  minus,
  rosterTex,
  span,
} from "./sets";

/** [n, m, k, r] */
type A = [number, number, number, number];
export function partsA7(n: number, m: number, k: number, r: number) {
  const U = span(1, n);
  const a = divisors(m);
  const b = U.filter((x) => x % k === 0);
  const free = minus(minus(U, a), b);
  const pick = r - a.length;
  return {
    U,
    a,
    b,
    free,
    f: free.length,
    pick,
    value: choose(free.length, pick),
  };
}
export function errorsA7(n: number, m: number, k: number, r: number) {
  const t = partsA7(n, m, k, r);
  return {
    // 기준 1: A 에서 m 자신을 빠뜨림 — m 이 남은 원소로 감
    roster: choose(t.f + 1, t.pick + 1),
    // 기준 2: A−X=∅ 를 X⊂A 로 — X 는 A 의 부분집합 가운데 원소가 r 개
    flip: choose(t.a.length, r),
    // 기준 3: X−B=X 를 B⊂X 로 — A 와 B 를 모두 넣고 나머지에서 고름
    sub: choose(t.f, t.pick - t.b.length),
    // 기준 4: 꼭 넣는 A 의 원소를 빼지 않고 r 개를 고름
    count: choose(t.f, r),
    // fix205a 7: 꼭 넣는 집합과 빼는 집합을 바꿈 — B 를 넣고 A 를 뺀 뒤 나머지에서 r−n(B) 개를 고름
    swapAB: choose(t.f, r - t.b.length),
  };
}
const ERR = ["roster", "flip", "sub", "count", "swapAB"] as const;

export const fixedExcludedCountExplain = spec<A>({
  key: "fixed-excluded-count-explain",
  format: "서술형",
  difficulty: "응용",
  title: "차집합의 조건으로 꼭 넣고 빼는 원소가 정해지는 부분집합의 개수",
  ability: "reasoning",
  plan: "A−X=∅ 를 A⊂X 로, X−B=X 를 X∩B=∅ 로 바꾸어 꼭 넣는 원소와 넣지 않는 원소를 정하고, 남은 원소에서 고르는 가짓수를 센다.",
  why: "A−X=∅ 는 A 의 원소를 모두 X 에 넣으라는 뜻이고, X−B=X 는 B 의 원소를 하나도 넣지 말라는 뜻이다 — 두 차집합을 다르게 읽어야 한다.",
  concepts: [3, 6, 7, 8],
  pre: [DIVISORS, COMBINATION],
  bundle: "X1",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$, $B=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$에 대하여 $A-X=\\varnothing$, $X-B=X$, $n(X)=@$를 만족시키는 $U$의 부분집합 $X$의 개수를 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "n 8 ~ 14, m 4 ~ 12(약수 셋 ~ 여섯), k 3 ~ 7(A 와 서로소인 배수), r 은 n(A)+1 ~",
    when: "남은 원소에서 둘 이상을 고름 · 흔한 오류마다 정답과 다른 값 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "고르는 수가 둘 / 셋 이상",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1)
        for (const m of [4, 6, 8, 9, 10])
          for (let k = 3; k <= 7; k += 1)
            for (let r = 3; r <= 9; r += 1) out.push([n, m, k, r]);
      const key = ([n, m, k, r]: A) => (n * 7 + m * 5 + k * 11 + r * 3) % 17;
      // fix205a 7 로 거른 뒤 모자라는 만큼 n 13 · 14 를 뒤에 잇는다(앞의 차례는 그대로).
      const more: A[] = [];
      for (let n = 13; n <= 14; n += 1)
        for (const m of [4, 6, 8, 9, 10, 12])
          for (let k = 3; k <= 7; k += 1)
            for (let r = 3; r <= 9; r += 1) more.push([n, m, k, r]);
      return [
        ...out.sort((x, y) => key(x) - key(y)),
        ...more.sort((x, y) => key(x) - key(y)),
      ];
    },
    test: (n, m, k, r) => {
      const t = partsA7(n, m, k, r);
      if (m > n || cap(t.a, t.b).length || t.b.length < 2)
        return "A, B 가 서로소가 아님";
      if (t.pick < 2 || t.pick > t.f - 1 || t.value > 300) return "고르는 수";
      const e = errorsA7(n, m, k, r);
      for (const name of ERR) if (e[name] === t.value) return name;
      const up = [
        [n + 1, m, k, r],
        [n, m + 1, k, r],
        [n, m, k + 1, r],
        [n, m, k, r + 1],
      ] as A[];
      if (up.some((u) => solveA7(...u) === t.value))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, k, r) => {
      const t = partsA7(n, m, k, r);
      return `${t.a.length}:${t.b.length}:${t.f}:${r}`;
    },
    same: (n, m, k, r) => {
      const t = partsA7(n, m, k, r);
      return [`A7:${t.a.length}:${t.b.length}:${t.f}:${r}`];
    },
    // 묶음 X1 의 바탕(꼭 넣는 원소 · 고르기)만 하고 X−B=X 를 B⊂X 로 읽은 답
    drop: (n, m, k, r) => errorsA7(n, m, k, r).sub,
    audit: (n, m, k, r) => {
      const v = partsA7(n, m, k, r).value;
      const e = errorsA7(n, m, k, r);
      for (const name of ERR)
        if (e[name] === v) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, m, k, r) {
    const t = partsA7(n, m, k, r);
    const e = errorsA7(n, m, k, r);
    const comb = `{}_{${t.f}}\\mathrm{C}_{${t.pick}}`;
    return {
      branch: t.pick === 2 ? "고르는 수가 둘" : "고르는 수가 셋 이상",
      slots: [n, m, k, r],
      answer: `$${t.value}$`,
      steps: [
        `$U=${rosterTex(t.U)}$이다.`,
        [
          `$${m}$의 약수는 ${listMath(t.a)}이므로 $A=${rosterTex(t.a)}$이고, $U$의 원소 가운데 $${k}$의 배수는 ${listMath(t.b)}이므로 $B=${rosterTex(t.b)}$이다.`,
          "두 집합 가운데 하나를 잘못 나열했다.",
          "벤다이어그램에 원소를 써넣어 나타내도 된다.",
          `$A$에서 $${m}$ 자신을 빠뜨렸다(답 $${e.roster}$).`,
          undefined,
          {
            points: 2,
            evidence: `$A=${rosterTex(t.a)}$ · $B=${rosterTex(t.b)}$`,
          },
        ],
        [
          `$A-X=\\varnothing$이면 $A$의 원소가 모두 $X$에 속하므로 $A\\subset X$이다. 곧 ${listMath(t.a)}는 $X$에 꼭 속한다.`,
          "$A\\subset X$를 얻었으나 꼭 속하는 원소를 바르게 적지 않았다.",
          "$A$의 원소 가운데 $X$에 속하지 않는 것이 없어야 한다고 써도 된다.",
          `$A-X=\\varnothing$인 조건을 $X\\subset A$로 보았다(답 $${e.flip}$).`,
          undefined,
          {
            points: 2,
            evidence: `$A\\subset X$ · $X$에 꼭 속하는 원소 ${listMath(t.a)}`,
          },
        ],
        [
          `$X-B=X$이면 $X$의 원소가 하나도 $B$에 속하지 않으므로 $X\\cap B=\\varnothing$이다. 곧 ${listMath(t.b)}는 $X$에 속하지 않는다.`,
          "$X\\cap B=\\varnothing$인 것을 얻었으나 빼는 원소를 바르게 적지 않았다.",
          "$X$와 $B$가 서로소라고 써도 된다.",
          `$X-B=X$를 $B\\subset X$로 보았다(답 $${e.sub}$).`,
          undefined,
          {
            points: 2,
            evidence: `$X\\cap B=\\varnothing$ · $X$에 속하지 않는 원소 ${listMath(t.b)}`,
          },
        ],
        `남은 원소는 ${listMath(t.free)}의 $${t.f}$개이고, $X$는 $A$의 원소 $${t.a.length}$개에 남은 원소 가운데 $${r}-${t.a.length}=${t.pick}$개를 더한 것이다.`,
        [
          `남은 원소 $${t.f}$개 가운데 $${t.pick}$개를 고르는 가짓수는 $${comb}=${t.value}$이다.`,
          // fix205a 13: 가짓수의 값 실수는 답의 기준에서만 깎는다(이 기준은 셈의 과정을 본다).
          "남은 원소에서 고르는 것으로 세었으나 남은 원소의 개수를 잘못 셌다.",
          "남은 원소에서 고르는 경우를 모두 나열해 세어도 된다.",
          `꼭 넣는 원소를 빼지 않고 $${r}$개를 골랐다(답 $${e.count}$).`,
          undefined,
          {
            points: 2,
            evidence: `$${comb}$로 센 식 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `구하는 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, m, k, r] = slots.map(int);
    need(n >= 1 && n <= 14 && m >= 1 && k >= 1);
    const v = solveA7(n, m, k, r);
    const t = partsA7(n, m, k, r);
    // 채점 줄마다: A · B 의 원소 / A 의 원소 / B 의 원소 / 남은 원소의 개수 · 개수
    return res(v, [...t.a, ...t.b], t.a, t.b, [t.f, v]);
  },
});
/** 발문의 네 수로 U 의 부분집합을 모두 보아 정의대로 센 X 의 개수 */
export function solveA7(n: number, m: number, k: number, r: number) {
  const U = span(1, n);
  const a = U.filter((x) => m % x === 0);
  const b = U.filter((x) => x % k === 0);
  let total = 0;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const X = U.filter((_, i) => mask & (1 << i));
    if (X.length !== r) continue;
    if (a.some((x) => !X.includes(x))) continue;
    if (X.some((x) => b.includes(x))) continue;
    total += 1;
  }
  return total;
}
