import { need, int, range, res } from "../../check";
import { sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function values(a: number, b: number, c: number, k: number) {
  const xs =
    k === 2 ? range(-2, a - 1) : k ? range(a + 1, b) : range(a + 2, b - 1);
  return { xs, ans: sum(xs) };
}
const result = (k: number, h: number, n: number) =>
  (k ? "ㄴ, $x=" : "ㄱ, $x\\ge ") + h + "$, $" + n + "$";
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [2, 7, 4, 0],
  [4, 8, 3, 2],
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
  plan: "모든 실수에서의 등호 조건을 확인하고 나머지 식을 거짓으로 만드는 정수를 모은다.",
  why: "반례를 찾는 범위와 전체 실수에서 판단하는 범위가 다르다.",
  prompt: [
    "ㄱ. $\\sqrt{(x-@)^2}\\ge x-@$\nㄴ. $x^2-@x+@\\ge 0$",
    "ㄱ. $\\sqrt{(@-x)^2}\\le @-x$\nㄴ. $x^2-@x+@\\ge 0$",
    "ㄱ. $\\sqrt{(@-x)^2}\\le x-@$\nㄴ. $x^2-@x+@\\ge 0$",
  ].map(
    (pair, i) =>
      "다음 두 부등식 중 모든 실수 $x$에서 성립하는 것을 모두 골라 기호를 쓰고, 고른 부등식에서 등호가 성립하는 $x$의 값 또는 범위를 구하시오. 또 나머지 부등식의 반례가 되는 " +
      ["$@$ 이상인", "$@$ 이하인", "$@\\le x\\le @$인"][i] +
      " 정수 $x$의 합을 구하시오.\n" +
      pair,
  ),
  args: [],
  more: {
    domain: "제곱근과 이차식",
    when: "등호를 포함하면 반례 합이 달라진다.",
    branch: "절댓값이 원래 값 이상 / 완전제곱",
    load: "정수 여섯 이하",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { xs, ans } = values(a, b, c, k);
      if (k === 2)
        return [
          sum(range(1, a - 1)),
          sum(range(-2, a)),
          xs.length,
          ans - xs[0],
          ans - xs.at(-1)!,
        ].includes(ans)
          ? "범위나 끝점 무시"
          : false;
      return differs(ans, k ? [a, b, 2 * c, c * c] : [a + b, a * b, c], [
        xs.length,
        ans + a,
        ans - b,
        ans - xs[0],
        ans - xs.at(-1)!,
        k ? ans + b + 1 : ans + a + 1,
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
      slots:
        k === 2
          ? [-2, b, a, a, 2 * c, c * c]
          : k
            ? [b, a, a, 2 * c, c * c]
            : [a + 2, c, c, a + b, a * b],
      answer: result(k, c, ans),
      branch: k ? "완전제곱" : "절댓값이 원래 값 이상",
      steps: k
        ? [
            `ㄴ에서 $x^2-${2 * c}x+${c * c}=(x-${c})^2\\ge 0$은 항상 성립하며 등호는 $x=${c}$에서만 성립한다.`,
            k === 2
              ? `ㄱ의 좌변은 $|${a}-x|=|x-${a}|$이므로 $x\\ge ${a}$일 때만 ㄱ이 성립한다.`
              : `ㄱ의 좌변은 $|${a}-x|$이다. $x\\le ${a}$이면 우변과 같고 $x>${a}$이면 우변이 음수이므로 ㄱ은 성립하지 않는다.`,
            `따라서 답은 ㄴ이고 ${k === 2 ? "$-2$ 이상 " : ""}$${b}$ 이하인 정수 중 반례는 $${xs.join(", ")}$이다.`,
            `합은 $${xs
              .filter((x) => x !== 0)
              .map((x) => (x < 0 ? "(" + x + ")" : x))
              .join("+")}=${ans}$이다.`,
          ]
        : [
            `ㄱ의 좌변은 $|x-${c}|$이고 이는 항상 $x-${c}$ 이상이다. 등호는 $x-${c}\\ge 0$, 즉 $x\\ge ${c}$일 때 성립한다.`,
            `ㄴ의 좌변은 $(x-${a})(x-${b})$이다. 따라서 $${a}<x<${b}$일 때에만 음수이다.`,
            `답은 ㄱ이다. $${a + 2}$ 이상인 정수 중 ㄴ의 반례는 $${xs.join(", ")}$이다.`,
            `합은 $${xs
              .filter((x) => x !== 0)
              .map((x) => (x < 0 ? "(" + x + ")" : x))
              .join("+")}=${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c, d, e, f] = slots.map(int);
    if (form === 2) {
      need(c === d && e * e === 4 * f);
      return res(
        result(
          form,
          e / 2,
          sum(range(a, b).filter((x) => Math.abs(c - x) > x - d)),
        ),
        [b],
      );
    }
    if (form === 1) {
      need(b === c && d * d === 4 * e);
      return res(
        result(
          form,
          d / 2,
          sum(range(1, a).filter((x) => Math.sqrt((b - x) ** 2) > c - x)),
        ),
      );
    }
    need(b === c);
    const bad = range(1, e).filter((x) => x * x + e < d * x);
    need(bad.length > 0 && (bad[0] - 1) * (bad.at(-1)! + 1) === e);
    return res(result(0, b, sum(bad.filter((x) => x >= a))));
  },
});
