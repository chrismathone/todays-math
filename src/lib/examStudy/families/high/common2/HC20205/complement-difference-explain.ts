/**
 * HC20205 B5 — U={1, …, n} 의 두 부분집합 A(m 의 약수 · m 의 배수), B(홀수 · k 의 배수)에 대하여 n(Aᶜ)=p,
 * A−B 의 원소의 합 q 일 때 p+q(기본 서술형). Aᶜ 는 U 안에서 A 에 들지 않는 것, A−B 는 A 에 들고 B 에 들지 않는 것.
 *
 * 같은 문항: 꼴 · n(Aᶜ) · A−B 의 원소가 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS } from "./pre";
import { listMath, minus, rosterTex, span, sum, sumTex } from "./sets";

/**
 * [n, m, k, 꼴(A 가 배수이면 2 · B 가 k 의 배수이면 1 을 더함 · 4 는 A 가 배수, B 가 짝수)] — B 가 홀수 · 짝수이면 k 는 0
 * (재검토 HC20205b 6: 꼴 2 는 m=3 만 되어 49 · 52 · 56 이 U 의 끝만 달랐다 — 둘을 B=짝수인 꼴 4 로 바꾼다.)
 */
type A = [number, number, number, number];
/** B 가 k 의 배수인 꼴 */
const byK = (form: number) => form === 1 || form === 3;
const inB = (x: number, k: number, form: number) =>
  byK(form) ? x % k === 0 : form === 4 ? x % 2 === 0 : x % 2 === 1;
const setA = (n: number, m: number, form: number) =>
  form >= 2
    ? span(1, n).filter((x) => x % m === 0)
    : span(1, n).filter((x) => m % x === 0);
const setB = (n: number, k: number, form: number) =>
  span(1, n).filter((x) => inB(x, k, form));
export function partsB5(n: number, m: number, k: number, form: number) {
  const U = span(1, n);
  const a = setA(n, m, form);
  const b = setB(n, k, form);
  const ac = minus(U, a);
  const d = minus(a, b);
  return { U, a, b, ac, d, p: ac.length, q: sum(d), value: ac.length + sum(d) };
}
export function errorsB5(n: number, m: number, k: number, form: number) {
  const t = partsB5(n, m, k, form);
  // 기준 1: A 를 나열할 때 1(약수) 또는 m 자신을 빠뜨림
  const a2 =
    form >= 2 ? t.a.filter((x) => x !== m) : t.a.filter((x) => x !== 1);
  const d2 = minus(a2, t.b);
  return {
    roster: minus(t.U, a2).length + sum(d2),
    // 기준 2: 여집합 대신 A 의 원소의 개수를 셈
    count: t.a.length + t.q,
    // 기준 3: A−B 대신 B−A 를 구함
    swap: t.p + sum(minus(t.b, t.a)),
    // 기준 4: q 대신 A−B 의 원소의 개수를 더함
    size: t.p + t.d.length,
  };
}
const HEAD = (form: number) =>
  `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 ${
    form >= 2
      ? "$A=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$"
      : "$A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$"
  }, ${byK(form) ? "$B=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$" : `$B=\\{x\\mid x\\in U,\\ x\\text{는 ${form === 4 ? "짝수" : "홀수"}}\\}$`}에 대하여`;
const TAIL =
  " 집합 $A^{C}$의 원소의 개수를 $p$, 집합 $A-B$의 모든 원소의 합을 $q$라 할 때, $p+q$의 값을 구하는 과정을 서술하시오.";
const BRANCH = [
  "약수 · 홀수",
  "약수 · 배수",
  "배수 · 홀수",
  "배수 · 배수",
  "배수 · 짝수",
];

export const complementDifferenceExplain = spec<A>({
  key: "complement-difference-explain",
  format: "서술형",
  difficulty: "기본",
  title: "여집합의 원소의 개수와 차집합의 원소의 합",
  ability: "understanding",
  plan: "U, A, B 를 원소나열법으로 나타내고, U 에서 A 의 원소를 뺀 Aᶜ 와 A 에서 B 의 원소를 뺀 A−B 를 구한다.",
  why: "여집합은 전체집합에서, 차집합은 앞의 집합에서 원소를 뺀다 — 무엇에서 무엇을 빼는지 가려야 한다.",
  concepts: [1, 2, 3],
  pre: [DIVISORS],
  prompt: [0, 1, 2, 3, 4].map((f) => HEAD(f) + TAIL),
  args: [],
  more: {
    domain:
      "n 은 8 ~ 15, A 는 m(4 ~ n) 의 약수 또는 m(2 · 3 · 5) 의 배수, B 는 홀수 · 짝수 또는 k(3 · 4) 의 배수",
    when: "Aᶜ · A−B · B−A 가 비지 않는다. 흔한 오류마다 정답과 다른 값이다. 수 하나를 바꾸면 값이 달라진다.",
    branch:
      "약수 · 홀수 / 약수 · 배수 / 배수 · 홀수 / 배수 · 배수 / 배수 · 짝수",
    load: "원소 열다섯 이하",
    each: () => {
      // 재검토(HC20205b) 6: 검토를 지난 여덟(49 · 50 · 51 · 53 · 54 · 55 · 57 · 58)을 그대로 두고,
      // 52 · 56 자리는 꼴 4(B=짝수)에서 고른다 — 다른 꼴의 후보를 더 내면 갈래 차례가 바뀌어 남긴 것이 밀린다.
      const KEEP: A[] = [
        [13, 3, 0, 2],
        [9, 6, 0, 0],
        [13, 2, 3, 3],
        [9, 8, 0, 0],
        [12, 3, 4, 3],
        [9, 4, 0, 0],
        [9, 2, 3, 3],
        [8, 4, 0, 0],
      ];
      // 꼴 4 는 꼭 둘 — 후보를 더 내면 갈래 차례가 꼴 0 의 넷째(58)를 밀어낸다. m 3 · 5 하나씩(n 15 · m 5 는 A={5, 10, 15}).
      const four: A[] = [
        [15, 5, 0, 4],
        [14, 3, 0, 4],
      ];
      return [...KEEP, ...four];
    },
    test: (n, m, k, form) => {
      const t = partsB5(n, m, k, form);
      if (
        t.a.length < 3 ||
        t.d.length < 2 ||
        !minus(t.b, t.a).length ||
        t.p < 2
      )
        return "원소 수";
      // fix205a 6: A∩B 가 비면 A−B=A 라 B 의 조건이 쓸모없다.
      if (t.d.length === t.a.length) return "A−B 가 A 와 같음";
      for (const [name, v] of Object.entries(errorsB5(n, m, k, form)))
        if (v === t.value) return name;
      const near: [number, number, number][] = [
        [n + 1, m, k],
        [n, m + 1, k],
        ...(byK(form) ? ([[n, m, k + 1]] as [number, number, number][]) : []),
      ];
      if (
        near.some(
          ([a, b, c]) => b <= a && partsB5(a, b, c, form).value === t.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, k, form) => {
      const t = partsB5(n, m, k, form);
      return `${form}:${t.p}:${t.d.join(",")}`;
    },
    same: (n, m, k, form) => {
      const t = partsB5(n, m, k, form);
      return [`B5:${form}:${t.p}:${t.d.join(",")}`];
    },
    audit: (n, m, k, form) => {
      const v = partsB5(n, m, k, form).value;
      for (const [name, w] of Object.entries(errorsB5(n, m, k, form)))
        if (w === v) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, m, k, form) {
    const t = partsB5(n, m, k, form);
    const e = errorsB5(n, m, k, form);
    const ba = minus(t.b, t.a);
    return {
      branch: BRANCH[form],
      form,
      slots: byK(form) ? [n, m, k] : [n, m],
      answer: `$${t.value}$`,
      steps: [
        [
          `$U=${rosterTex(t.U)}$이고, ${form >= 2 ? `$U$의 원소 가운데 $${m}$의 배수` : `$${m}$의 약수`}는 ${listMath(t.a)}이므로 $A=${rosterTex(t.a)}$, $B=${rosterTex(t.b)}$이다.`,
          "세 집합 가운데 하나를 잘못 나열했다.",
          "벤다이어그램에 원소를 써넣어 나타내도 된다.",
          form >= 2
            ? `$A$에서 $${m}$ 자신을 빠뜨렸다(답 $${e.roster}$).`
            : `$A$에서 $1$을 빠뜨렸다(답 $${e.roster}$).`,
          undefined,
          {
            points: 2,
            evidence: `$U=${rosterTex(t.U)}$ · $A=${rosterTex(t.a)}$ · $B=${rosterTex(t.b)}$`,
          },
        ],
        [
          `$U$의 원소 가운데 $A$에 속하지 않는 것이 $A^{C}$의 원소이므로 $A^{C}=${rosterTex(t.ac)}$이고 $p=${t.p}$이다.`,
          "$A^{C}$를 바르게 구했으나 원소의 개수를 잘못 셌다.",
          // fix205a 1: 개수 공식(뒤 차시) 대신 원소를 늘어놓아 세는 다른 풀이
          "벤다이어그램에서 $A$의 원 밖, 네모 안에 있는 원소를 하나씩 세어 $p$를 구해도 된다.",
          `여집합 대신 $A$의 원소의 개수를 셌다(답 $${e.count}$).`,
          undefined,
          { points: 2, evidence: `$A^{C}=${rosterTex(t.ac)}$ · $p=${t.p}$` },
        ],
        [
          `$A$의 원소 가운데 $B$에 속하지 않는 것이 $A-B$의 원소이므로 $A-B=${rosterTex(t.d)}$이고 $q=${sumTex(t.d)}=${t.q}$이다.`,
          "$A-B$를 바르게 구했으나 합을 잘못 구했다.",
          "$A$와 $B$에 모두 속하는 원소를 먼저 찾아 $A$에서 빼도 된다.",
          `$A-B$ 대신 $B-A$를 구해 ${listMath(ba)}를 더했다(답 $${e.swap}$).`,
          undefined,
          { points: 2, evidence: `$A-B=${rosterTex(t.d)}$ · $q=${t.q}$` },
        ],
        [
          `따라서 $p+q=${t.p}+${t.q}=${t.value}$이다.`,
          "",
          "구한 $p$, $q$를 넣어 계산하면 된다.",
          `$q$ 대신 $A-B$의 원소의 개수를 더했다(답 $${e.size}$).`,
          undefined,
          // fix205a 13: 마지막 덧셈의 값 실수는 답의 기준에서만 깎는다.
          {
            points: 1,
            evidence: `구한 $p$, $q$로 세운 $p+q=${t.p}+${t.q}$ — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `구하는 값은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, m, k] = slots.map(int);
    need(n >= 2 && n <= 30 && m >= 2);
    // 원소마다 정의대로 판정한다
    const inA = (x: number) => (form >= 2 ? x % m === 0 : m % x === 0);
    const isB = (x: number) => inB(x, k, form);
    let p = 0;
    let q = 0;
    const a: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      if (!inA(x)) p += 1;
      else {
        a.push(x);
        if (!isB(x)) q += x;
      }
    }
    // 채점 줄마다: A 의 원소 · p · q · p+q
    return res(p + q, a, [p], [q], [p + q]);
  },
});
