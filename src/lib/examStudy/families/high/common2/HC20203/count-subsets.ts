/**
 * HC20203 B3 — 조건제시법으로 주어진 집합의 부분집합 · 진부분집합의 개수(기본 단답형 · 묶음 S1 «원소마다 넣고 빼기»).
 * 원소를 나열해 개수 n 을 세고, 원소마다 넣고 빼는 두 가지로 2ⁿ, 진부분집합은 자기 자신을 빼 2ⁿ−1.
 *
 * 같은 문항: 집합을 나타낸 꼴이 달라도 원소의 개수와 묻는 것(부분집합 · 진부분집합)이 같으면 한 문항이다 — 열쇠는
 * «n · 묻는 것». 흔한 잘못(약수에서 1 이나 자기 자신을 뺌 · 1 을 소수로 봄 · 부등식의 끝을 넣음)은 늘 n 을 바꾼다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, isPrime, rosterTex, span } from "./sets";

/** [꼴(0 약수 · 1 소수 · 2 정수 범위), p, q, 묻는 것(0 부분집합 · 1 진부분집합)] */
type A = [number, number, number, number];
function members(kind: number, p: number, q: number): number[] {
  if (kind === 0) return divisors(p);
  if (kind === 1) return span(2, p).filter(isPrime);
  return span(p + 1, q - 1);
}
const ASK = ["부분집합", "진부분집합"];
/** n 마다 쓸 꼴과 수(n = 3 ~ 7) — 꼴이 고르게 돌게 */
const PLAN: readonly A[] = [
  [0, 9, 0, 0],
  [2, -2, 2, 1],
  [1, 10, 0, 0],
  [0, 8, 0, 1],
  [2, -3, 3, 0],
  [1, 12, 0, 1],
  [0, 12, 0, 0],
  [2, -4, 3, 1],
  [1, 18, 0, 0],
  [0, 64, 0, 1],
  // 남는 후보(앞의 것이 걸러질 때만)
  [1, 6, 0, 1],
  [2, -1, 4, 0],
  [0, 16, 0, 0],
  [2, 0, 6, 1],
];

export const countSubsets = spec<A>({
  key: "count-subsets",
  format: "단답형",
  difficulty: "기본",
  title: "부분집합과 진부분집합의 개수",
  ability: "calculation",
  plan: "집합을 원소나열법으로 나타내 원소의 개수를 세고, 원소마다 넣거나 넣지 않는 두 가지로 센다.",
  why: "조건을 만족시키는 원소를 빠짐없이 나열한 뒤 부분집합의 개수를 센다.",
  concepts: [1, 2, 6],
  pre: [DIVISORS],
  bundle: "S1",
  signed: true,
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 진부분집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 소수}\\}$의 부분집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 소수}\\}$의 진부분집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid @<x<@,\\ x\\text{는 정수}\\}$의 부분집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid @<x<@,\\ x\\text{는 정수}\\}$의 진부분집합의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain: "원소의 개수 3 ~ 7 · 꼴 셋(양의 약수 · 이하의 소수 · 두 정수 사이의 정수)",
    when: "원소가 셋 이상 일곱 이하. 정수 범위의 양 끝은 원소가 아니다.",
    branch: "부분집합 / 진부분집합",
    load: "2⁷ = 128 이하",
    each: () => PLAN,
    test: (kind, p, q) => {
      const n = members(kind, p, q).length;
      if (n < 3 || n > 7) return "원소의 개수";
      // 원소가 4 개이면 2⁴ 대신 4² 으로 셈해도 같은 답이 나온다
      return n === 4 && "2^n 과 n^2 이 같음";
    },
    count: 10,
    twin: (kind, p, q, ask) => `${members(kind, p, q).length}:${ask}`,
    same: (kind, p, q, ask) => [
      `count-subsets:${members(kind, p, q).length}:${ask}`,
    ],
    // 묶음 S1 의 바탕 판단(원소마다 두 가지) — 진부분집합에서 자기 자신을 빼지 않으면 다르다. 부분집합이면 원소를
    // 하나 빠뜨린 수가 다르다.
    drop: (kind, p, q, ask) => {
      const n = members(kind, p, q).length;
      return ask ? 2 ** n : 2 ** (n - 1);
    },
  },
  make(kind, p, q, ask) {
    const xs = members(kind, p, q);
    const n = xs.length;
    const all = 2 ** n;
    const value = ask ? all - 1 : all;
    const listed =
      kind === 0
        ? `$${p}$의 양의 약수는 $${xs.join(", ")}$이므로`
        : kind === 1
          ? `$${p}$ 이하의 소수는 $${xs.join(", ")}$이므로($1$은 소수가 아니다)`
          : `$${p}<x<${q}$인 정수는 $${xs.join(", ")}$이므로($${p}$와 $${q}$는 들지 않는다)`;
    return {
      branch: ASK[ask],
      form: kind * 2 + ask,
      slots: kind === 2 ? [p, q] : [p],
      answer: `$${value}$`,
      steps: [
        `${listed} $A=${rosterTex(xs)}$이고, 원소는 $${n}$개이다.`,
        `부분집합은 원소마다 넣거나 넣지 않는 두 가지가 있으므로 $2^{${n}}=${all}$개이다.`,
        ask
          ? `진부분집합은 부분집합 가운데 $A$ 자신을 뺀 것이므로 $${all}-1=${value}$개이다.`
          : `따라서 구하는 개수는 $${value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [kind, ask] = [Math.floor(form / 2), form % 2];
    const v = slots.map(int);
    const xs =
      kind === 0
        ? range(1, v[0]).filter((d) => v[0] % d === 0)
        : kind === 1
          ? range(2, v[0]).filter((x) =>
              range(2, x - 1).every((d) => x % d !== 0),
            )
          : range(v[0] + 1, v[1] - 1);
    need(xs.length >= 1);
    const all = 2 ** xs.length;
    return res(ask ? all - 1 : all, [xs.length, all]);
  },
});
