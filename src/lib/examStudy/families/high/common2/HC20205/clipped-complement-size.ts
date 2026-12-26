/**
 * HC20205 M3 — U={x | x 는 |x|≤N 인 정수} 의 부분집합 A={x | x∈U, |x−a|≤r} 에서 n(Aᶜ)≤m 인 정수 a 의 개수(심화중
 * 객관식 · 묶음 IC).
 *
 * 판단 둘 이상(심화중): ① n(Aᶜ)≤m 을 n(A)=n(U)−n(Aᶜ) 로 바꾸어 n(A)≥k(k=2N+1−m) — 부등호가 뒤집힌다 ② A 는 a−r ~ a+r
 * 의 정수 가운데 U 안의 것이라, a 가 U 의 끝에 가까우면 U 밖으로 나간 만큼 줄어든다 — 가운데(2r+1 개) · 오른쪽으로 잘림 ·
 * 왼쪽으로 잘림 세 경우로 나누어 a 의 범위를 모은다. k ≤ 2r 이라 잘린 경우가 꼭 답에 든다.
 * 같은 문항: N · r · m 이 같은 것. 흔한 잘못: 가운데 경우만 · n(Aᶜ)=m 만 · n(U) 를 2N 으로 · |x−a|<r 로 · 끝 등호 — 모두 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ } from "./pre";
import { distinctWrongs, pickAt } from "./sets";

/** [N, r, m] */
type A = [number, number, number];
/** n(A) — U=[−N, N] 의 정수 가운데 |x−a|≤r 인 것의 개수 */
const sizeA = (n: number, r: number, a: number) =>
  Math.max(0, Math.min(n, a + r) - Math.max(-n, a - r) + 1);
/** 발문의 세 수로 정수 a 를 넉넉한 범위에서 모두 보아 n(Aᶜ)≤m 인 것을 센다 */
export function solveM3(n: number, r: number, m: number, nU = 2 * n + 1) {
  need(n >= 1 && r >= 0 && n <= 40 && r <= 40);
  let c = 0;
  for (let a = -n - r - 5; a <= n + r + 5; a += 1)
    if (nU - sizeA(n, r, a) <= m) c += 1;
  return c;
}
export function partsM3(n: number, r: number, m: number) {
  const k = 2 * n + 1 - m;
  const lo = -n - r - 1 + k;
  const hi = n + r + 1 - k;
  return {
    k,
    lo,
    hi,
    inner: [-n + r, n - r] as const,
    value: solveM3(n, r, m),
  };
}
export function wrongsM3(n: number, r: number, m: number): [number, string][] {
  const t = partsM3(n, r, m);
  const eqOnly = (() => {
    let c = 0;
    for (let a = -n - r - 5; a <= n + r + 5; a += 1)
      if (2 * n + 1 - sizeA(n, r, a) === m) c += 1;
    return c;
  })();
  // U 에서 0 을 빠뜨린 채 A 밖에 남는 정수를 센 답 — 실수를 끝까지 적용한다(fix205a 2)
  const noZero = (() => {
    let c = 0;
    for (let a = -n - r - 5; a <= n + r + 5; a += 1) {
      let out = 0;
      for (let x = -n; x <= n; x += 1)
        if (x !== 0 && Math.abs(x - a) > r) out += 1;
      if (out <= m) c += 1;
    }
    return c;
  })();
  return [
    [2 * n - 2 * r + 1, "$A$가 $U$ 안에 다 드는 가운데 경우만 셌다."],
    [eqOnly, "$n(A^{C})=" + m + "$인 경우만 셌다."],
    [noZero, "$U$의 원소를 셀 때 $0$을 빠뜨렸다."],
    [solveM3(n, r - 1, m), "$|x-a|<" + r + "$로 보아 끝의 정수를 뺐다."],
    [t.value - 2, "$a$의 범위의 양 끝을 뺐다."],
    [t.value + 2, "$a$의 범위를 양쪽으로 하나씩 넓게 잡았다."],
    [
      t.value + 2 * n - 2 * r + 1,
      "가운데 경우의 $a$를 잘린 경우와 겹쳐 두 번 셌다.",
    ],
    [
      Math.min(t.hi, n) - Math.max(t.lo, -n) + 1,
      "$a$도 $U$의 원소인 것만 셌다.",
    ],
    [t.value - 1, "$a$의 범위의 한쪽 끝을 뺐다."],
    [2 * n + 2 * r + 1, "$A$가 공집합만 아니면 된다고 보았다."],
  ];
}

export const clippedComplementSize = spec<A>({
  key: "clipped-complement-size",
  format: "객관식",
  difficulty: "심화중",
  title: "여집합의 원소의 개수가 주어질 때 잘리는 구간의 중심",
  ability: "reasoning",
  plan: "A 가 U 안에 다 드는 경우와 U 의 끝에서 잘리는 경우로 나누어, 경우마다 A 밖에 남는 정수를 세어 a 의 범위를 모은다.",
  why: "여집합의 원소는 U 에서 A 밖에 남는 정수이고, 구간이 U 밖으로 나가면 그만큼 A 가 줄어 남는 정수가 늘어난다.",
  concepts: [2, 7],
  pre: [ABS_INEQ],
  bundle: "IC",
  prompt:
    "전체집합 $U=\\{x\\mid |x|\\le @,\\ x\\text{는 정수}\\}$의 부분집합 $A=\\{x\\mid |x-a|\\le @,\\ x\\in U\\}$에 대하여 $n(A^{C})\\le @$를 만족시키는 정수 $a$의 개수는?",
  args: [],
  more: {
    domain: "N 5 ~ 12, r 2 ~ N−1, k=2N+1−m 은 1 ~ 2r",
    when: "잘린 경우가 답에 든다(k ≤ 2r) · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "k 가 r 이하 / r 보다 큼",
    load: "경우 셋",
    // 재검토(HC20205b): 검토를 지난 열(175~184)을 그대로 둔다. 차시의 앞 유형을 고치면 정답 번호 셈(places)이 바뀌어
    // 고르는 것이 달라지므로 그 열만 옛 차례로 낸다(옛 범위: n 5 ~ 12, r 2 ~ n−1, 잘리는 칸 1 ~ 2r).
    each: (): A[] => [
      [11, 3, 17],
      [9, 8, 14],
      [7, 4, 10],
      [6, 3, 11],
      [5, 4, 5],
      [7, 5, 13],
      [9, 7, 11],
      [9, 5, 18],
      [8, 2, 13],
      [8, 3, 16],
    ],
    test: (n, r, m) => {
      const t = partsM3(n, r, m);
      if (t.k < 1 || t.k > 2 * r) return "잘리지 않음";
      if (t.value !== t.hi - t.lo + 1) return "범위 셈이 어긋남";
      // 묶음의 판단을 빠뜨린 넷(가운데만 · 같음만 · n(U) · 끝)은 꼭 정답과 달라야 한다 — 나머지는 보기 고를 때 거른다
      if (
        wrongsM3(n, r, m)
          .slice(0, 4)
          .some(([w]) => w === t.value)
      )
        return "잘못해도 같음";
      if (
        distinctWrongs(
          wrongsM3(n, r, m).filter(([w]) => w > 0),
          t.value,
        ).length < 4
      )
        return "오답이 모자람";
      if (
        solveM3(n + 1, r, m) === t.value ||
        solveM3(n, r + 1, m) === t.value ||
        solveM3(n, r, m + 1) === t.value
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    // N 만 키우고 m 을 2 씩 키운 것은 n(A) 의 조건 k 가 같아 풀이가 같다 — r · k 로 묶는다
    twin: (n, r, m) => `${r}:${2 * n + 1 - m}`,
    same: (n, r, m) => [`M3:${r}:${2 * n + 1 - m}`],
    // 묶음 IC 의 바탕(여집합의 개수를 바꿈)만 하고 잘리는 경우를 안 본 답
    drop: (n, r) => 2 * n - 2 * r + 1,
    audit: (n, r, m) =>
      wrongsM3(n, r, m)[0][0] === partsM3(n, r, m).value &&
      "가운데만 센 오답이 정답과 같다",
  },
  make(n, r, m) {
    const t = partsM3(n, r, m);
    const cut = t.k <= r;
    return {
      branch: cut ? "k 가 r 이하" : "k 가 r 보다 큼",
      slots: [n, r, m],
      answer: `$${t.value}$`,
      wrong: pickAt(
        wrongsM3(n, r, m).filter(([w]) => w > 0),
        t.value,
        n * 3 + r + m * 2,
      ),
      // fix205a 1 · 21: 개수 공식(n(Aᶜ)=n(U)−n(A) — 뒤 차시) 대신 경우마다 A 밖에 남는 정수를 늘어놓아 센다.
      steps: [
        `$U$는 $${-n}$부터 $${n}$까지의 정수의 집합이고, $A$는 $a-${r}\\le x\\le a+${r}$인 정수 가운데 $U$에 속하는 것이다. $A^{C}$의 원소는 $U$의 원소 가운데 $A$ 밖에 남는 정수이다.`,
        `$${t.inner[0]}\\le a\\le ${t.inner[1]}$이면 $A$가 $U$ 안에 다 든다. $A$ 밖에 남는 정수는 $${-n}$부터 $a-${r + 1}$까지와 $a+${r + 1}$부터 $${n}$까지의 $${2 * n - 2 * r}$개이므로 조건을 만족시킨다.`,
        `$${t.inner[1]}<a\\le ${n + r}$이면 $A$는 $a-${r}$부터 $${n}$까지의 정수이고, $A$ 밖에 남는 정수는 $${-n}$부터 $a-${r + 1}$까지의 $a+${n - r}$개이다. $a+${n - r}\\le ${m}$에서 $a\\le ${t.hi}$이다. $a>${n + r}$이면 $A=\\varnothing$이라 $A^{C}=U$의 원소가 $${2 * n + 1}$개이므로 조건에 맞지 않는다.`,
        `$${-n - r}\\le a<${t.inner[0]}$이면 $A$는 $${-n}$부터 $a+${r}$까지의 정수이고, $A$ 밖에 남는 정수는 $a+${r + 1}$부터 $${n}$까지의 $${n - r}-a$개이다. $${n - r}-a\\le ${m}$에서 $a\\ge ${t.lo}$이다. $a<${-n - r}$이어도 $A=\\varnothing$이라 조건에 맞지 않는다.`,
        `따라서 $${t.lo}\\le a\\le ${t.hi}$이고, 정수 $a$의 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, r, m] = slots.map(int);
    return res(solveM3(n, r, m));
  },
});
