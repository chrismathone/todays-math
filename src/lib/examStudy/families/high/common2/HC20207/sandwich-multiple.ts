/**
 * HC20207 H3 — Aₘ∪Aₙ⊂Aₖ 이고 Aₖ∩Aₚ=A_q 인 모든 자연수 k 의 값의 합(심화하 객관식 · 묶음 G).
 * 첫 조건은 «k 가 m, n 의 공약수», 곧 최대공약수 G 의 약수. 둘째 조건은 «k 와 p 의 최소공배수가 q». 두 조건을 따로 바꾸어
 * 함께 만족시키는 k 를 고른다.
 *
 * 설계표는 묶음 M · U 다 — 검토 HC20207a 나-6 으로 약수 · 배수 조건의 k 를 고르는 유형 넷(H1 · H2 · H3 · M5)을 묶음 G 하나로 모았다.
 * 같은 문항: (G, p, q) 가 같은 것(m, n 을 맞바꾸거나 최대공약수가 같은 다른 짝).
 * 오답: 한 조건만 · 포함을 거꾸로(최소공배수의 약수) · 둘째 조건을 «곱이 q» 로 봄 · 한 수의 약수만 · 합 대신 개수 ·
 * k 를 하나만 · k 하나를 빠뜨림 — 그 설명대로 셈한 값. 한 조건만 본 값 하나는 보기에 든다(늘 정답 이상이라 ⑤ 정답만 빼고).
 * 정답 ① 은 정답보다 큰 오답 넷이 서야 해서 드물다(test · audit 를 지나는 것 넷) — 그 하나를 맨 앞에 둔다.
 */
import { int, need, res } from "../../check";
import { seat } from "../../more";
import { spec } from "../../spec";
import { GCD_DIVISORS, LCM } from "./pre";
import {
  divisors,
  factorTex,
  gcd,
  lcm,
  listMath,
  pickAt,
  sum,
  sumTex,
} from "./sets";

/** [m, n, p, q] */
type A = [number, number, number, number];
export function partsH3(m: number, n: number, p: number, q: number) {
  const G = gcd(m, n);
  const c1 = divisors(G);
  const c2 = divisors(q).filter((k) => lcm(k, p) === q);
  const ks = c1.filter((k) => c2.includes(k));
  return { G, c1, c2, ks, value: sum(ks) };
}
export function wrongsH3(
  m: number,
  n: number,
  p: number,
  q: number,
): [number, string][] {
  const t = partsH3(m, n, p, q);
  return [
    [
      sum(t.c1),
      `$A_{k}\\cap A_{${p}}=A_{${q}}$의 조건을 빠뜨리고 $${t.G}$의 양의 약수를 모두 더했다.`,
    ],
    [sum(t.c2), `$A_{${m}}\\cup A_{${n}}\\subset A_{k}$의 조건을 빠뜨렸다.`],
    [
      sum(divisors(lcm(m, n)).filter((k) => t.c2.includes(k))),
      `포함을 거꾸로 보아 $k$를 $${m}$, $${n}$의 최소공배수 $${lcm(m, n)}$의 양의 약수로 보았다.`,
    ],
    [
      sum(divisors(m).filter((k) => t.c2.includes(k))),
      `$k$를 $${m}$의 양의 약수로만 보았다.`,
    ],
    [t.ks.length, "$k$의 값의 합 대신 개수를 구했다."],
    [q / p, `$A_{k}\\cap A_{${p}}=A_{${q}}$를 $k\\times ${p}=${q}$로 보았다.`],
    [Math.min(...t.ks), "조건을 만족시키는 $k$를 가장 작은 것 하나만 구했다."],
    [Math.max(...t.ks), "조건을 만족시키는 $k$를 가장 큰 것 하나만 구했다."],
    [
      sum(t.c1.filter((k) => q % k === 0)),
      `$A_{k}\\cap A_{${p}}=A_{${q}}$를 $k$가 $${q}$의 양의 약수인 것으로만 보았다.`,
    ],
    [
      t.value - Math.max(...t.ks),
      `가장 큰 $k=${Math.max(...t.ks)}$를 빠뜨렸다.`,
    ],
    [
      t.value - Math.min(...t.ks),
      `가장 작은 $k=${Math.min(...t.ks)}$를 빠뜨렸다.`,
    ],
  ];
}

export const sandwichMultiple = spec<A>({
  key: "sandwich-multiple",
  format: "객관식",
  difficulty: "심화하",
  title: "배수의 집합의 두 조건을 함께 만족시키는 수",
  ability: "reasoning",
  plan: "합집합의 포함은 «두 수가 모두 k 의 배수» 로, 교집합은 «최소공배수가 q» 로 따로 바꾼 뒤 두 조건을 함께 만족시키는 k 만 남긴다.",
  why: "Aₘ∪Aₙ⊂Aₖ 는 k 가 공약수라는 뜻이고 Aₖ∩Aₚ=A_q 는 최소공배수의 조건이다 — 한 조건만 보면 k 가 남는다.",
  concepts: [2, 4],
  pre: [GCD_DIVISORS, LCM],
  bundle: "G",
  prompt:
    "자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $A_{@}\\cup A_{@}\\subset A_{k}$이고 $A_{k}\\cap A_{@}=A_{@}$인 모든 자연수 $k$의 값의 합은?",
  args: [],
  more: {
    domain:
      "m · n 은 12 ~ 90(최대공약수 6 이상, 어느 하나가 다른 하나의 배수가 아님), p 는 2 ~ 30, q 는 p 의 배수로 120 이하",
    when: "k 가 둘 이상 · 각 조건만의 k 가 다른 조건에 걸러지는 것이 있다 · 오답 넷이 서로 다르고 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "k 가 둘 / 셋 이상",
    load: "최대공약수의 약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 12; m <= 90; m += 2)
        for (let n = m + 1; n <= 90; n += 1)
          for (let p = 2; p <= 30; p += 1)
            for (let q = p * 2; q <= 120; q += p) out.push([m, n, p, q]);
      const h = ([m, n, p, q]: A) => (m * 7 + n * 11 + p * 5 + q * 3) % 31;
      // 정답 ① 인 조건은 넷뿐이고 차례의 뒤에 있다 — 하나를 맨 앞에 둔다(검토 HC20207a 나-8)
      // 같은 짝(최대공약수 · p · q)의 다른 후보는 뺀다 — 정답 번호가 덜 쓰인 짝이 먼저 뽑혀 이 후보를 밀어낸다
      const pinTwin = `${gcd(60, 90)}:16:48`;
      return [
        [60, 90, 16, 48] as A,
        ...out
          .filter(([m, n, p, q]) => `${gcd(m, n)}:${p}:${q}` !== pinTwin)
          .sort((x, y) => h(x) - h(y)),
      ];
    },
    test: (m, n, p, q) => {
      const G = gcd(m, n);
      if (G < 6 || n % m === 0) return "최대공약수";
      if (divisors(G).length > 12) return "약수가 많음";
      const t = partsH3(m, n, p, q);
      if (t.ks.length < 2) return "k 가 적음";
      if (t.ks.length === t.c1.length || t.ks.length === t.c2.length)
        return "한 조건이 거르지 않음";
      const sol = (a: number, b: number, c: number, d: number) =>
        partsH3(a, b, c, d).value;
      if (
        [
          sol(m + 1, n, p, q),
          sol(m, n + 1, p, q),
          sol(m, n, p + 1, q),
          sol(m, n, p, q + 1),
        ].includes(t.value)
      )
        return "수 하나를 바꾸어도 같음";
      const w = pickAt(wrongsH3(m, n, p, q), t.value, seat([m, n, p, q]));
      if (w.length < 4) return "오답이 모자람";
      if (w.filter(([x]) => x < t.value).length !== seat([m, n, p, q]))
        return "정답 자리를 못 맞춤";
      // 한 조건만 본 값은 늘 정답 이상이라 ⑤ 정답에서는 보기에 들 수 없다 — ⑤ 만 뺀다
      if (
        seat([m, n, p, q]) !== 4 &&
        !w.some(([x]) => x === sum(t.c1) || x === sum(t.c2))
      )
        return "한 조건만 본 값이 보기에 없음";
      return false;
    },
    count: 10,
    twin: (m, n, p, q) => `${gcd(m, n)}:${p}:${q}`,
    same: (m, n, p, q) => [
      `H3:${gcd(m, n)}:${p}:${q}`,
      `KS:${partsH3(m, n, p, q).ks.join(",")}`,
    ],
    // 묶음 G 의 바탕(합집합의 포함 → 최대공약수의 약수)만 한 답
    drop: (m, n, p, q) => `$${sum(partsH3(m, n, p, q).c1)}$`,
    audit: (m, n, p, q) => {
      const v = partsH3(m, n, p, q).value;
      return (
        wrongsH3(m, n, p, q).some(([x]) => x === v) && "오답이 정답과 같다"
      );
    },
  },
  make(m, n, p, q) {
    const t = partsH3(m, n, p, q);
    return {
      branch: t.ks.length > 2 ? "k 가 셋 이상" : "k 가 둘",
      slots: [m, n, p, q],
      answer: `$${t.value}$`,
      wrong: pickAt(wrongsH3(m, n, p, q), t.value, seat([m, n, p, q])),
      steps: [
        `$A_{${m}}\\cup A_{${n}}\\subset A_{k}$이려면 $${m}$과 $${n}$이 모두 $k$의 배수, 곧 $k$는 두 수의 공약수이다. $${m}=${factorTex(m)}$, $${n}=${factorTex(n)}$이므로 최대공약수는 $${t.G}$이고, $k$는 $${t.G}$의 양의 약수 ${listMath(t.c1)}이다.`,
        `$A_{k}\\cap A_{${p}}$는 $k$와 $${p}$의 최소공배수의 배수의 집합이므로, 둘째 조건은 $k$와 $${p}$의 최소공배수가 $${q}=${factorTex(q)}$인 것이다. 그런 $k$는 ${listMath(t.c2)}이다.`,
        `두 조건을 함께 만족시키는 $k$는 ${listMath(t.ks)}이다.`,
        `따라서 모든 $k$의 값의 합은 $${sumTex(t.ks)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [m, n, p, q] = slots.map(int);
    need([m, n, p, q].every((x) => x >= 1 && x <= 1000));
    // k 마다: m, n 이 모두 k 로 나누어떨어지고, k 와 p 의 가장 작은 공배수가 q 인가
    let total = 0;
    for (let k = 1; k <= Math.min(m, n); k += 1) {
      if (m % k || n % k) continue;
      let c = Math.max(k, p);
      while (c % k || c % p) c += 1;
      if (c === q) total += k;
    }
    return res(total);
  },
});
