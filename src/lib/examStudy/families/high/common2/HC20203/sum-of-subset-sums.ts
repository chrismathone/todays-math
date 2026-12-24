/**
 * HC20203 H2 — 조건을 만족시키는 모든 부분집합에 대해 원소의 합을 모두 더한 값(심화하 단답형 · 묶음 S1).
 * 원소마다 «그 원소가 드는 부분집합의 개수»를 세어 곱해 더한다. 반드시 넣는 원소는 고른 부분집합 모두에 들고,
 * 나머지는 그 절반에 든다(나머지 원소마다 넣는 쪽과 빼는 쪽이 하나씩 짝지어지므로). 넣지 않는 원소는 한 번도 들지 않는다.
 *
 * 같은 문항: 원소의 값만 바꾼 것 — 열쇠는 «원소의 개수 · 조건». 흔한 잘못(모든 원소를 같은 횟수로 셈)은 늘 다른 값이다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { listMath, rosterTex, sum, sumTex } from "./sets";

/** [원소(«1,3,4,6» 꼴), 조건(0 없음 · 1 p 를 가짐 · 2 q 를 갖지 않음), p 또는 q] */
type A = [string, number, number];
const els = (s: string) => s.split(",").map(Number);
export function totalH2(s: string, c: number, p: number) {
  const xs = els(s);
  const n = xs.length;
  if (c === 0) return sum(xs) * 2 ** (n - 1);
  if (c === 1) return p * 2 ** (n - 1) + (sum(xs) - p) * 2 ** (n - 2);
  return (sum(xs) - p) * 2 ** (n - 2);
}
/** 모든 원소를 같은 횟수로 센 값 */
const evenH2 = (s: string, c: number) => {
  const xs = els(s);
  const n = xs.length;
  return c === 0 ? sum(xs) * 2 ** n : c === 1 ? sum(xs) * 2 ** (n - 2) : sum(xs) * 2 ** (n - 2);
};
const PLAN: readonly A[] = [
  ["1,2,3", 0, 0],
  ["1,3,5,7", 1, 3],
  ["2,4,5,8", 2, 5],
  ["1,2,4,7,9", 0, 0],
  ["2,3,6", 1, 6],
  ["1,4,6,7,9", 2, 4],
  ["3,5,8,9", 0, 0],
  ["1,2,5,6,8", 1, 8],
  ["2,3,7", 2, 3],
  ["1,2,3,4,5,6", 1, 2],
  ["1,3,4,5,8,9", 2, 9],
  ["4,5,7,9,10,12", 0, 0],
];
const ASK = [
  "부분집합",
  "부분집합 가운데 $@$를 원소로 갖는 집합",
  "부분집합 가운데 $@$를 원소로 갖지 않는 집합",
];

export const sumOfSubsetSums = spec<A>({
  key: "sum-of-subset-sums",
  format: "단답형",
  difficulty: "심화하",
  title: "부분집합의 원소의 합을 모두 더한 값",
  ability: "reasoning",
  plan: "원소마다 그 원소를 갖는 부분집합의 개수를 세고, 원소에 곱해 모두 더한다. 조건이 정한 원소와 나머지 원소를 따로 센다.",
  why: "합을 원소마다의 기여로 바꾸고, 조건이 정한 원소와 나머지 원소가 드는 부분집합의 개수를 갈라 세어야 한다.",
  concepts: [6, 7],
  pre: [],
  bundle: "S1",
  prompt: ASK.map(
    (a) => `집합 $A=\\{@\\}$의 ${a}을 모두 구하여 각 집합의 원소의 합을 모두 더한 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "원소 셋 ~ 여섯, 1 ~ 12 의 서로 다른 자연수",
    when: "조건의 원소는 A 의 원소. 모든 원소를 같은 횟수로 센 값이 정답과 다르다.",
    branch: "조건 없음 / 한 원소를 가짐 / 한 원소를 갖지 않음",
    load: "부분집합 64 개 이하",
    each: () => PLAN,
    test: (s, c, p) => {
      if (c && !els(s).includes(p)) return "조건의 원소가 없음";
      return evenH2(s, c) === totalH2(s, c, p) && "같은 횟수로 세어도 같음";
    },
    count: 10,
    twin: (s, c) => `${els(s).length}:${c}`,
    same: (s, c) => [`sumsub:${els(s).length}:${c}`],
    // 묶음 S1 의 바탕(고정 원소를 덜고 남은 원소로)만 — 원소마다의 기여를 보지 않고 «합 × 부분집합의 개수»
    drop: (s, c) => evenH2(s, c),
  },
  make(s, c, p) {
    const xs = els(s);
    const n = xs.length;
    const total = totalH2(s, c, p);
    const rest = xs.filter((x) => x !== p);
    const S = sum(xs);
    return {
      branch: ["조건 없음", "한 원소를 가짐", "한 원소를 갖지 않음"][c],
      form: c,
      slots: c ? [xs.join(", "), p] : [xs.join(", ")],
      answer: `$${total}$`,
      steps:
        c === 0
          ? [
              `$A=${rosterTex(xs)}$의 부분집합은 $2^{${n}}=${2 ** n}$개이다.`,
              `원소 하나를 정하면 나머지 $${n - 1}$개를 넣거나 넣지 않는 방법이 $2^{${n - 1}}=${2 ** (n - 1)}$가지이므로, 원소마다 $${2 ** (n - 1)}$개의 부분집합에 들어 있다.`,
              `따라서 구하는 값은 $(${sumTex(xs)})\\times ${2 ** (n - 1)}=${S}\\times ${2 ** (n - 1)}=${total}$이다.`,
            ]
          : c === 1
            ? [
                `$${p}$를 원소로 갖는 부분집합은 나머지 $${n - 1}$개의 원소를 넣거나 넣지 않아 정해지므로 $2^{${n - 1}}=${2 ** (n - 1)}$개이고, $${p}$는 이 모두에 들어 있다.`,
                `나머지 원소 ${listMath(rest)}는 각각, 그 원소를 넣고 남은 $${n - 2}$개를 넣거나 넣지 않는 $2^{${n - 2}}=${2 ** (n - 2)}$개의 집합에 들어 있다.`,
                `따라서 구하는 값은 $${p}\\times ${2 ** (n - 1)}+(${sumTex(rest)})\\times ${2 ** (n - 2)}=${p * 2 ** (n - 1)}+${(S - p) * 2 ** (n - 2)}=${total}$이다.`,
              ]
            : [
                `$${p}$를 원소로 갖지 않는 부분집합은 나머지 $${n - 1}$개의 원소로 만든 집합 $${rosterTex(rest)}$의 부분집합이므로 $2^{${n - 1}}=${2 ** (n - 1)}$개이고, 이 집합들에 $${p}$는 들어 있지 않다.`,
                `나머지 원소 ${listMath(rest)}는 각각, 그 원소를 넣고 남은 $${n - 2}$개를 넣거나 넣지 않는 $2^{${n - 2}}=${2 ** (n - 2)}$개의 집합에 들어 있다.`,
                `따라서 구하는 값은 $(${sumTex(rest)})\\times ${2 ** (n - 2)}=${S - p}\\times ${2 ** (n - 2)}=${total}$이다.`,
              ],
    };
  },
  check(slots, form) {
    const xs = slots[0].split(",").map((t) => int(t.trim()));
    need(new Set(xs).size === xs.length && xs.length <= 8);
    const p = form ? int(slots[1]) : 0;
    need(!form || xs.includes(p));
    let total = 0;
    for (let mask = 0; mask < 1 << xs.length; mask += 1) {
      const sub = xs.filter((_, i) => mask & (1 << i));
      if (form === 1 && !sub.includes(p)) continue;
      if (form === 2 && sub.includes(p)) continue;
      total += sub.reduce((u, v) => u + v, 0);
    }
    const n = xs.length;
    return res(total, form ? [2 ** (n - 1), 2 ** (n - 2)] : [2 ** (n - 1)]);
  },
});
