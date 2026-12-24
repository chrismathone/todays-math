/**
 * HC20203 T5 — X⊂Y⊂A 인 순서쌍 (X, Y) 의 개수(심화상 객관식 · 묶음 없음). 원소마다 «X 와 Y 에 · Y 에만 · 어디에도
 * 없음» 세 갈래라 3ⁿ 이고, 조건이 붙으면 갈래가 얽힌다: X≠Y 는 X=Y 인 2ⁿ 을 빼고, n(Y)=k 는 Y 를 먼저 고른 뒤
 * X 를 Y 안에서 고르며, X≠∅ 이고 Y≠A 이면 두 경우를 빼고 겹친 하나를 더한다.
 *
 * 같은 문항: n · 꼴 · k 가 같은 것.
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 값이다(`wrongT5`).
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { choose, pickFour } from "./sets";

/** [n, 꼴(0 X≠Y · 1 n(Y)=k · 2 X≠∅, n(Y)=k · 3 X≠∅, Y≠A), k] */
type A = [number, number, number];
export function valueT5(n: number, form: number, k: number): number {
  if (form === 0) return 3 ** n - 2 ** n;
  if (form === 1) return choose(n, k) * 2 ** k;
  if (form === 2) return choose(n, k) * (2 ** k - 1);
  return 3 ** n - 2 * 2 ** n + 1;
}
function wrongT5(n: number, form: number, k: number): Wrong[] {
  const right = valueT5(n, form, k);
  const c = choose(n, k);
  const lists: Wrong[][] = [
    [
      [3 ** n, "$X\\ne Y$를 보지 않고 $X\\subset Y\\subset A$인 순서쌍을 모두 셌다."],
      [4 ** n - 2 ** n, "$X$, $Y$를 $A$의 부분집합에서 따로 골라 $2^n\\times 2^n$에서 $X=Y$인 것을 뺐다."],
      [3 ** n - 1, "$X=Y$인 경우를 하나로 보아 $1$만 뺐다."],
      [(2 ** n * (2 ** n - 1)) / 2, "포함관계를 보지 않고 서로 다른 두 부분집합을 순서 없이 골랐다."],
    ],
    [
      [c * (2 ** k - 1), "$X$에서 공집합을 뺐다."],
      [c + 2 ** k, "$Y$를 고르는 수와 $X$를 고르는 수를 더했다."],
      [c * 2 ** n, "$X$를 $Y$가 아니라 $A$의 부분집합에서 골랐다."],
      [2 ** k, "$Y$를 하나로 보아 $X$를 고르는 수만 셌다."],
    ],
    [
      [c * 2 ** k, "$X\\ne\\varnothing$ 조건을 보지 않고 $X$를 $Y$의 부분집합 전체에서 골랐다."],
      [c * 2 ** k - 1, "공집합인 $X$를 모두 합쳐 하나로 보아 $1$만 뺐다."],
      [c * (2 ** n - 1), "$X$를 $Y$가 아니라 $A$의 부분집합에서 골랐다."],
      [2 ** k - 1, "$Y$를 하나로 보아 $X$를 고르는 수만 셌다."],
    ],
    [
      [3 ** n - 2 * 2 ** n, "$X=\\varnothing$이고 $Y=A$인 경우를 두 번 뺀 것을 다시 더하지 않았다."],
      [3 ** n - 2 ** n, "$X\\ne\\varnothing$, $Y\\ne A$ 가운데 한 조건만 보았다."],
      [3 ** n - 2, "$X=\\varnothing$인 경우와 $Y=A$인 경우를 하나씩으로 보아 $2$만 뺐다."],
      [4 ** n - 2 * 2 ** n + 1, "$X$, $Y$를 $A$의 부분집합에서 따로 골라 $2^n\\times 2^n$에서 셌다."],
    ],
  ];
  const out: Wrong[] = [];
  for (const w of lists[form]) if (w[0] !== right && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  return out;
}
const TAIL = [
  "$X\\ne Y$를",
  "$n(Y)=@$를",
  "$X\\ne\\varnothing$, $n(Y)=@$를",
  "$X\\ne\\varnothing$, $Y\\ne A$를",
];
const BRANCH = ["X≠Y", "n(Y) 고정", "X≠∅ 과 n(Y) 고정", "X≠∅ 과 Y≠A"];

export const nestedPairsCount = spec<A>({
  key: "nested-pairs-count",
  format: "객관식",
  difficulty: "심화상",
  title: "X⊂Y⊂A 인 순서쌍의 개수",
  ability: "reasoning",
  plan: "원소마다 X 와 Y 에 · Y 에만 · 어디에도 없음의 세 갈래로 보고, 붙은 조건에 따라 Y 를 먼저 고르거나 빼고 더한다.",
  why: "두 집합의 포함관계를 원소마다의 세 갈래로 바꾸고, 조건 둘이 겹치는 경우를 빼고 더하는 판단이 얽힌다.",
  concepts: [1, 6, 7],
  pre: [],
  prompt: TAIL.map(
    (t) =>
      `집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$에 대하여 $X\\subset Y\\subset A$, ${t} 만족시키는 두 집합 $X$, $Y$의 순서쌍 $(X, Y)$의 개수는?`,
  ),
  args: [],
  more: {
    domain: "n 은 3 ~ 6, k 는 2 ~ n−1",
    when: "오답 넷이 서로 다르고 정답과 다르다. n 이나 k 를 하나 바꾸면 개수가 달라진다.",
    branch: "X≠Y / n(Y) 고정 / X≠∅ 과 n(Y) 고정 / X≠∅ 과 Y≠A",
    load: "부분집합의 쌍 4⁶ 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 3; n <= 6; n += 1) {
        out.push([n, 0, 0], [n, 3, 0]);
        for (let k = 2; k < n; k += 1) out.push([n, 1, k], [n, 2, k]);
      }
      return out;
    },
    test: (n, form, k) => {
      if (wrongT5(n, form, k).length < 4) return "오답이 모자람";
      const v = valueT5(n, form, k);
      if (valueT5(n + 1, form, k) === v || (form === 1 || form === 2 ? valueT5(n, form, k + 1) === v : false)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, form, k) => `${n}:${form}:${k}`,
    same: (n, form, k) => [`nested:${n}:${form}:${k}`],
    audit: (n, form, k) => wrongT5(n, form, k).some(([v]) => v === valueT5(n, form, k)) && "오답이 정답과 같다",
  },
  make(n, form, k) {
    const v = valueT5(n, form, k);
    const c = choose(n, k);
    const three = `원소마다 $X$와 $Y$에 모두 있음 · $Y$에만 있음 · 어디에도 없음의 세 가지이므로, $X\\subset Y\\subset A$인 순서쌍은 $3^{${n}}=${3 ** n}$개이다.`;
    const steps =
      form === 0
        ? [three, `이 가운데 $X=Y$인 것은 $X$를 정하면 $Y$가 정해지므로 $2^{${n}}=${2 ** n}$개이다.`, `따라서 구하는 개수는 $${3 ** n}-${2 ** n}=${v}$이다.`]
        : form === 3
          ? [
              three,
              `$X=\\varnothing$인 것은 $Y$를 정하는 $2^{${n}}=${2 ** n}$개, $Y=A$인 것은 $X$를 정하는 $${2 ** n}$개이고, 두 경우에 함께 드는 것은 $X=\\varnothing$, $Y=A$의 $1$개이다.`,
              `따라서 구하는 개수는 $${3 ** n}-${2 ** n}-${2 ** n}+1=${v}$이다.`,
            ]
          : [
              `$Y$는 $A$의 원소 $${n}$개 가운데 $${k}$개를 고르므로 $${"{}"}_{${n}}\\mathrm{C}_{${k}}=${c}$가지이다.`,
              form === 1
                ? `$Y$마다 $X$는 $Y$의 부분집합이므로 $2^{${k}}=${2 ** k}$가지이다.`
                : `$Y$마다 $X$는 $Y$의 부분집합 가운데 공집합이 아닌 것이므로 $2^{${k}}-1=${2 ** k - 1}$가지이다.`,
              `따라서 구하는 개수는 $${c}\\times ${form === 1 ? 2 ** k : 2 ** k - 1}=${v}$이다.`,
            ];
    return {
      branch: BRANCH[form],
      form,
      slots: form === 1 || form === 2 ? [n, k] : [n],
      answer: `$${v}$`,
      wrong: pickFour(wrongT5(n, form, k) as [number, string][], n + form + k),
      steps,
    };
  },
  check(slots, form) {
    const [n, k] = slots.map(int);
    need(n >= 2 && n <= 7);
    // 두 부분집합의 쌍을 모두 넣어 본다(공식을 쓰지 않는다)
    const bits = (m: number) => m.toString(2).split("").filter((d) => d === "1").length;
    const all = (1 << n) - 1;
    let count = 0;
    let nested = 0;
    let equal = 0;
    let ys = 0;
    for (let y = 0; y <= all; y += 1) {
      if ((form === 1 || form === 2) && bits(y) === k) ys += 1;
      for (let x = 0; x <= all; x += 1) {
        if ((x & y) !== x) continue;
        nested += 1;
        if (x === y) equal += 1;
        const ok =
          form === 0 ? x !== y : form === 1 ? bits(y) === k : form === 2 ? bits(y) === k && x !== 0 : x !== 0 && y !== all;
        if (ok) count += 1;
      }
    }
    if (form === 0) return res(count, [nested, equal]);
    if (form === 3) return res(count, [nested, 2 ** n]);
    return res(count, [ys, count / ys]);
  },
});
