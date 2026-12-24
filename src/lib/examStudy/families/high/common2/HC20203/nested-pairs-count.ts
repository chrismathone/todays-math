/**
 * HC20203 T5 — X⊂Y⊂A 인 순서쌍 (X, Y) 의 개수(심화상 객관식 · 묶음 없음). 원소마다 «X 와 Y 에 · Y 에만 · 어디에도
 * 없음» 세 갈래라 3ⁿ 이고, 조건이 붙으면 갈래가 얽힌다: X≠Y 는 X=Y 인 2ⁿ 을 빼고, n(Y)=n(X)+1 은 «Y 에만» 갈래가
 * 꼭 하나인 것을 세며, X≠∅ · Y≠A (· X≠Y) 는 «모두 있는 원소의 개수»로 경우를 나누어 나머지 원소가 있어야 할 갈래를
 * 갖추는 수를 더한다(겹친 경우를 빼고 더하는 셈은 뒤 차시의 개수 공식과 같은 꼴이라 쓰지 않는다).
 *
 * 같은 문항: n · 꼴이 같은 것.
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 값이다(`wrongT5`). 보기가 수의 차례로 서므로 오답을 정답의 양쪽에 두어
 * 조건의 꼴만 보고 정답 번호를 맞힐 수 없게 한다.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { choose, pickAt } from "./sets";

/** [n, 꼴(0 X≠Y · 1 n(Y)=n(X)+1 · 2 X≠∅, Y≠A, X≠Y · 3 X≠∅, Y≠A), 쓰지 않음] */
type A = [number, number, number];
export function valueT5(n: number, form: number): number {
  if (form === 0) return 3 ** n - 2 ** n;
  if (form === 1) return n * 2 ** (n - 1);
  if (form === 2) return 3 ** n - 3 * 2 ** n + 3;
  return 3 ** n - 2 * 2 ** n + 1;
}
/** 꼴 2 · 3 을 «모두 있는 원소의 개수 k»로 나눈 항 — c 는 k 개를 고르는 수, w 는 나머지 r 개를 정하는 수 */
export function termsT5(n: number, form: number) {
  const out: { k: number; c: number; r: number; w: number }[] = [];
  for (let k = 1; k <= n; k += 1) {
    const r = n - k;
    const w = form === 2 ? 2 ** r - 2 : 2 ** r - 1;
    if (w > 0) out.push({ k, c: choose(n, k), r, w });
  }
  return out;
}
function wrongT5(n: number, form: number): Wrong[] {
  const right = valueT5(n, form);
  const p = `2^{${n}}`;
  const lists: Wrong[][] = [
    [
      [
        3 ** n,
        "$X\\ne Y$를 보지 않고 $X\\subset Y\\subset A$인 순서쌍을 모두 셌다.",
      ],
      [
        4 ** n - 2 ** n,
        `$X$, $Y$를 $A$의 부분집합에서 따로 골라 $${p}\\times ${p}$에서 $X=Y$인 것을 뺐다.`,
      ],
      [3 ** n - 1, "$X=Y$인 경우를 하나로 보아 $1$만 뺐다."],
      [
        (2 ** n * (2 ** n - 1)) / 2,
        "포함관계를 보지 않고 서로 다른 두 부분집합을 순서 없이 골랐다.",
      ],
      [2 ** n - 1, "$Y=A$인 경우만 세었다."],
    ],
    [
      [
        n * 3 ** (n - 1),
        "$Y$에만 있는 원소를 고른 뒤 나머지 원소도 세 갈래로 보았다.",
      ],
      [2 ** n - 1, "$X$마다 원소 하나를 더한 $Y$가 하나뿐이라고 보았다."],
      [3 ** n - 2 ** n, "$Y$가 $X$보다 원소가 많기만 하면 된다고 보았다."],
      [
        choose(2 * n, n - 1),
        "포함관계를 보지 않고 원소의 개수만 맞추어 $X$, $Y$를 따로 골랐다.",
      ],
      [2 ** (n - 1), "$Y$에만 있는 원소를 하나로 정해 두고 셌다."],
    ],
    [
      [3 ** n - 2 * 2 ** n + 1, "$X=Y$인 경우를 빼지 않았다."],
      [
        3 ** n - 3 * 2 ** n,
        "세 경우를 뺀 뒤 두 경우에 함께 드는 것을 다시 더하지 않았다.",
      ],
      [
        3 ** n - 3 * 2 ** n + 1,
        "두 경우에 함께 드는 것을 하나로 보아 $1$만 더했다.",
      ],
      [3 ** n - 2 ** n, "$X\\ne Y$만 보았다."],
      [3 ** n - 3, "세 경우를 하나씩으로 보아 $3$만 뺐다."],
    ],
    [
      [
        3 ** n - 2 * 2 ** n,
        "$X=\\varnothing$이고 $Y=A$인 경우를 두 번 뺀 것을 다시 더하지 않았다.",
      ],
      [
        3 ** n - 2 ** n,
        "$X\\ne\\varnothing$, $Y\\ne A$ 가운데 한 조건만 보았다.",
      ],
      [
        3 ** n - 2,
        "$X=\\varnothing$인 경우와 $Y=A$인 경우를 하나씩으로 보아 $2$만 뺐다.",
      ],
      [
        4 ** n - 2 * 2 ** n + 1,
        `$X$, $Y$를 $A$의 부분집합에서 따로 골라 $${p}\\times ${p}$에서 공집합인 $X$와 $A$인 $Y$는 뺐으나 포함관계를 보지 않았다.`,
      ],
      [
        3 ** n - 2 * 2 ** n + 2,
        "$X=\\varnothing$이고 $Y=A$인 경우를 두 번 더했다.",
      ],
    ],
  ];
  const out: Wrong[] = [];
  for (const w of lists[form])
    if (w[0] !== right && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0]))
      out.push(w);
  return out;
}
const TAIL = [
  "$X\\ne Y$를",
  "$n(Y)=n(X)+1$을",
  "$X\\ne\\varnothing$, $Y\\ne A$, $X\\ne Y$를",
  "$X\\ne\\varnothing$, $Y\\ne A$를",
];
const BRANCH = ["X≠Y", "n(Y)=n(X)+1", "X≠∅ · Y≠A · X≠Y", "X≠∅ · Y≠A"];

export const nestedPairsCount = spec<A>({
  key: "nested-pairs-count",
  format: "객관식",
  difficulty: "심화상",
  title: "X⊂Y⊂A 인 순서쌍의 개수",
  ability: "reasoning",
  plan: "원소마다 X 와 Y 에 · Y 에만 · 어디에도 없음의 세 갈래로 보고, 붙은 조건에 따라 갈래의 수를 정하거나 빼고 더한다.",
  why: "두 집합의 포함관계를 원소마다의 세 갈래로 바꾸고, 조건 여럿이 겹치는 경우를 빼고 더하는 판단이 얽힌다.",
  concepts: [1, 6, 7],
  pre: [],
  prompt: TAIL.map(
    (t) =>
      `집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$에 대하여 $X\\subset Y\\subset A$, ${t} 만족시키는 두 집합 $X$, $Y$의 순서쌍 $(X, Y)$의 개수는?`,
  ),
  args: [],
  more: {
    domain: "n 은 3 ~ 6",
    when: "오답 넷이 서로 다르고 정답과 다르다. n 을 바꾸면 개수가 달라진다.",
    branch: "X≠Y / n(Y)=n(X)+1 / X≠∅ · Y≠A · X≠Y / X≠∅ · Y≠A",
    load: "부분집합의 쌍 4⁶ 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 3; n <= 6; n += 1)
        for (const form of [0, 1, 2, 3]) out.push([n, form, 0]);
      return out;
    },
    test: (n, form) => {
      if (wrongT5(n, form).length < 4) return "오답이 모자람";
      if (valueT5(n + 1, form) === valueT5(n, form))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, form) => `${n}:${form}`,
    same: (n, form) => [`nested:${n}:${form}`],
    audit: (n, form) =>
      wrongT5(n, form).some(([v]) => v === valueT5(n, form)) &&
      "오답이 정답과 같다",
  },
  make(n, form) {
    const v = valueT5(n, form);
    const three = `원소마다 $X$와 $Y$에 모두 있음 · $Y$에만 있음 · 어디에도 없음의 세 가지이므로, $X\\subset Y\\subset A$인 순서쌍은 $3^{${n}}=${3 ** n}$개이다.`;
    const steps =
      form === 0
        ? [
            three,
            `이 가운데 $X=Y$인 것은 $X$를 정하면 $Y$가 정해지므로 $2^{${n}}=${2 ** n}$개이다.`,
            `따라서 구하는 개수는 $${3 ** n}-${2 ** n}=${v}$이다.`,
          ]
        : form === 1
          ? [
              `원소마다 $X$와 $Y$에 모두 있음 · $Y$에만 있음 · 어디에도 없음의 세 가지이고, $n(Y)=n(X)+1$이면 $Y$에만 있는 원소가 꼭 하나이다.`,
              `그 원소를 고르는 것은 $${n}$가지이고, 나머지 원소 $${n - 1}$개는 $X$와 $Y$에 모두 있거나 어디에도 없으므로 $2^{${n - 1}}=${2 ** (n - 1)}$가지이다.`,
              `따라서 구하는 개수는 $${n}\\times ${2 ** (n - 1)}=${v}$이다.`,
            ]
          : (() => {
              // 재검토 12: 겹친 경우를 빼고 더하는 셈은 뒤 차시의 개수 공식과 같은 꼴이다 — 있어야 하는 원소를 경우로 나누어 센다
              const t = termsT5(n, form);
              const need =
                form === 2
                  ? "$Y$에만 있는 원소와 어디에도 없는 원소가 적어도 하나씩"
                  : "어디에도 없는 원소가 적어도 하나";
              const restWays =
                form === 2
                  ? (r: number) => `2^{${r}}-2`
                  : (r: number) => `2^{${r}}-1`;
              return [
                `원소마다 $X$와 $Y$에 모두 있음 · $Y$에만 있음 · 어디에도 없음의 세 가지이다. $X\\ne\\varnothing$이면 모두 있는 원소가 적어도 하나, $Y\\ne A$이면 어디에도 없는 원소가 적어도 하나 있어야 하고${form === 2 ? ", $X\\ne Y$이면 $Y$에만 있는 원소가 적어도 하나 있어야 한다" : ""}.`,
                `모두 있는 원소가 $k$개이면 그 원소를 고르는 방법은 $_{${n}}\\mathrm{C}_{k}$가지이고, 나머지 $${n}-k$개는 $Y$에만 있거나 어디에도 없되 ${need} 있어야 하므로 $2^{${n}-k}${form === 2 ? "-2" : "-1"}$가지이다.`,
                `${t.map(({ k, c, r, w }) => `$k=${k}$이면 $${c}\\times(${restWays(r)})=${c * w}$`).join(", ")}이다.`,
                // 더할 값이 하나뿐이면 «6=6» 이 되지 않게 등호 없이 적는다(HC20203 통과 뒤 고침)
                t.length === 1
                  ? `따라서 구하는 개수는 $${v}$이다.`
                  : `따라서 구하는 개수는 $${t.map(({ c, w }) => c * w).join("+")}=${v}$이다.`,
              ];
            })();
    return {
      branch: BRANCH[form],
      form,
      slots: [n],
      answer: `$${v}$`,
      wrong: pickAt(
        wrongT5(n, form) as [number, string][],
        v,
        n * 2 + form * 3,
      ),
      steps,
    };
  },
  check(slots, form) {
    const [n] = slots.map(int);
    need(n >= 2 && n <= 7);
    // 두 부분집합의 쌍을 모두 넣어 본다(공식을 쓰지 않는다)
    const bits = (m: number) =>
      m
        .toString(2)
        .split("")
        .filter((d) => d === "1").length;
    const all = (1 << n) - 1;
    let count = 0;
    let nested = 0;
    let equal = 0;
    for (let y = 0; y <= all; y += 1)
      for (let x = 0; x <= all; x += 1) {
        if ((x & y) !== x) continue;
        nested += 1;
        if (x === y) equal += 1;
        const ok =
          form === 0
            ? x !== y
            : form === 1
              ? bits(y) === bits(x) + 1
              : form === 2
                ? x !== 0 && y !== all && x !== y
                : x !== 0 && y !== all;
        if (ok) count += 1;
      }
    if (form === 0) return res(count, [nested, equal]);
    if (form === 1) return res(count, [2 ** (n - 1)]);
    // 꼴 2 · 3: X 의 원소의 개수마다 맞는 쌍을 따로 센 항
    const byK = new Map<number, number>();
    for (let y = 0; y <= all; y += 1)
      for (let x = 1; x <= all; x += 1) {
        if ((x & y) !== x || y === all || (form === 2 && x === y)) continue;
        byK.set(bits(x), (byK.get(bits(x)) ?? 0) + 1);
      }
    return res(
      count,
      [...byK].sort((a, b) => a[0] - b[0]).map(([, t]) => t),
    );
  },
});
