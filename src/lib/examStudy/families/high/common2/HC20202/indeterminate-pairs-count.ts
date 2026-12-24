/**
 * HC20202 M4 — a, b 의 범위가 주어질 때 A = {x ∣ x² + c·a·x + e·b = 0, x 는 실수} 가 공집합이거나 원소가 둘이 되도록 하는
 * 순서쌍 (a, b) 의 개수(심화하 단답형 · 묶음 O · 공통수학1 HC10215 판별식 통합).
 *
 * 공집합 ⇔ 실근이 없다 ⇔ D < 0, 원소 둘 ⇔ D > 0. a 마다 b 의 경계 t = c²a²/(4e) 를 구하고 b 를 센다(경우 나누기).
 * 묶음 O 의 다른 유형(A6)은 집합의 원소인 순서쌍을 세고, 이 유형은 집합의 모양을 정하는 매개변수의 순서쌍을 센다.
 * 경계에서 D = 0(원소 하나)을 넣어 버리면 답이 바뀐다(`drop` — 고른 조건마다 경계에 닿는 (a, b) 가 있다).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** [꼴, 물음(0 공집합 · 1 원소 둘), N, M] */
type A = [number, number, number, number];
/** x² + c·a·x + e·b */
const FORMS: readonly [number, number][] = [
  [1, 1],
  [2, 1],
  [1, 2],
  [2, 3],
];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
/** 기약분수 TeX — 정수면 정수 */
function frac(n: number, d: number) {
  const g = gcd(n, d);
  return d / g === 1 ? `${n / g}` : `\\dfrac{${n / g}}{${d / g}}`;
}
const polyTex = (c: number, e: number) =>
  `x^2+${c === 1 ? "" : c}ax+${e === 1 ? "" : e}b`;
export function partsM4(fi: number, ask: number, N: number, M: number) {
  const [c, e] = FORMS[fi]!;
  const per: {
    a: number;
    num: number;
    den: number;
    n: number;
    edge: boolean;
  }[] = [];
  for (let a = 1; a <= N; a += 1) {
    // D = c²a² − 4eb 의 부호: b 와 t = c²a²/(4e) 의 대소
    const num = c * c * a * a;
    const den = 4 * e;
    let n = 0;
    let edge = false;
    for (let b = 1; b <= M; b += 1) {
      const s = num - den * b; // D 의 부호와 같다
      if (s === 0) edge = true;
      if (ask === 0 ? s < 0 : s > 0) n += 1;
    }
    per.push({ a, num, den, n, edge: edge });
  }
  const answer = per.reduce((t, r) => t + r.n, 0);
  const edges = per.filter((r) => r.edge).length;
  return { c, e, per, answer, edges, withEdge: answer + edges };
}

export const indeterminatePairsCount = spec<A>({
  key: "indeterminate-pairs-count",
  format: "단답형",
  difficulty: "심화하",
  title: "근의 집합이 공집합 · 원소 둘이 되는 매개변수의 순서쌍의 개수",
  ability: "problem_solving",
  plan: "A 가 공집합이면 D<0, 원소가 둘이면 D>0 이다. a 마다 b 의 경계를 구해 b 의 개수를 더한다.",
  why: "집합의 모양을 판별식의 부호로 바꾸고, a 의 값마다 b 의 범위를 나누어 세는 경우 나누기가 있다.",
  concepts: [1, 3],
  pre: [DISCRIMINANT],
  bundle: "O",
  prompt: [
    "$@$ 이하의 자연수 $a$, $@$ 이하의 자연수 $b$에 대하여 집합 $A=\\{x\\mid @=0,\\ x\\text{는 실수}\\}$에서 $A$가 공집합이 되도록 하는 순서쌍 $(a, b)$의 개수를 구하시오.",
    "$@$ 이하의 자연수 $a$, $@$ 이하의 자연수 $b$에 대하여 집합 $A=\\{x\\mid @=0,\\ x\\text{는 실수}\\}$의 원소가 두 개가 되도록 하는 순서쌍 $(a, b)$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain: "꼴 넷 × 물음 둘 × N 3 ~ 6 × M 3 ~ 9",
    when: "경계(D=0)에 닿는 (a, b) 가 있고 답이 0 이 아니다.",
    branch: "공집합 / 원소 둘",
    load: "a 의 값 여섯 이하",
    each: () => {
      const out: A[] = [];
      for (let fi = 0; fi < FORMS.length; fi += 1)
        for (const ask of [0, 1])
          for (let N = 3; N <= 7; N += 1)
            for (const j of [0, 2, 4])
              out.push([fi, ask, N, 3 + ((fi * 5 + ask * 3 + N * 2 + j) % 7)]);
      return out;
    },
    test: (fi, ask, N, M) => {
      const t = partsM4(fi, ask, N, M);
      const [c, e] = FORMS[fi]!;
      return (
        (t.edges === 0 && "경계에 닿는 짝이 없음") ||
        // a, b 의 범위가 둘 다 답을 정해야 한다(하나를 늘려도 그대로면 쓰이지 않는 조건)
        ((partsM4(fi, ask, N + 1, M).answer === t.answer ||
          partsM4(fi, ask, N, M + 1).answer === t.answer) &&
          "범위 하나가 답을 정하지 않음") ||
        (t.answer < 3 && "개수가 적음") ||
        (t.answer === N * M && "모든 짝") ||
        ([N, M, c, e].includes(t.answer) && "답이 발문에 있음") ||
        (t.per.filter((r) => r.n > 0).length < 2 && "한 a 만 셈")
      );
    },
    count: 10,
    twin: (fi, ask, N, M) => `${fi},${ask},${N},${M}`,
    drop: (fi, ask, N, M) => `$${partsM4(fi, ask, N, M).withEdge}$`,
  },
  make(fi, ask, N, M) {
    const t = partsM4(fi, ask, N, M);
    const D = t.c === 2 ? "\\dfrac{D}{4}" : "D";
    const bound =
      t.c === 2
        ? t.e === 1
          ? "a^2"
          : `\\dfrac{a^2}{${t.e}}`
        : `\\dfrac{a^2}{${4 * t.e}}`;
    const dTex =
      t.c === 2
        ? `\\dfrac{D}{4}=a^2-${t.e === 1 ? "" : t.e}b`
        : `D=a^2-${4 * t.e}b`;
    const rel = ask === 0 ? ">" : "<";
    const lines = t.per.map((r) => {
      const bound = frac(r.num, r.den);
      const tail = r.n === 0 ? `인 $b$는 없다` : `인 $b$는 $${r.n}$개이다`;
      return `$a=${r.a}$일 때 $b${rel}${bound}$${tail}.`;
    });
    const terms = t.per.filter((r) => r.n > 0).map((r) => r.n);
    return {
      branch: ask === 0 ? "공집합" : "원소 둘",
      form: ask,
      slots: [N, M, polyTex(t.c, t.e)],
      answer: `$${t.answer}$`,
      steps: [
        `이차방정식 $${polyTex(t.c, t.e)}=0$의 판별식을 $D$라 하면 $${dTex}$이다.`,
        ask === 0
          ? `$A$가 공집합이려면 실근이 없어야 하므로 $${D}<0$, 즉 $b>${bound}$이다.`
          : `$A$의 원소가 두 개이려면 서로 다른 두 실근을 가져야 하므로 $${D}>0$, 즉 $b<${bound}$이다.`,
        ...lines,
        `경계와 같은 $b$에서는 중근이 하나뿐이어서 $n(A)=1$이므로 세지 않는다.`,
        terms.length > 1
          ? `따라서 구하는 개수는 $${terms.join("+")}=${t.answer}$이다.`
          : `따라서 구하는 개수는 $${t.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const N = int(slots[0]!);
    const M = int(slots[1]!);
    const fi = FORMS.findIndex(([c, e]) => polyTex(c, e) === String(slots[2]));
    need(fi >= 0, "식을 읽을 수 없다");
    const [c, e] = FORMS[fi]!;
    // 이 검사는 (a, b) 마다 판별식을 따로 계산해 센다
    let n = 0;
    const per: number[] = [];
    for (let a = 1; a <= N; a += 1) {
      let k = 0;
      for (let b = 1; b <= M; b += 1) {
        const D = c * c * a * a - 4 * e * b;
        if (form === 0 ? D < 0 : D > 0) k += 1;
      }
      n += k;
      if (k > 0) per.push(k);
    }
    return res(n, per);
  },
});
