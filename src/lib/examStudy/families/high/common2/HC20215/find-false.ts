import { need, int, range, res } from "../../check";
import { sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function values(a: number, b: number, c: number, k: number) {
  const xs = k ? range(a + 1, b) : range(a + 1, b - 1);
  return { xs, ans: sum(xs) };
}
const result = (k: number, h: number, n: number) =>
  (k ? "ㄴ, $x=" : "ㄱ, $x\\ge ") + h + "$, $" + n + "$";
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [2, 7, 4, 0],
  [4, 8, 3, 1],
  [3, 9, 7, 0],
  [6, 11, 5, 1],
];

export const findFalse = spec<Row>({
  key: "find-false",
  title: "절대부등식의 등호와 다른 식의 반례",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-14-c1"],
  plan: "모든 실수에서의 등호 조건을 확인하고 나머지 식을 거짓으로 만드는 자연수만 모은다.",
  why: "반례를 찾는 범위와 전체 실수에서 판단하는 범위가 다르다.",
  prompt: [
    "ㄱ. $\\sqrt{(x-@)^2}\\ge x-@$\nㄴ. $x^2-@x+@\\ge 0$",
    "ㄱ. $\\sqrt{(@-x)^2}\\le @-x$\nㄴ. $x^2-@x+@\\ge 0$",
  ].map(
    (pair, i) =>
      "다음 두 부등식 중 모든 실수 $x$에서 성립하는 것을 모두 골라 기호를 쓰고, 고른 부등식에서 등호가 성립하는 $x$의 범위를 구하시오. 또 나머지 부등식에 대하여 다음 범위에서 반례가 되는 정수 $x$의 합을 구하시오.\n범위: " +
      (i ? "$1\\le x\\le @$" : "$1\\le x$") +
      "\n" +
      pair,
  ),
  args: [],
  more: {
    domain: "제곱근과 이차식",
    when: "등호를 포함하면 반례 합이 달라진다.",
    branch: "제곱근이 항상 큼 / 완전제곱",
    load: "자연수 다섯 이하",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { xs, ans } = values(a, b, c, k);
      return differs(ans, k ? [a, b, 2 * c, c * c] : [a + b, a * b, c], [
        xs.length,
        ans + a,
        ans - b,
        ans - xs[0],
        ans - xs.at(-1)!,
        sum(range(1, a - 1)),
        0,
      ]);
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["find-false:" + v.join(":")],
  },
  make(a, b, c, k) {
    const { xs, ans } = values(a, b, c, k);
    return {
      form: k,
      slots: k ? [b, a, a, 2 * c, c * c] : [c, c, a + b, a * b],
      answer: result(k, c, ans),
      branch: k ? "완전제곱" : "제곱근이 항상 큼",
      steps: k
        ? [
            `ㄴ에서 $x^2-${2 * c}x+${c * c}=(x-${c})^2\\ge 0$은 항상 성립하며 등호는 $x=${c}$에서만 성립한다.`,
            `ㄱ의 좌변은 $|${a}-x|$이다. $x\\le ${a}$이면 우변과 같고 $x>${a}$이면 우변이 음수이므로 ㄱ은 성립하지 않는다.`,
            `따라서 답은 ㄴ이고 $${b}$ 이하의 반례는 $${xs.join(", ")}$이다.`,
            `합은 $${xs.join("+")}=${ans}$이다.`,
          ]
        : [
            `ㄱ의 좌변은 $|x-${c}|$이고 이는 항상 $x-${c}$ 이상이다. 등호는 $x-${c}\\ge 0$, 즉 $x\\ge ${c}$일 때 성립한다.`,
            `ㄴ의 좌변은 $(x-${a})(x-${b})$이므로 $${a}<x<${b}$일 때에만 음수이다.`,
            `따라서 답은 ㄱ이고 ㄴ의 반례인 자연수는 $${xs.join(", ")}$이다.`,
            `합은 $${xs.join("+")}=${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c, d, e] = slots.map(int);
    if (form) {
      need(b === c && d * d === 4 * e);
      const bad = range(1, a).filter((x) => Math.sqrt((b - x) ** 2) > c - x);
      return res(result(form, d / 2, sum(bad)));
    }
    need(a === b && Number.isInteger(Math.sqrt(c * c - 4 * d)));
    const bad = range(1, d).filter((x) => x * x + d < c * x);
    need(bad.length > 0);
    return res(result(0, b, sum(bad)));
  },
});
