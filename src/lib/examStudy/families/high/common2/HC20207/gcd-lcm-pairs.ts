/**
 * HC20207 T1 — Aₐ∩A_b=A_L 이고 Bₐ∩B_b=B_g 인 자연수의 순서쌍 (a, b) 에 대하여 a+b 의 최솟값 · 모든 a 의 값의 합
 * (심화상 단답형 · 묶음 M).
 * 두 조건을 «최소공배수가 L, 최대공약수가 g» 로 바꾸고(얽힘 하나), a=gu · b=gv 로 놓으면 u, v 는 서로소이고 uv=L/g 다(얽힘 둘).
 * 그래서 L/g 의 소인수마다 그 거듭제곱 전체가 u 나 v 가운데 한쪽으로 간다 — 소인수마다 갈래가 둘.
 * 꼴 0: a+b=g(u+v) 의 최솟값 — 서로소인 두 수로 가르는 가운데 합이 가장 작은 것. 꼴 1: 모든 a 의 합 g·Π(1+pᵉ).
 *
 * 같은 문항: 꼴과 L/g 가 같은 것(g 만 다르면 답이 g 배일 뿐이다). 설계표는 묶음 M · D — 칸이 하나라 첫 판단인 M 에 둔다.
 * 흔한 잘못(곱 ab=gL 만 씀 · 서로소를 빠뜨림 · g 를 곱하지 않음 · 순서쌍을 한 번만 셈)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { GCD, LCM } from "./pre";
import { divisors, factor, factorTex, gcd, lcm, sum } from "./sets";

/** [꼴, g, L] */
type A = [number, number, number];
const ASK = ["$a+b$의 최솟값", "모든 $a$의 값의 합"];
/** L/g 를 서로소인 u, v 로 가르는 모든 순서쌍 */
function splits(r: number) {
  return divisors(r)
    .filter((u) => gcd(u, r / u) === 1)
    .map((u) => [u, r / u] as const);
}
export function partsT1(form: number, g: number, L: number) {
  const r = L / g;
  const sp = splits(r);
  const value =
    form === 0
      ? Math.min(...sp.map(([u, v]) => g * (u + v)))
      : sum(sp.map(([u]) => g * u));
  const allDiv = divisors(r).map((u) => [u, r / u] as const);
  return {
    r,
    sp,
    value,
    errors:
      form === 0
        ? {
            // 서로소를 빠뜨리고 uv=L/g 만
            noCoprime: Math.min(...allDiv.map(([u, v]) => g * (u + v))),
            // 곱 ab=gL 만 — a, b 가 g 의 배수인 것도 빠뜨림
            product: Math.min(...divisors(g * L).map((a) => a + (g * L) / a)),
            // a=g, b=L 하나만
            ends: g + L,
          }
        : {
            noCoprime: sum(allDiv.map(([u]) => g * u)),
            noG: sum(sp.map(([u]) => u)),
            // 순서쌍을 한 번만(a<b)
            once: sum(sp.filter(([u, v]) => u < v).map(([u]) => g * u)),
            product: sum(divisors(g * L)),
          },
  };
}

export const gcdLcmPairs = spec<A>({
  key: "gcd-lcm-pairs",
  format: "단답형",
  difficulty: "심화상",
  title: "최소공배수와 최대공약수가 함께 주어질 때 두 수의 순서쌍",
  ability: "reasoning",
  plan: "두 조건을 최소공배수 · 최대공약수로 바꾸고, a=gu · b=gv 에서 u, v 가 서로소이고 uv=L/g 임을 써서 L/g 의 소인수마다 어느 쪽으로 가는지로 순서쌍을 모두 구한다.",
  why: "최대공약수가 g 이면 g 로 나눈 두 몫은 서로소다 — 그래서 L/g 의 같은 소인수가 두 몫에 나뉘어 들 수 없다.",
  concepts: [2, 4],
  pre: [GCD, LCM],
  bundle: "M",
  prompt: ASK.map(
    (a) =>
      `자연수 $n$의 배수 전체의 집합을 $A_{n}$, 양의 약수 전체의 집합을 $B_{n}$이라 하자. $A_{a}\\cap A_{b}=A_{@}$, $B_{a}\\cap B_{b}=B_{@}$를 만족시키는 자연수의 순서쌍 $(a, b)$에 대하여 ${a}을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "g 는 2 ~ 12, L/g 는 서로 다른 소인수 둘 이상, L 은 360 이하",
    when: "흔한 잘못의 값이 정답과 다르다 · g, L 을 1 키우면 값이 달라진다(답이 없어지거나 바뀐다).",
    branch: "a+b 의 최솟값 / 모든 a 의 합",
    load: "순서쌍 여덟 이하",
    each: () => {
      const out: A[] = [];
      for (const f of [0, 1])
        for (let g = 2; g <= 12; g += 1)
          for (let L = g * 6; L <= 360; L += g) out.push([f, g, L]);
      const h = ([f, g, L]: A) =>
        ((f * 31 + g * 17 + L * 7 + 11) * 2654435761) % 1000003;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (form, g, L) => {
      const r = L / g;
      const w = factor(r).length;
      if (w < 2 || w > 3) return "소인수의 수";
      // g 와 L/g 가 소인수를 함께 가지는 것이 하나 이상(지수를 따져야 한다)
      if (gcd(g, r) === 1) return "g 와 L/g 가 서로소";
      const t = partsT1(form, g, L);
      if (Object.values(t.errors).includes(t.value)) return "잘못해도 같음";
      const tryT1 = (a: number, b: number) => {
        try {
          return solveT1(form, a, b);
        } catch {
          return undefined;
        }
      };
      const near = [tryT1(g + 1, L), tryT1(g, L + 1)];
      if (near.includes(t.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (form, g, L) => `${form}:${L / g}`,
    same: (form, g, L) => [`T1:${form}:${L / g}`],
    // 묶음 M 의 바탕(교집합 → 최소공배수)만 하고 최대공약수의 조건(서로소)을 빼고 푼 값
    drop: (form, g, L) => `$${partsT1(form, g, L).errors.noCoprime}$`,
  },
  make(form, g, L) {
    const t = partsT1(form, g, L);
    const ps = factor(t.r);
    const list = t.sp.map(([u, v]) => `(${g * u}, ${g * v})`).join(", ");
    const last =
      form === 0
        ? (() => {
            const best = t.sp.reduce((x, y) =>
              x[0] + x[1] <= y[0] + y[1] ? x : y,
            );
            return `$a+b=${g}(u+v)$이므로 $u+v$가 가장 작은 $u=${best[0]}$, $v=${best[1]}$에서 최솟값은 $${g}\\times${best[0] + best[1]}=${t.value}$이다.`;
          })()
        : `모든 $a$의 값의 합은 $${t.sp.map(([u]) => g * u).join("+")}=${t.value}$이다.`;
    return {
      branch: form === 0 ? "a+b 의 최솟값" : "모든 a 의 합",
      form,
      slots: [L, g],
      answer: `$${t.value}$`,
      steps: [
        `$A_{a}\\cap A_{b}$는 $a$, $b$의 최소공배수의 배수의 집합이고, $B_{a}\\cap B_{b}$는 $a$, $b$의 최대공약수의 양의 약수의 집합이다. 따라서 $a$, $b$의 최소공배수는 $${L}$, 최대공약수는 $${g}$이다.`,
        `$a=${g}u$, $b=${g}v$라 하면 $u$, $v$는 서로소이고 $${g}uv=${L}$, 곧 $uv=${t.r}=${factorTex(t.r)}$이다.`,
        `$u$, $v$가 서로소이므로 ${ps.map(([p, e]) => `$${e > 1 ? `${p}^{${e}}` : p}$`).join(", ")}는 각각 통째로 $u$나 $v$ 가운데 한쪽에 든다.`,
        `따라서 순서쌍 $(a, b)$는 $${list}$이다.`,
        last,
      ],
    };
  },
  check(slots, form) {
    const [L, g] = slots.map(int);
    return res(solveT1(form, g, L));
  },
});
/** a, b 를 하나씩 넣어 최소공배수 · 최대공약수가 L, g 인 순서쌍을 모두 찾는다 */
function solveT1(form: number, g: number, L: number) {
  need(g >= 1 && L >= 1 && L <= 2000);
  const pairs: [number, number][] = [];
  for (let a = 1; a <= L; a += 1)
    if (L % a === 0)
      for (let b = 1; b <= L; b += 1)
        if (L % b === 0 && lcm(a, b) === L && gcd(a, b) === g)
          pairs.push([a, b]);
  need(pairs.length > 0, "순서쌍이 없다");
  return form === 0
    ? Math.min(...pairs.map(([a, b]) => a + b))
    : sum(pairs.map(([a]) => a));
}
