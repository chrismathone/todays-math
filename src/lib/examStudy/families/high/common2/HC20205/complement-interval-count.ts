/**
 * HC20205 A2 — 정수로 된 전체집합에서 이차부등식의 해집합 A 의 여집합의 원소의 개수(응용 단답형). A 가 p ≤ x ≤ q 이면
 * Aᶜ 는 x < p 또는 x > q 인 U 의 원소 — 끝의 등호가 뒤집힌다. A 가 p < x < q 이면 Aᶜ 에 p, q 가 든다.
 *
 * 부등호 ≥ · > 꼴은 두지 않는다 — Aᶜ 가 두 근 사이가 되어 U 의 끝이 답에 닿지 않는다(쓸모없는 조건).
 * 같은 문항: 부등호 · 두 근의 간격 · U 의 끝까지의 두 간격(작은 쪽부터) — 옮김과 x → −x 를 같게 본다.
 * 흔한 잘못: 등호를 그대로 둠(±2) · A 의 원소의 개수를 셈 — 모두 정답과 다르다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";
import { rosterTex, signed, span } from "./sets";

/** [부등호(0 ≤ · 1 <), U 의 아래 끝, 위 끝, 작은 근, 큰 근] */
type A = [number, number, number, number, number];
const REL = ["\\le", "<"];
export function partsA2(
  s: number,
  lo: number,
  hi: number,
  p: number,
  q: number,
) {
  const U = span(lo, hi);
  const a = U.filter((x) => (s ? p < x && x < q : p <= x && x <= q));
  const c = U.filter((x) => !a.includes(x));
  // 등호를 그대로 둔 여집합: ≤ 이면 x ≤ p 또는 x ≥ q, < 이면 x < p 또는 x > q
  const kept = U.filter((x) => (s ? x < p || x > q : x <= p || x >= q));
  return { U, a, c, kept };
}

/** U 의 원소 가운데 부등식이 거짓인 것의 개수 */
function countA2(s: number, lo: number, hi: number, b: number, c: number) {
  let n = 0;
  for (let x = lo; x <= hi; x += 1) {
    const v = x * x + b * x + c;
    if (!(s ? v < 0 : v <= 0)) n += 1;
  }
  return n;
}

export const complementIntervalCount = spec<A>({
  key: "complement-interval-count",
  format: "단답형",
  difficulty: "응용",
  title: "이차부등식의 해집합의 여집합의 원소의 개수",
  ability: "calculation",
  plan: "이차부등식을 풀어 A 를 구하고, U 의 원소 가운데 A 에 들지 않는 것을 등호에 주의해 센다.",
  why: "부등식의 해집합의 여집합은 부등호의 방향과 등호가 함께 뒤집힌다 — 끝의 수가 어느 쪽에 드는지 가려야 한다.",
  concepts: [1, 2, 9],
  pre: [QUAD_INEQ],
  signed: true,
  prompt: REL.map(
    (r) =>
      `전체집합 $U=\\{x\\mid @\\le x\\le @,\\ x\\text{는 정수}\\}$의 부분집합 $A=\\{x\\mid x\\in U,\\ x^2+@x+@${r} 0\\}$에 대하여 집합 $A^{C}$의 원소의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain: "U 의 끝 −6 ~ −1 과 2 ~ 9, 두 근은 U 의 끝 안쪽의 0 이 아닌 정수",
    when: "두 근의 간격 둘 이상 · 두 근의 합이 0 이 아님 · 흔한 잘못이 모두 정답과 다르다.",
    branch: "≤ / <",
    load: "U 의 원소 열여섯 이하",
    each: () => {
      const out: A[] = [];
      for (const s of [0, 1])
        for (let lo = -6; lo <= -1; lo += 1)
          for (let hi = 2; hi <= 9; hi += 1)
            for (let p = lo + 1; p < hi; p += 1)
              for (let q = p + 2; q < hi; q += 1) out.push([s, lo, hi, p, q]);
      // 갈래마다 고르는 차례가 한쪽으로 몰리지 않게 섞는다(결정적)
      return out.sort(
        (x, y) =>
          ((x[1] * 7 + x[2] * 13 + x[3] * 5 + x[4] * 3) % 17) -
          ((y[1] * 7 + y[2] * 13 + y[3] * 5 + y[4] * 3) % 17),
      );
    },
    test: (s, lo, hi, p, q) => {
      if (!p || !q || p + q === 0) return "계수가 0";
      if (hi - lo > 15) return "원소가 많음";
      const t = partsA2(s, lo, hi, p, q);
      if (t.c.length < 3 || t.a.length < 1) return "원소 수";
      if (t.kept.length === t.c.length) return "등호를 그대로 두어도 같음";
      if (t.a.length === t.c.length) return "A 를 세어도 같음";
      // 발문의 수 하나의 절댓값을 1 키워도 셈이 같으면(근이 정수라 조금 넓혀도 같은 정수) 그 수가 답을 가르지 않는다
      const [b, c] = [-(p + q), p * q];
      const up = (v: number) => (v < 0 ? v - 1 : v + 1);
      const n = countA2(s, lo, hi, b, c);
      const near = [
        [up(lo), hi, b, c],
        [lo, up(hi), b, c],
        [lo, hi, up(b), c],
        [lo, hi, b, up(c)],
      ];
      return (
        near.some(([w, x, y, z]) => countA2(s, w, x, y, z) === n) &&
        "수 하나를 바꾸어도 같음"
      );
    },
    count: 10,
    twin: (s, lo, hi, p, q) =>
      `${s}:${q - p}:${[p - lo, hi - q].sort((a, b) => a - b).join(",")}`,
    same: (s, lo, hi, p, q) => [
      `A2:${s}:${q - p}:${[p - lo, hi - q].sort((a, b) => a - b).join(",")}`,
    ],
  },
  make(s, lo, hi, p, q) {
    const t = partsA2(s, lo, hi, p, q);
    const [b, c] = [-(p + q), p * q];
    const r = REL[s];
    return {
      branch: s ? "<" : "≤",
      form: s,
      slots: [lo, hi, b, c],
      answer: `$${t.c.length}$`,
      steps: [
        `$x^2${signed(b)}x${signed(c)}${r} 0$에서 $(x${signed(-p)})(x${signed(-q)})${r} 0$이므로 $${p}${r} x${r} ${q}$이다.`,
        `$U=${rosterTex(t.U)}$이므로 $A=${rosterTex(t.a)}$이다.`,
        s
          ? `$A^{C}$의 원소는 $U$의 원소 가운데 $x\\le ${p}$ 또는 $x\\ge ${q}$인 것이다. 끝의 수 $${p}$, $${q}$도 $A^{C}$에 속한다.`
          : `$A^{C}$의 원소는 $U$의 원소 가운데 $x<${p}$ 또는 $x>${q}$인 것이다. 끝의 수 $${p}$, $${q}$는 $A^{C}$에 속하지 않는다.`,
        `곧 $A^{C}=${rosterTex(t.c)}$이다.`,
        `따라서 $A^{C}$의 원소의 개수는 $${t.c.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [lo, hi, b, c] = slots.map(int);
    need(lo <= hi && hi - lo <= 40);
    // U 의 원소를 하나씩 넣어 부등식이 거짓인 것을 센다
    let n = 0;
    for (let x = lo; x <= hi; x += 1) {
      const v = x * x + b * x + c;
      if (!(form ? v < 0 : v <= 0)) n += 1;
    }
    return res(n);
  },
});
