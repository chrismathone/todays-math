/**
 * 심화하 · 단답형 (통합 — HC10301 곱의 법칙) — X의 모든 원소 x에서 두 조건을 만족시키는 X에서 Y로의 함수의 개수.
 * 결정적인 판단(둘): 조건은 원소마다 따로 걸리므로 x마다 두 조건을 함께 만족하는 f(x)의 값을 Y에서 고르고(원소마다
 * 가능한 값의 수가 다르다), 함수는 원소마다 값을 하나씩 정한 것이므로 그 수를 곱한다.
 * 흔한 오해 «한 조건만 본다» · «가능한 값의 수를 더한다» · «모든 원소에 같은 수를 쓴다»는 모든 문항에서 다른 답을 낸다(test).
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { listText, readList, steady } from "./kit";

const VALUE = "m2-04-01-c3";
const PRODUCT = "h1-03-01-c2";

const XS = [
  [1, 2, 3],
  [0, 1, 2],
  [1, 2, 3, 4],
  [-1, 0, 1, 2],
  [0, 1, 2, 3],
];
const YS = [
  [1, 2, 3, 4],
  [0, 1, 2, 3, 4],
  [1, 2, 3, 4, 5],
  [-1, 0, 1, 2, 3],
  [2, 3, 4, 5, 6],
];
/** 첫 조건의 꼴: x+f(x) ≥ k · x·f(x) ≤ k · |f(x)−x| ≤ k. 둘째 조건: x+f(x)가 짝수 · f(x)≠x */
const FIRST = ["x+f(x)\\ge @", "xf(x)\\le @", "|f(x)-x|\\le @"];
const SECOND = ["$x+f(x)$가 짝수", "$f(x)\\ne x$"];
const one = (c: number, x: number, y: number, k: number) =>
  c === 0 ? x + y >= k : c === 1 ? x * y <= k : Math.abs(y - x) <= k;
const two = (d: number, x: number, y: number) =>
  d === 0 ? (x + y) % 2 === 0 : y !== x;
/** X, Y, 첫 조건의 꼴, k, 둘째 조건의 꼴 */
type A = [xs: number[], ys: number[], c: number, k: number, d: number];
function counts(
  xs: readonly number[],
  ys: readonly number[],
  c: number,
  k: number,
  d: number,
) {
  const both = xs.map((x) => ys.filter((y) => one(c, x, y, k) && two(d, x, y)));
  const first = xs.map((x) => ys.filter((y) => one(c, x, y, k)).length);
  return { both, n: both.map((b) => b.length), first };
}
const product = (vs: readonly number[]) => vs.reduce((s, v) => s * v, 1);
const solveSlots =
  (form: number) =>
  ([xt, yt, kt]: readonly string[]) => {
    const [xs, ys] = [readList(String(xt)), readList(String(yt))];
    const k = Number(kt);
    need(Number.isInteger(k), "k가 정수가 아니다");
    return `${product(counts(xs, ys, Math.floor(form / 2), k, form % 2).n)}`;
  };

export const condCount = spec<A>({
  key: "count-functions-with-elementwise-conditions",
  format: "단답형",
  difficulty: "심화하",
  title: "원소마다 조건을 만족시키는 함수의 개수",
  ability: "reasoning",
  plan: "X의 원소마다 두 조건을 함께 만족시키는 f(x)의 값을 Y에서 모두 찾고, 그 개수를 곱의 법칙으로 곱한다.",
  why: "조건은 X의 원소마다 따로 걸려 원소마다 고를 수 있는 값의 수가 다르고, 함수는 원소마다 값을 하나씩 정한 것이므로 그 수를 곱한다.",
  concepts: [1, 3],
  pre: [VALUE, PRODUCT],
  prompt: FIRST.flatMap((f) =>
    SECOND.map(
      (s) =>
        `두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $X$에서 $Y$로의 함수 $f$ 가운데 $X$의 모든 원소 $x$에 대하여 $${f}$이고 ${s}인 것의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "X는 원소 셋 · 넷, Y는 원소 넷 · 다섯인 연이은 정수, 첫 조건은 x+f(x) ≥ k · xf(x) ≤ k · |f(x)−x| ≤ k, 둘째 조건은 x+f(x)가 짝수 · f(x) ≠ x",
    when: "원소마다 고를 수 있는 값이 하나 이상이고 그 수가 모두 같지 않다. 둘째 조건이 값을 하나 이상 떨어뜨린다. 한 조건만 본 수 · 더한 수가 답과 다르다. 답이 발문에 보이지 않는다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "x+f(x) ≥ k / xf(x) ≤ k / |f(x)−x| ≤ k",
    load: "답 200 이하",
    each: () =>
      spread(
        grid(XS, YS, [0, 1, 2], [-2, -1, 0, 1, 2, 3, 4, 5, 6], [0, 1]).filter(
          ([, , c, k]) => (c === 2 ? k >= 1 && k <= 3 : true),
        ),
        "h2-0301-cond-count",
      ) as A[],
    test: (xs, ys, c, k, d) => {
      const { n, first } = counts(xs, ys, c, k, d);
      const ans = product(n);
      const slots = [listText(xs), listText(ys), String(k)];
      return (
        (n.some((v) => !v) && "값이 없는 원소") ||
        (ans > 200 && "답이 큼") ||
        (new Set(n).size === 1 && "원소마다 같은 수") ||
        // 첫 조건만으로 고를 수 있는 값이 모든 원소에서 Y 전체이면 첫 조건이 쓸모없다.
        (first.every((v) => v === ys.length) && "첫 조건이 쓸모없음") ||
        (product(first) === ans && "둘째 조건을 빼도 같은 답") ||
        (n.reduce((s, v) => s + v, 0) === ans && "더해도 같은 답") ||
        // 등호를 빼고 읽어도(≤ k 를 < k 로) 같은 답이면 경계가 쓰이지 않는다 — x+f(x)가 짝수이면 f(x)−x도 짝수라
        // |f(x)−x| ≤ 3 의 3은 닿지 않는다(셋째 검토 9 — 145, 147, 149).
        (product(counts(xs, ys, c, c === 0 ? k + 1 : k - 1, d).n) === ans &&
          "등호를 빼도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots(c * 2 + d)) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (xs, ys, c, k, d) => `${xs}|${ys}|${c}|${k}|${d}`,
    // 조건의 꼴이 같고 원소마다 고를 수 있는 값의 수(모음)가 같으면 같은 문항으로 본다.
    same: (xs, ys, c, k, d) => [
      `h2f1:cond:${c}|${d}|${[...counts(xs, ys, c, k, d).n].sort((p, q) => p - q)}`,
    ],
    count: 10,
  },
  make(xs, ys, c, k, d) {
    const { both, n } = counts(xs, ys, c, k, d);
    const ans = product(n);
    const cond = FIRST[c].replace("@", String(k));
    const rows = xs.map(
      (x, i) =>
        `$x=${x}$이면 $f(${x})$는 ${both[i].map((y) => `$${y}$`).join(", ")}의 $${n[i]}$가지`,
    );
    return {
      branch: ["x+f(x) ≥ k", "xf(x) ≤ k", "|f(x)−x| ≤ k"][c],
      form: c * 2 + d,
      slots: [listText(xs), listText(ys), String(k)],
      answer: `$${ans}$`,
      steps: [
        `조건은 $X$의 원소마다 따로 걸리므로 원소마다 $${cond}$이고 ${SECOND[d]}인 $f(x)$의 값을 $Y$에서 고른다.`,
        `${rows.join(", ")}이다.`,
        `함수 $f$는 $X$의 원소마다 값을 하나씩 정한 것이므로 곱의 법칙에 따라 그 개수는 $${n.join("\\times ")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 X, Y, k와 조건의 꼴로 원소마다 고를 수 있는 값을 다시 세어 곱한다.
    const [xs, ys] = [readList(String(slots[0])), readList(String(slots[1]))];
    const f = Number(form ?? 0);
    const { n } = counts(xs, ys, Math.floor(f / 2), Number(slots[2]), f % 2);
    return res(num(product(n)));
  },
});
