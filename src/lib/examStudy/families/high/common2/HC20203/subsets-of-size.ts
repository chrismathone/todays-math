/**
 * HC20203 A4 — 원소가 k 개인 부분집합의 개수(응용 단답형 · 묶음 S2 «조합»). 원소 k 개를 고르는 조합 nCk, 특정한
 * 원소를 반드시 가지면 그 원소를 빼고 k−1 개를, 또 다른 원소를 갖지 않으면 그 원소도 빼고 고른다.
 *
 * 같은 문항: 원소 k 개를 고르는 것과 n−k 개를 남기는 것은 하나씩 대응한다(여집합을 쓰지 않고 «고르지 않은 원소»로) —
 * 열쇠는 «n · min(k, n−k) · 조건». 집합을 나타낸 꼴만 바꾼 것도 같은 문항이다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, COMBINATION_IF } from "./pre";
import { choose, divisors, rosterTex, span } from "./sets";

/** [꼴(0 n 이하의 자연수 · 1 N 의 양의 약수), N, k, 조건(0 없음 · 1 p 를 가짐 · 2 p 를 갖고 q 를 갖지 않음), p, q] */
type A = [number, number, number, number, number, number];
const setA = (kind: number, n: number) => (kind === 0 ? span(1, n) : divisors(n));
const ASK = ["조건 없음", "한 원소를 가짐", "한 원소는 갖고 한 원소는 갖지 않음"];
const value = (kind: number, n: number, k: number, c: number) => {
  const m = setA(kind, n).length;
  return c === 0 ? choose(m, k) : c === 1 ? choose(m - 1, k - 1) : choose(m - 2, k - 1);
};
const HEAD = [
  "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 가운데",
  "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 가운데",
];
const TAIL = [
  "원소의 개수가 $@$인 집합의 개수를 구하시오.",
  "원소의 개수가 $@$이고 $@$를 원소로 갖는 집합의 개수를 구하시오.",
  "원소의 개수가 $@$이고 $@$는 원소로 갖지만 $@$는 원소로 갖지 않는 집합의 개수를 구하시오.",
];

export const subsetsOfSize = spec<A>({
  key: "subsets-of-size",
  format: "단답형",
  difficulty: "응용",
  title: "원소의 개수가 정해진 부분집합의 개수",
  ability: "calculation",
  plan: "원소의 개수가 k 인 부분집합은 원소 k 개를 고르는 조합이다. 정해진 원소는 덜고 나머지에서 고른다.",
  why: "부분집합을 원소를 고르는 일로 바꾸고, 반드시 넣거나 빼는 원소를 덜어 조합의 수로 센다.",
  concepts: [1, 6, 7],
  pre: [COMBINATION, COMBINATION_IF],
  bundle: "S2",
  idle: { slots: [2, 3], why: "넣거나 빼는 원소를 A 의 다른 원소로 바꾸어도 고르는 원소의 수는 같다." },
  prompt: HEAD.flatMap((h) => TAIL.map((t) => `${h} ${t}`)),
  args: [],
  more: {
    domain: "원소 여섯 ~ 아홉, k 는 2 ~ 4",
    when: "k 와 n−k 가 모두 2 이상. 조건의 원소 p, q 는 A 의 서로 다른 원소.",
    branch: "조건 없음 / 한 원소를 가짐 / 한 원소는 갖고 한 원소는 갖지 않음",
    load: "고르는 수 ₉C₄ = 126 이하",
    each: () => {
      const plan: A[] = [
        // 조건이 없는 꼴은 조합 하나라 응용에 맞지 않아(검토 지적) 넣거나 빼는 원소를 붙였다
        [0, 6, 3, 2, 1, 6],
        [1, 12, 3, 1, 4, 0],
        [0, 8, 3, 2, 2, 5],
        [1, 24, 3, 1, 8, 0],
        [0, 7, 3, 1, 5, 0],
        [1, 30, 4, 2, 6, 5],
        [0, 9, 2, 2, 4, 7],
        [1, 36, 4, 1, 9, 0],
        [0, 7, 2, 2, 3, 6],
        [0, 9, 4, 1, 2, 0],
        [1, 16, 2, 1, 4, 0],
        [0, 8, 4, 2, 7, 1],
        [0, 6, 2, 1, 6, 0],
        [1, 18, 2, 2, 3, 9],
      ];
      return plan;
    },
    test: (kind, n, k, c, p, q) => {
      const a = setA(kind, n);
      if (k < 2 || a.length - k < 2) return "k 의 범위";
      if (c >= 1 && !a.includes(p)) return "p 가 원소가 아님";
      if (c === 2 && (!a.includes(q) || p === q)) return "q 가 원소가 아님";
      // ₙCᵣ=ₙCₙ₋ᵣ 로 k 를 하나 바꾸어도 개수가 같으면 k 가 답에 닿지 않는 것처럼 보인다
      if (value(kind, n, k + 1, c) === value(kind, n, k, c)) return "k 를 바꾸어도 같은 수";
      return false;
    },
    count: 10,
    twin: (kind, n, k, c) => {
      const m = setA(kind, n).length;
      return `${m}:${c === 1 ? k : Math.min(k, m - k)}:${c}`;
    },
    same: (kind, n, k, c) => {
      const m = setA(kind, n).length;
      return [`size:${m}:${c === 1 ? k : Math.min(k, m - k)}:${c}`];
    },
    // 바탕 판단(부분집합 = 원소를 고름)만 — 고정 원소를 덜지 않은 조합의 수. 조건이 없으면 순서를 생각해 나열한 수.
    drop: (kind, n, k, c) => {
      const m = setA(kind, n).length;
      if (c) return choose(m, k);
      let perm = 1;
      for (let i = 0; i < k; i += 1) perm *= m - i;
      return perm;
    },
  },
  make(kind, n, k, c, p, q) {
    const a = setA(kind, n);
    const m = a.length;
    const v = value(kind, n, k, c);
    const [mm, kk] = c === 0 ? [m, k] : c === 1 ? [m - 1, k - 1] : [m - 2, k - 1];
    return {
      branch: ASK[c],
      form: kind * 3 + c,
      slots: [n, k, ...(c >= 1 ? [p] : []), ...(c === 2 ? [q] : [])],
      answer: `$${v}$`,
      steps: [
        `$A=${rosterTex(a)}$이므로 원소는 $${m}$개이다.`,
        c === 0
          ? `원소의 개수가 $${k}$인 부분집합은 $${m}$개의 원소 가운데 $${k}$개를 고르는 것과 같다.`
          : c === 1
            ? `$${p}$는 반드시 넣으므로 나머지 $${m - 1}$개의 원소 가운데 $${k - 1}$개를 더 고르면 된다.`
            : `$${p}$는 반드시 넣고 $${q}$는 넣지 않으므로 두 원소를 뺀 $${m - 2}$개의 원소 가운데 $${k - 1}$개를 더 고르면 된다.`,
        `따라서 구하는 개수는 ${kk === 1 ? `$${mm}$` : `${"$"}{}_{${mm}}\\mathrm{C}_{${kk}}=${v}$`}이다.`,
      ],
    };
  },
  check(slots, form) {
    const [kind, c] = [Math.floor(form / 3), form % 3];
    const v = slots.map(int);
    const [n, k] = v;
    const a = kind === 0 ? range(1, n) : range(1, n).filter((d) => n % d === 0);
    const fixed = v.slice(2);
    need(fixed.every((x) => a.includes(x)) && new Set(fixed).size === fixed.length);
    // 부분집합을 모두 세어 본다(조합의 공식을 쓰지 않는다)
    let count = 0;
    for (let mask = 0; mask < 1 << a.length; mask += 1) {
      const s = a.filter((_, i) => mask & (1 << i));
      if (s.length !== k) continue;
      if (c >= 1 && !s.includes(fixed[0])) continue;
      if (c === 2 && s.includes(fixed[1])) continue;
      count += 1;
    }
    return res(count, [a.length, c === 0 ? k : k - 1]);
  },
});
