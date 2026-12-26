/**
 * HC20207 B1 — Aₖ 를 k 의 배수의 집합이라 할 때 Aₘ∩Aₙ=A_k 인 k(기본 객관식 · 묶음 M).
 * 두 수의 공배수는 최소공배수의 배수이므로 k 는 최소공배수다.
 *
 * 두 수는 서로소가 아니고(곱과 최소공배수가 달라야 한다) 어느 하나가 다른 하나의 배수도 아니다(큰 수가 답이 되지 않게).
 * 같은 문항: 두 수를 최대공약수로 나눈 쌍이 같은 것(상수배) · 두 수를 맞바꾼 것.
 * 정답 번호에 ⑤ 가 없다: 정답이 가장 큰 보기이면 곱 · 다음 공배수(최소를 따지게 하는 보기)를 넣을 수 없다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import { factor, factorTex, gcd, lcm, pickAt } from "./sets";

/** [m, n] (m<n) */
type A = [number, number];
export function wrongsB1(m: number, n: number): [number, string][] {
  const g = gcd(m, n);
  return [
    [m * n, `최소공배수 대신 두 수의 곱 $${m}\\times ${n}$을 썼다.`],
    [g, "최소공배수 대신 최대공약수를 구했다."],
    [n, `큰 수 $${n}$의 배수가 모두 $${m}$의 배수라고 보았다.`],
    [lcm(m, n) * 2, "가장 작은 공배수 대신 그 다음 공배수를 골랐다."],
    [m, `작은 수 $${m}$의 배수의 집합이 교집합이라고 보았다.`],
    [m + n, "공배수 대신 두 수의 합을 썼다."],
    [lcm(m, n) * 3, "가장 작은 공배수 대신 세 번째 공배수를 골랐다."],
    [
      m * n * g,
      `최소공배수를 두 수의 곱에 최대공약수 $${g}$를 곱한 값으로 보았다.`,
    ],
  ];
}

export const multipleCapLcm = spec<A>({
  key: "multiple-cap-lcm",
  format: "객관식",
  difficulty: "기본",
  title: "배수의 집합의 교집합",
  ability: "understanding",
  plan: "두 수의 공배수를 늘어놓아 보고, 공배수가 최소공배수의 배수임을 써서 교집합을 한 배수의 집합으로 나타낸다.",
  why: "Aₘ∩Aₙ 은 m 과 n 의 공배수의 집합이고, 공배수는 최소공배수의 배수이다 — 두 수의 곱이 아니다.",
  concepts: [1, 2],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "M",
  prompt:
    "자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $A_{@}\\cap A_{@}=A_{n}$을 만족시키는 자연수 $n$의 값은?",
  args: [],
  more: {
    domain:
      "m < n ≤ 60, 최소공배수 180 이하, 최대공약수 2 이상, 어느 하나가 다른 하나의 배수가 아님",
    when: "곱 · 최대공약수 · 큰 수가 모두 최소공배수와 다르다.",
    branch: "최소공배수의 소인수 둘 / 셋",
    load: "두 수",
    each: () => {
      const out: A[] = [];
      for (let m = 4; m <= 40; m += 1)
        for (let n = m + 1; n <= 60; n += 1) out.push([m, n]);
      const key = ([m, n]: A) => (m * 7 + n * 3) % 11;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (m, n) => {
      const g = gcd(m, n);
      if (g < 2) return "서로소";
      if (n % m === 0) return "한쪽이 다른 쪽의 배수";
      if (lcm(m, n) > 180) return "최소공배수가 큼";
      if (
        wrongsB1(m, n)
          .slice(0, 3)
          .some(([w]) => w === lcm(m, n))
      )
        return "잘못해도 같음";
      return false;
    },
    count: 10,
    twin: (m, n) => `${m / gcd(m, n)}:${n / gcd(m, n)}`,
    same: (m, n) => [`B1:${m / gcd(m, n)}:${n / gcd(m, n)}`],
    drop: (m, n) => m * n,
    audit: (m, n) =>
      wrongsB1(m, n)
        .slice(0, 3)
        .some(([w]) => w === lcm(m, n)) &&
      "곱 · 최대공약수 · 큰 수가 정답과 같다",
  },
  make(m, n) {
    const L = lcm(m, n);
    return {
      branch: factor(L).length >= 3 ? "소인수 셋" : "소인수 둘",
      slots: [m, n],
      answer: `$${L}$`,
      // 정답은 ① ~ ④ 에만 둔다 — 가장 큰 보기이면 곱과 다음 공배수를 보기에 넣을 수 없다(검토 HC20207a 가-5).
      wrong: pickAt(wrongsB1(m, n), L, (m + n * 2) % 4),
      steps: [
        `$A_{${m}}\\cap A_{${n}}$은 $${m}$의 배수이면서 $${n}$의 배수인 수, 곧 $${m}$과 $${n}$의 공배수의 집합이다.`,
        `$${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 $${m}$과 $${n}$의 최소공배수는 $${factorTex(L)}=${L}$이다.`,
        `두 수의 공배수는 최소공배수의 배수이므로 $A_{${m}}\\cap A_{${n}}=A_{${L}}$이다.`,
        `따라서 $n=${L}$이다.`,
      ],
    };
  },
  check(slots) {
    const [m, n] = slots.map(int);
    need(m >= 2 && n >= 2);
    // 공배수를 작은 것부터 찾아 가장 작은 것을 고른다
    let k = 1;
    while (k % m || k % n) k += 1;
    return res(k);
  },
});
