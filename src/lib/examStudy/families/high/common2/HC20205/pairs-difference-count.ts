/**
 * HC20205 T4 — U={1, …, n} 의 두 부분집합 A, B 가 A−B={x∈U | x 는 m 의 배수}, Bᶜ⊂A, n(A)=n(B) 를 만족시킬 때 순서쌍
 * (A, B) 의 개수(심화상 단답형 · 묶음 X2).
 *
 * 판단 셋이 얽힘(심화상): ① Bᶜ⊂A 이면 A, B 어디에도 없는 원소가 없다 ② A−B=D 이면 D 의 원소는 A 에만 있고, D 밖의
 * 원소는 A 에만 있을 수 없다 — ①과 함께 D 밖의 원소는 모두 B 에 들어 B=U−D, n(B)=n−d 로 정해진다 ③ n(A)=n(B) 는
 * ②가 정한 n(B) 로 A∩B 의 원소의 개수를 n−2d 로 정한다 — D 밖의 n−d 개에서 고른다. 설계 고침: n(A)=k 를 주는 대신
 * n(A)=n(B) 를 주어 ①②의 결론(B 가 정해짐)을 거쳐야 개수가 나오게 했다.
 * 같은 문항: n · d 가 같은 것. 흔한 잘못: Bᶜ⊂A 를 안 봄 · n(A)=n(B) 를 안 봄 · U 에서 고름 — 모두 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION } from "./pre";
import { choose, listMath, span } from "./sets";

/** [n, m] */
type A = [number, number];
export function partsT4(n: number, m: number) {
  const U = span(1, n);
  const D = U.filter((x) => x % m === 0);
  const d = D.length;
  const rest = U.filter((x) => x % m !== 0);
  return {
    U,
    D,
    d,
    rest,
    j: n - 2 * d,
    value: n - 2 * d < 0 ? 0 : choose(n - d, n - 2 * d),
  };
}
export function errorsT4(n: number, m: number) {
  const t = partsT4(n, m);
  return [
    choose(n - t.d, t.d) * 2 ** t.j, // Bᶜ⊂A 를 안 봄 — D 밖의 원소가 두 집합 밖에도 갈 수 있음
    2 ** (n - t.d), // n(A)=n(B) 를 안 봄
    choose(n, t.j), // U 전체에서 고름
    choose(n - t.d, t.d + 1), // A∩B 의 개수를 하나 틀림
  ];
}
/**
 * 발문의 두 수로 원소마다 «A 에만 · 둘 다 · B 에만 · 둘 밖» 가운데 세 조건의 앞 둘이 허락하는 칸을 정의대로 고르고,
 * n(A)−n(B) 의 값마다 가짓수를 이어 센다(원소마다 따로 정해지므로 모든 (A, B) 를 본 것과 같다).
 */
export function solveT4(n: number, m: number) {
  need(n >= 1 && n <= 30 && m >= 1);
  let ways = new Map<number, number>([[0, 1]]);
  for (let x = 1; x <= n; x += 1) {
    const inD = x % m === 0;
    const next = new Map<number, number>();
    for (const [inA, inB] of [
      [true, false],
      [true, true],
      [false, true],
      [false, false],
    ] as const) {
      // A−B=D: A 에만 있는 원소가 곧 D 의 원소 · Bᶜ⊂A: 둘 밖은 안 됨
      if ((inA && !inB) !== inD) continue;
      if (!inA && !inB) continue;
      const step = (inA ? 1 : 0) - (inB ? 1 : 0);
      for (const [k, w] of ways)
        next.set(k + step, (next.get(k + step) ?? 0) + w);
    }
    ways = next;
  }
  return ways.get(0) ?? 0;
}

export const pairsDifferenceCount = spec<A>({
  key: "pairs-difference-count",
  format: "단답형",
  difficulty: "심화중",
  title: "차집합과 여집합의 조건을 함께 만족시키는 두 집합의 순서쌍의 개수",
  ability: "reasoning",
  plan: "Bᶜ⊂A 와 A−B=D 를 함께 읽어 B=U−D 를 얻고, n(A)=n(B) 로 A∩B 의 원소의 개수를 정해 D 밖에서 고른다.",
  why: "두 조건을 원소마다 읽으면 B 가 하나로 정해진다 — 그다음 원소의 개수의 조건이 A 를 고르는 가짓수를 정한다.",
  concepts: [2, 3, 8],
  pre: [COMBINATION],
  bundle: "X2",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$가 $A-B=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$, $B^{C}\\subset A$, $n(A)=n(B)$를 만족시킬 때, 순서쌍 $(A, B)$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "n 8 ~ 14, m 2 ~ 6, d=n(D) 는 2 이상이고 n−2d ≥ 1",
    when: "A∩B 를 고를 개수가 하나 이상 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "A∩B 의 원소가 D 밖의 절반 이하 / 넘음",
    load: "원소 열넷 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 14; n += 1)
        for (let m = 2; m <= 6; m += 1) out.push([n, m]);
      return out;
    },
    test: (n, m) => {
      const t = partsT4(n, m);
      if (t.d < 2 || t.j < 1) return "고를 개수";
      if (solveT4(n, m) !== t.value) return "셈이 어긋남";
      if (t.value > 3000) return "개수가 큼";
      if (errorsT4(n, m).includes(t.value)) return "잘못해도 같음";
      if (solveT4(n + 1, m) === t.value || solveT4(n, m + 1) === t.value)
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m) => `${n}:${partsT4(n, m).d}`,
    same: (n, m) => [`T4:${n}:${partsT4(n, m).d}`],
    // 묶음 X2 의 바탕(원소마다의 칸)만 하고 Bᶜ⊂A 를 안 본 답
    drop: (n, m) => errorsT4(n, m)[0],
  },
  make(n, m) {
    const t = partsT4(n, m);
    return {
      branch:
        2 * t.j <= n - t.d
          ? "A∩B 의 원소가 D 밖의 절반 이하"
          : "A∩B 의 원소가 D 밖의 절반 넘음",
      slots: [n, m],
      answer: `$${t.value}$`,
      steps: [
        `$A-B$는 $${m}$의 배수 ${listMath(t.D)}의 집합이므로 이 $${t.d}$개는 $A$에만 속하고, 나머지 원소는 $A$에만 속할 수 없다.`,
        `$B^{C}\\subset A$이므로 $A$에도 $B$에도 속하지 않는 원소는 없다. 따라서 나머지 $${n - t.d}$개의 원소는 모두 $B$에 속하고 $B$는 $U$에서 $${m}$의 배수를 뺀 집합, $n(B)=${n - t.d}$이다.`,
        // fix205a 1: n(A)=n(A−B)+n(A∩B) 꼴(HC20208)을 쓰지 않고 원소를 세는 말로 쓴다.
        `$A$의 원소는 $A$에만 속하는 $${t.d}$개와 $B$에서 함께 고른 원소이다. $B$의 원소는 $${n - t.d}$개이므로 $A$의 원소도 $${n - t.d}$개가 되려면 $B$에서 $${t.j}$개를 고른다.`,
        `따라서 순서쌍 $(A, B)$의 개수는 $${"{}"}_{${n - t.d}}\\mathrm{C}_{${t.j}}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, m] = slots.map(int);
    return res(solveT4(n, m));
  },
});
