/**
 * HC20205 T5 — 실수 전체의 집합 U 의 두 부분집합 A={x | a−k ≤ x ≤ 2a−m}, B={x | p ≤ x ≤ q}(또는 p<x<q) 에서 Aᶜ∪B=U 인
 * 자연수 a 의 개수(심화상 서술형 · 묶음 ID).
 *
 * 판단 셋이 얽힘(심화상): ① Aᶜ∪B=U 는 «모든 원소가 A 밖이거나 B 안», 곧 A⊂B(칸으로 읽는다 — 법칙은 쓰지 않는다) ②
 * A 는 두 끝 a−k, 2a−m 의 크기로 갈린다 — a<m−k 이면 A=∅ 이라 늘 A⊂B ③ a≥m−k 이면 두 끝을 B 의 끝과 견주는데, B 가
 * 열린 구간이면 등호가 빠진다. ②의 공집합 갈래와 ③의 갈래가 떨어져 있어(p+k > m−k) 공집합을 빠뜨리면 개수가 다르다.
 * 네 수가 저마다 한 끝을 정한다. 같은 문항: m−k · p+k · (q+m)/2 와 B 의 꼴이 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";

/** [B 의 꼴(0: 닫힘 · 1: 열림), k, m, p, q] */
type A = [number, number, number, number, number];
const halfTex = (v: number) => (v % 2 ? `\\frac{${v}}{2}` : `${v / 2}`);
/** 발문의 네 수와 B 의 꼴로 자연수 a 를 넉넉히 보아 A⊂B(=Aᶜ∪B=U) 인 것을 센다 */
export function countT5(
  form: number,
  k: number,
  m: number,
  p: number,
  q: number,
) {
  need(p < q && Math.abs(k) <= 80 && Math.abs(m) <= 80);
  let n = 0;
  for (let a = 1; a <= 300; a += 1) {
    const [lo, hi] = [a - k, 2 * a - m];
    if (lo > hi) n += 1;
    else if (form === 0 ? p <= lo && hi <= q : p < lo && hi < q) n += 1;
  }
  return n;
}
export function partsT5(s: number, k: number, m: number, p: number, q: number) {
  const e = m - k;
  const lo = p + k;
  const up = q + m; // 위 끝은 up/2
  const first = s ? lo + 1 : lo;
  const last = s ? Math.ceil(up / 2) - 1 : Math.floor(up / 2);
  return { e, lo, up, first, last, value: countT5(s, k, m, p, q) };
}
export function errorsT5(
  s: number,
  k: number,
  m: number,
  p: number,
  q: number,
) {
  const t = partsT5(s, k, m, p, q);
  return {
    // 기준 2: 공집합 갈래를 빠뜨림
    empty: Math.max(0, t.last - t.first + 1),
    // 기준 3: B 의 끝의 등호를 거꾸로
    eq: countT5(1 - s, k, m, p, q),
    // 기준 4: 0 도 넣어 셈
    zero: t.value + 1,
  };
}

export const complementUnionCases = spec<A>({
  key: "complement-union-cases",
  format: "서술형",
  difficulty: "심화상",
  title: "여집합과의 합집합이 전체집합일 조건과 공집합인 경우",
  ability: "reasoning",
  plan: "Aᶜ∪B=U 를 A⊂B 로 바꾸고, A 가 공집합인 경우와 아닌 경우로 나누어 a 의 범위를 모은 뒤 자연수를 센다.",
  why: "Aᶜ∪B=U 는 A 의 원소가 모두 B 에 있다는 뜻이다 — 끝이 문자인 구간은 공집합이 될 수 있고, 공집합은 늘 B 에 포함된다.",
  concepts: [2, 3, 7],
  pre: [],
  bundle: "ID",
  prompt: [0, 1].map(
    (s) =>
      `실수 전체의 집합을 전체집합 $U$라 하고, $U$의 두 부분집합 $A=\\{x\\mid a-@\\le x\\le 2a-@\\}$, $B=\\{x\\mid @${s ? "<" : "\\le"} x${s ? "<" : "\\le"} @\\}$에 대하여 $A^{C}\\cup B=U$가 되도록 하는 자연수 $a$의 개수를 구하는 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain: "k 1 ~ 6, m 3 ~ 12 (m−k ≥ 2), p 1 ~ 8, q 는 p+1 ~ 25",
    when: "공집합 갈래와 그 밖의 갈래가 떨어져 둘 다 자연수가 있음 · 흔한 오류가 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "B 가 닫힌 구간 / 열린 구간",
    load: "갈래 둘",
    each: () => {
      const out: A[] = [];
      for (let s = 0; s < 2; s += 1)
        for (let k = 1; k <= 6; k += 1)
          for (let m = k + 2; m <= 12; m += 1)
            for (let p = 1; p <= 8; p += 1)
              for (let q = p + 1; q <= 25; q += 1) out.push([s, k, m, p, q]);
      const key = ([s, k, m, p, q]: A) =>
        (s * 5 + k * 7 + m * 13 + p * 11 + q * 3 + 100) % 29;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (s, k, m, p, q) => {
      const t = partsT5(s, k, m, p, q);
      if (t.e < 2 || t.lo <= t.e || t.last < t.first) return "갈래의 꼴";
      if (t.value !== t.e - 1 + t.last - t.first + 1) return "셈이 어긋남";
      if (t.value > 20) return "개수가 큼";
      const e = errorsT5(s, k, m, p, q);
      if ([e.empty, e.eq, e.zero].includes(t.value))
        return "오류가 정답과 같음";
      const v = [k, m, p, q];
      for (let i = 0; i < 4; i += 1) {
        const w = v.map((x, j) => (i === j ? x + 1 : x));
        if (w[2] < w[3] && countT5(s, w[0], w[1], w[2], w[3]) === t.value)
          return "수 하나를 바꾸어도 같음";
      }
      return false;
    },
    count: 10,
    twin: (s, k, m, p, q) => {
      const t = partsT5(s, k, m, p, q);
      return `${s}:${t.e}:${t.lo}:${t.up}`;
    },
    same: (s, k, m, p, q) => {
      const t = partsT5(s, k, m, p, q);
      return [`T5:${s}:${t.e}:${t.lo}:${t.up}`];
    },
    // 묶음 ID 의 바탕(A⊂B 로 바꿈)만 하고 공집합 갈래를 빠뜨린 답
    drop: (s, k, m, p, q) => errorsT5(s, k, m, p, q).empty,
    audit: (s, k, m, p, q) => {
      const e = errorsT5(s, k, m, p, q);
      return (
        [e.empty, e.eq, e.zero].includes(partsT5(s, k, m, p, q).value) &&
        "기준의 흔한 오류가 정답과 같다"
      );
    },
  },
  make(s, k, m, p, q) {
    const t = partsT5(s, k, m, p, q);
    const e = errorsT5(s, k, m, p, q);
    const le = s ? "<" : "\\le";
    const top = halfTex(t.up);
    return {
      branch: s ? "B 가 열린 구간" : "B 가 닫힌 구간",
      form: s,
      slots: [k, m, p, q],
      answer: `$${t.value}$`,
      steps: [
        // fix205a 14: 기준 1 의 만점 문장에 왜 A⊂B 인지를 적는다.
        // 재검토(HC20205b) 9: 개수를 세려면 거꾸로 방향(A⊂B 이면 Aᶜ∪B=U)도 있어야 한다.
        [
          `$A$의 원소는 $A^{C}$에 속하지 않으므로 $A^{C}\\cup B=U$이면 $B$에 속해야 한다. 거꾸로 $A\\subset B$이면 $A$의 원소는 $B$에 속하고 나머지 원소는 $A^{C}$에 속하므로 $A^{C}\\cup B=U$이다. 곧 $A^{C}\\cup B=U$는 $A\\subset B$와 같고, $A$의 원소는 $${p}${le} x${le} ${q}$를 만족시켜야 한다.`,
          "$A\\subset B$로 바꾸었으나 $B$의 범위를 틀렸다.",
          "벤다이어그램의 칸으로 설명해도 된다.",
          "$B\\subset A$로 거꾸로 바꾸었다.",
          undefined,
          { points: 2, evidence: `$A\\subset B$ · $${p}${le} x${le} ${q}$` },
        ],
        [
          `$a-${k}>2a-${m}$, 곧 $a<${t.e}$이면 $A=\\varnothing$이므로 $A\\subset B$이다.`,
          "공집합이 되는 범위를 틀렸다.",
          "$a$에 작은 자연수를 넣어 $A$가 비는지 보아도 된다.",
          `공집합인 경우를 빠뜨렸다(답 $${e.empty}$).`,
          undefined,
          { points: 2, evidence: `$a<${t.e}$ · $A=\\varnothing$` },
        ],
        `$a\\ge ${t.e}$이면 $A\\ne\\varnothing$이므로 $A$의 두 끝이 $B$ 안에 있어야 한다.`,
        // fix205a 14 · 15: 기준 3 의 만점 문장에 두 부등식을 적고, 자연수를 하나씩 넣는 풀이도 받는다.
        [
          `$${p}${le} a-${k}$에서 $a${s ? ">" : "\\ge"} ${t.lo}$이고, $2a-${m}${le} ${q}$에서 $a${le} ${top}$이므로 $${t.lo}${le} a${le} ${top}$이다.`,
          "두 끝 가운데 하나의 조건만 썼다.",
          "자연수 $a$를 하나씩 넣어 $A$의 두 끝이 $B$ 안에 드는지 확인해도 된다.",
          `$B$의 끝의 등호를 거꾸로 두었다(답 $${e.eq}$).`,
          undefined,
          { points: 2, evidence: `$${t.lo}${le} a${le} ${top}$` },
        ],
        [
          `자연수 $a$는 $a<${t.e}$에서 $${t.e - 1}$개, ${t.first === t.last ? `$a=${t.first}$` : `$${t.first}\\le a\\le ${t.last}$`}에서 $${t.last - t.first + 1}$개로 모두 $${t.value}$개이다.`,
          "",
          "자연수를 하나씩 넣어 확인해도 된다.",
          `$0$도 넣어 셌다(답 $${e.zero}$).`,
          undefined,
          // fix205a 13: 개수의 값 실수는 답의 기준에서만 깎는다.
          {
            points: 1,
            evidence: `두 범위의 자연수를 센 과정 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `따라서 자연수 $a$의 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [k, m, p, q] = slots.map(int);
    const v = countT5(form, k, m, p, q);
    // 채점 줄마다: B 의 끝 / 공집합이 되는 끝 / 공집합이 아닌 갈래의 끝 / 개수
    return res(v, [p, q], [m - k], [p + k, E(halfTex(q + m))], [v]);
  },
});
