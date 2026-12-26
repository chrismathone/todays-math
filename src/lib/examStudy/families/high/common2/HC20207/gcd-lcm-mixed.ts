/**
 * HC20207 M5 — Bₘ∩Aₖ≠∅ 이고 Aₖ∩Aₙ=A_L 인 모든 자연수 k 의 값의 합(심화하 객관식 · 묶음 G — 검토 HC20207a 나-6 · 나-7 로 묶음 X · 심화중에서 옮김).
 * 첫 조건: m 의 약수 가운데 k 의 배수가 있다 — m 자신이 가장 큰 약수라 «k 가 m 의 약수»와 같다(약수 · 배수가 섞인 판단).
 * 둘째 조건: k 와 n 의 최소공배수가 L(앞 유형의 판단). 두 조건을 따로 바꾸어 함께 만족시키는 k 를 고른다.
 *
 * H3 와 다른 판단: H3 의 첫 조건은 합집합의 포함(공약수)이고, 이 유형은 약수의 집합과 배수의 집합이 만나는가를 «k 가 m 의
 * 약수»로 바꾼다. 같은 문항: (m, n, L) 이 같은 것.
 * 오답: 한 조건만 · 첫 조건을 거꾸로(k 가 m 의 배수) · 둘째 조건을 «곱이 L» · 합 대신 개수 · k 를 하나만 · k 하나를 빠뜨림 —
 * «이고» 를 «또는» 으로 봄 · 첫 조건을 빠뜨리고 둘째를 L 의 약수로 봄 — 그 설명대로 셈한 값. 한 조건만 본 값 하나는 보기에 든다
 * (늘 정답 이상이라 ⑤ 정답만 빼고 — 큰 오답 가운데 그 값을 먼저 고른다).
 */
import { int, need, res } from "../../check";
import { seat } from "../../more";
import { spec } from "../../spec";
import { DIVISORS, LCM } from "./pre";
import {
  distinctWrongs,
  divisors,
  factorTex,
  lcm,
  listMath,
  pickAt,
  sum,
  sumTex,
} from "./sets";

/** [m, n, L] */
type A = [number, number, number];
export function partsM5(m: number, n: number, L: number) {
  const c1 = divisors(m);
  const c2 = divisors(L).filter((k) => lcm(k, n) === L);
  const ks = c1.filter((k) => c2.includes(k));
  return { c1, c2, ks, value: sum(ks) };
}
export function wrongsM5(m: number, n: number, L: number): [number, string][] {
  const t = partsM5(m, n, L);
  const big = t.c2.filter((k) => k % m === 0);
  return [
    [
      sum(t.c1),
      `$A_{k}\\cap A_{${n}}=A_{${L}}$의 조건을 빠뜨리고 $${m}$의 양의 약수를 모두 더했다.`,
    ],
    [sum(t.c2), `$B_{${m}}\\cap A_{k}\\neq\\varnothing$의 조건을 빠뜨렸다.`],
    [
      sum(big),
      `$B_{${m}}\\cap A_{k}\\neq\\varnothing$을 $k$가 $${m}$의 배수인 것으로 보았다.`,
    ],
    [t.ks.length, "$k$의 값의 합 대신 개수를 구했다."],
    [L / n, `$A_{k}\\cap A_{${n}}=A_{${L}}$을 $k\\times ${n}=${L}$로 보았다.`],
    [Math.min(...t.ks), "조건을 만족시키는 $k$를 가장 작은 것 하나만 구했다."],
    [Math.max(...t.ks), "조건을 만족시키는 $k$를 가장 큰 것 하나만 구했다."],
    [
      sum(t.c1.filter((k) => L % k === 0)),
      `$A_{k}\\cap A_{${n}}=A_{${L}}$을 $k$가 $${L}$의 양의 약수인 것으로만 보았다.`,
    ],
    [
      t.value - Math.max(...t.ks),
      `가장 큰 $k=${Math.max(...t.ks)}$를 빠뜨렸다.`,
    ],
    [
      t.value - Math.min(...t.ks),
      `가장 작은 $k=${Math.min(...t.ks)}$를 빠뜨렸다.`,
    ],
    [
      sum([...new Set([...t.c1, ...t.c2])]),
      "두 조건 가운데 하나만 만족시키는 $k$까지 모두 더했다.",
    ],
    [
      sum(divisors(L)),
      `$B_{${m}}\\cap A_{k}\\neq\\varnothing$의 조건을 빠뜨리고 $A_{k}\\cap A_{${n}}=A_{${L}}$을 $k$가 $${L}$의 양의 약수인 것으로 보았다.`,
    ],
  ];
}
/**
 * 정답이 d 번째에 오도록 오답 넷을 고른다(`pickAt` 과 같다). 큰 오답 가운데 한 조건만 본 값을 먼저 둔다 — 보기는 수의
 * 차례로 서므로 정답의 자리는 그대로이고, 한 조건만 본 값이 보기에 든다.
 */
function pickM5(m: number, n: number, L: number): [number, string][] {
  const t = partsM5(m, n, L);
  const one = new Set([sum(t.c1), sum(t.c2)]);
  const all = distinctWrongs(wrongsM5(m, n, L), t.value);
  const lo = all.filter((w) => w[0] < t.value).sort((a, b) => b[0] - a[0]);
  const hi = all
    .filter((w) => w[0] > t.value)
    .sort(
      (a, b) => Number(one.has(b[0])) - Number(one.has(a[0])) || a[0] - b[0],
    );
  const d = seat([m, n, L]);
  if (lo.length < d || hi.length < 4 - d)
    return pickAt(wrongsM5(m, n, L), t.value, d);
  return [...lo.slice(0, d), ...hi.slice(0, 4 - d)];
}

export const gcdLcmMixed = spec<A>({
  key: "gcd-lcm-mixed",
  format: "객관식",
  difficulty: "심화하",
  title: "약수의 집합과 배수의 집합이 만나는 조건과 최소공배수의 조건",
  ability: "reasoning",
  plan: "Bₘ∩Aₖ≠∅ 를 «k 가 m 의 약수»로, Aₖ∩Aₙ=A_L 을 «k 와 n 의 최소공배수가 L» 로 따로 바꾼 뒤 두 조건을 함께 만족시키는 k 만 남긴다.",
  why: "m 의 약수 가운데 가장 큰 것은 m 이라 k 의 배수인 약수가 있으면 m 도 k 의 배수다 — 약수 · 배수의 조건을 수의 조건으로 바꾸어야 한다.",
  concepts: [2, 4, 5],
  pre: [DIVISORS, LCM],
  bundle: "G",
  prompt:
    "자연수 $n$의 배수 전체의 집합을 $A_{n}$, 양의 약수 전체의 집합을 $B_{n}$이라 하자. $B_{@}\\cap A_{k}\\neq\\varnothing$이고 $A_{k}\\cap A_{@}=A_{@}$인 모든 자연수 $k$의 값의 합은?",
  args: [],
  more: {
    domain:
      "m 은 12 ~ 96(약수 열둘 이하), n 은 2 ~ 30, L 은 n 의 배수로 120 이하",
    when: "k 가 둘 이상 · 각 조건만의 k 가 다른 조건에 걸러지는 것이 있다 · 오답 넷이 서로 다르고 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "k 가 둘 / 셋 이상",
    load: "m 의 약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 12; m <= 96; m += 1)
        for (let n = 2; n <= 30; n += 1)
          for (let L = n * 2; L <= 120; L += n) out.push([m, n, L]);
      const h = ([m, n, L]: A) => (m * 7 + n * 11 + L * 5) % 31;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (m, n, L) => {
      if (divisors(m).length > 12) return "약수가 많음";
      if (L % m === 0 || m % L === 0) return "m 과 L 이 약수 · 배수";
      const t = partsM5(m, n, L);
      if (t.ks.length < 2) return "k 가 적음";
      if (t.ks.length === t.c1.length || t.ks.length === t.c2.length)
        return "한 조건이 거르지 않음";
      const sol = (a: number, b: number, c: number) => partsM5(a, b, c).value;
      if (
        [sol(m + 1, n, L), sol(m, n + 1, L), sol(m, n, L + 1)].includes(t.value)
      )
        return "수 하나를 바꾸어도 같음";
      const w = pickM5(m, n, L);
      if (w.length < 4) return "오답이 모자람";
      if (w.filter(([x]) => x < t.value).length !== seat([m, n, L]))
        return "정답 자리를 못 맞춤";
      // 한 조건만 본 값은 늘 정답 이상이라 ⑤ 정답에서는 보기에 들 수 없다 — ⑤ 만 뺀다
      if (
        seat([m, n, L]) !== 4 &&
        !w.some(([x]) => x === sum(t.c1) || x === sum(t.c2))
      )
        return "한 조건만 본 값이 보기에 없음";
      return false;
    },
    count: 10,
    twin: (m, n, L) => `${m}:${n}:${L}`,
    // 남는 k 의 집합이 같으면 sandwich-multiple 과도 같은 문항이다(검토 HC20207a 나-4 · 116 과 165, 122 와 167, 123 과 172)
    same: (m, n, L) => [
      `M5:${m}:${n}:${L}`,
      `KS:${partsM5(m, n, L).ks.join(",")}`,
    ],
    // 묶음 G 의 바탕(약수 · 배수의 조건을 수의 조건으로)만 한 답 — m 의 약수를 모두 더한 값
    drop: (m, n, L) => `$${sum(partsM5(m, n, L).c1)}$`,
    audit: (m, n, L) => {
      const v = partsM5(m, n, L).value;
      return wrongsM5(m, n, L).some(([x]) => x === v) && "오답이 정답과 같다";
    },
  },
  make(m, n, L) {
    const t = partsM5(m, n, L);
    return {
      branch: t.ks.length > 2 ? "k 가 셋 이상" : "k 가 둘",
      slots: [m, n, L],
      answer: `$${t.value}$`,
      wrong: pickM5(m, n, L),
      steps: [
        `$B_{${m}}\\cap A_{k}\\neq\\varnothing$이면 $${m}$의 양의 약수 가운데 $k$의 배수가 있다. 그 양의 약수는 $${m}$을 나누므로 $${m}$도 $k$의 배수이다. 거꾸로 $k$가 $${m}$의 양의 약수이면 $${m}$이 두 집합에 모두 든다.`,
        `따라서 첫 조건은 $k$가 $${m}=${factorTex(m)}$의 양의 약수인 것이다.`,
        `$A_{k}\\cap A_{${n}}$은 $k$와 $${n}$의 최소공배수의 배수의 집합이므로, 둘째 조건은 $k$와 $${n}$의 최소공배수가 $${L}=${factorTex(L)}$인 것이다. 그런 $k$는 ${listMath(t.c2)}이다.`,
        `두 조건을 함께 만족시키는 $k$는 ${listMath(t.ks)}이다.`,
        `따라서 모든 $k$의 값의 합은 $${sumTex(t.ks)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [m, n, L] = slots.map(int);
    need([m, n, L].every((x) => x >= 1 && x <= 1000));
    // k 마다: m 의 약수 가운데 k 로 나누어떨어지는 것이 있는가, k 와 n 의 가장 작은 공배수가 L 인가
    let total = 0;
    for (let k = 1; k <= L; k += 1) {
      let meet = false;
      for (let d = 1; d <= m && !meet; d += 1)
        if (m % d === 0 && d % k === 0) meet = true;
      if (!meet) continue;
      let c = Math.max(k, n);
      while (c % k || c % n) c += 1;
      if (c === L) total += k;
    }
    return res(total);
  },
});
