import { int, range, res } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function roots(a: number, b: number, k: number) {
  const h = k ? a : a + b,
    l = k ? -b : a - b;
  const d = b === 5 ? 3 : 5,
    v = a * d;
  return { h, l, d, v, ans: k ? a - d : h + l + h * l };
}
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [7, 3, 0],
  [8, 5, 1],
  [6, 4, 0],
  [9, 2, 1],
];

export const equalRoots = spec<Row>({
  key: "equal-roots",
  title: "진리집합이 같도록 하는 계수 결정",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-09-c3", "h2-02-10-c3"],
  plan: "두 진리집합을 같게 놓고 다른 근도 전체집합에서 확인한다.",
  why: "한 방향에서만 식을 만족하거나 범위 밖의 근을 쓰는 오류를 찾는다.",
  prompt: [
    "실수 $x$에 대한 두 조건이 있다.\n$p:|x-@|=@$\n$q:x^2-ax+b=0$\n$p$가 $q$이기 위한 필요충분조건일 때 실수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
    "자연수 $x$에 대한 두 조건이 있다.\n$p:x^2-@x-@=0$\n$q:x^2-mx-@=0$\n$p$가 $q$이기 위한 필요충분조건이 되도록 하는 실수 $m$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "절댓값의 두 해 또는 양의 근 하나",
    when: "양의 근과 음의 근의 처리를 바꾸면 계수가 달라진다.",
    branch: "두 근 전체 / 자연수인 근 하나",
    load: "인수분해 두 번 이내",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const { h, l, d, v, ans } = roots(a, b, k);
      const wrong = k
        ? [a - b, a + d, -b + v / b, -b - v / b, 0]
        : [
            l + h,
            l * h,
            l,
            h,
            2 * l + l * l,
            2 * h + h * h,
            a * a + b * b + 2 * a,
          ];
      return differs(ans, k ? [a - b, a * b, v] : [a, b], wrong);
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["equal-roots:" + v.join(":")],
  },
  make(a, b, k) {
    const { h, l, d, v, ans } = roots(a, b, k);
    return {
      form: k,
      slots: k ? [a - b, a * b, v] : [a, b],
      branch: k ? "자연수인 근 하나" : "두 근 전체",
      answer: `$${ans}$`,
      steps: k
        ? [
            `$x^2-${a - b}x-${a * b}=(x-${a})(x+${b})$이다. $x$는 자연수이므로 $p$의 진리집합은 $\\{${a}\\}$이다.`,
            `두 진리집합이 같아야 하므로 $${a * a}-${a}m-${v}=0$에서 $m=${a}-${d}=${ans}$이다.`,
            `이때 $x^2-${ans}x-${v}=(x-${a})(x+${d})$이다. 다른 근 $-${d}$는 자연수가 아니므로 $q$의 진리집합도 $\\{${a}\\}$이다.`,
            `따라서 구하는 값은 $m=${ans}$이다.`,
          ]
        : [
            `$x-${a}=\\pm ${b}$에서 $p$의 진리집합은 $\\{${l}, ${h}\\}$이다.`,
            `두 조건이 서로 필요충분조건이므로 $q$도 이 두 수에서만 참이다.`,
            `따라서 $x^2-ax+b=(x-${l})(x-${h})=x^2-${l + h}x+${l * h}$이다.`,
            `$a=${l + h}$, $b=${l * h}$이므로 $a+b=${l + h}+${l * h}=${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [s, r, v] = slots.map(int);
    const xs = range(form ? 1 : -60, 60).filter((x) =>
      form ? x * x === s * x + r : Math.abs(x - s) === r,
    );
    if (form) {
      const pos = xs[0];
      const m = (pos ** 2 - v) / pos;
      if (xs.length !== 1 || m - pos >= 1) throw Error("자연수인 다른 근");
      return res(m);
    }
    const [x, y] = xs,
      lin = (x * x - y * y) / (x - y);
    return res(lin + (lin * x - x * x));
  },
});
