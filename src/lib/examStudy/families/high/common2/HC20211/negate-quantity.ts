import { int, range, res } from "../../check";
import { differs, sum, set } from "./numbers";
import { spec } from "../../spec";

const bases = [
  [2, 3, 5, 7, 11],
  [1, 3, 6, 8, 10],
  [2, 4, 5, 8, 9],
  [1, 2, 5, 7, 9],
];
function limits(d: number, k: number) {
  const U = bases[k],
    values = U.map((x) =>
      Math.abs((k === 2 ? (x - 6) * (x - 5) : x * (k === 3 ? x + 1 : x)) - d),
    ),
    lo = Math.min(...values),
    hi = Math.max(...values),
    v = k % 2 ? lo : hi;
  return { U, values, lo, hi, v, ans: (v * (v + 1)) / 2 };
}
type Row = [d: number, k: number];
const rows: Row[] = [
  [22, 0],
  [31, 1],
  [58, 2],
  [41, 3],
];

export const negateQuantity = spec<Row>({
  key: "negate-quantity",
  title: "한정어와 부등호를 함께 바꾸어 부정이 참인 경우 찾기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-09-c4"],
  plan: "주어진 명제를 거짓으로 만드는 경우를 찾기 위해 한정어와 부등호를 함께 바꾸어 경계를 찾는다.",
  why: "현재 범위의 거리만 비교하되 부정할 때 큰 쪽을 쓸지 작은 쪽을 쓸지와 경계 포함을 동시에 따져야 한다.",
  prompt: bases.map(
    (U, k) =>
      "전체집합은 $U=" +
      set(U) +
      "$이고 $m$은 자연수이다. 다음 명제의 부정이 참이 되도록 하는 자연수 $m$의 합을 구하시오.\n$U$의 " +
      (k % 2 ? "어떤" : "모든") +
      " 원소 $x$에 대하여 $|" +
      (k === 2 ? "(x-6)(x-5)" : k === 3 ? "x(x+1)" : "x^2") +
      "-@|<m$이다.",
  ),
  args: [],
  more: {
    domain: "서로 다른 다섯 자연수로 구성한 집합과 22부터 58 사이의 기준",
    when: "한정어를 바꾸지 않거나 경계의 등호를 빼면 합이 다르다.",
    branch: "보편명제 부정 / 존재명제 부정",
    load: "다섯 차이의 절댓값과 자연수의 합",
    count: 4,
    each: () => rows,
    test(d, k) {
      const { U, lo, hi, ans, v } = limits(d, k);
      return differs(
        ans,
        [...U, d],
        [
          v,
          ((v - 1) * v) / 2,
          ((v + 1) * (v + 2)) / 2,
          k % 2 ? (hi * (hi + 1)) / 2 : (lo * (lo + 1)) / 2,
          0,
        ],
      );
    },
    twin: (d, k) => [d, k].join("/"),
    same: (d, k) => ["not:" + limits(d, k).values.join(":")],
  },
  make(d, k) {
    const { values, v, ans } = limits(d, k);
    return {
      form: k,
      branch: k % 2 ? "존재의 부정" : "보편의 부정",
      slots: [d],
      answer: `$${ans}$`,
      steps: [
        "거짓인 명제의 부정은 참이다. 한정어와 부등호를 함께 바꾸어 원래 명제가 거짓이 되는 경우를 찾는다.",
        `부정은 다음과 같다. ‘$U$의 ${k % 2 ? "모든" : "어떤"} 원소 $x$에 대하여 $|${k === 2 ? "(x-6)(x-5)" : k === 3 ? "x(x+1)" : "x^2"}-${d}|\\ge m$이다.’`,
        `$U$의 작은 원소부터 계산한 절댓값은 차례로 $${values.join(", ")}$이다.`,
        `${k % 2 ? "다섯 값이 모두" : "다섯 값 중 하나라도"} $m$ 이상이어야 하므로 $m$은 ${k % 2 ? "가장 작은 값" : "가장 큰 값"} $${v}$ 이하이다.`,
        `따라서 자연수 $m$의 합은 $\\dfrac{${v}\\times ${v + 1}}{2}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const d = int(slots[0]),
      U = bases[form];
    let ans = 0;
    for (let m = 1; m <= 200; m++) {
      let hits = 0;
      for (const x of U) {
        const t = x * x + (form === 2 ? 30 - 11 * x : form === 3 ? x : 0);
        if (d - m < t && t < d + m) hits++;
      }
      if (form % 2 ? hits === 0 : hits !== U.length) ans += m;
    }
    return res(ans);
  },
});
