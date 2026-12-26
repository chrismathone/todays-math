import { int, range, res, need } from "../../check";

import { spec } from "../../spec";

type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [7, 3, 0],
  [8, 5, 1],
  [6, 4, 0],
  [9, 2, 1],
];
const fraction = (v: number) => "$\\frac{" + v + "}{2}$";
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
    "실수 $x$에 대한 두 조건이 있다.\n$p:|x-@|=@$이고 $x<@$\n$q:x^2-ax+b=0$\n$p$가 $q$이기 위한 필요충분조건일 때 실수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
    "자연수 $x$에 대한 두 조건이 있다.\n$p:x^2-@x-@=0$\n$q:(x-m)(x-2m+@)=0$\n$p$가 $q$이기 위한 필요충분조건이 되도록 하는 실수 $m$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "한쪽만 남긴 절댓값의 해 또는 양의 근 하나",
    when: "한 방향의 포함만으로는 후보가 여러 개이다.",
    branch: "중근 / 자연수인 다른 근 제외",
    load: "후보 둘의 대입",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const h = a - b,
        d = b === 5 ? 11 : 12;
      if (!k) {
        const ans = h * h + 2 * h;
        return [
          a,
          b,
          a + b,
          h * h,
          2 * h,
          2 * a + a * a - b * b,
          -2 * h + h * h,
        ].includes(ans)
          ? "두 근을 모두 사용"
          : false;
      }
      const wrong = [a, -b, (d - b) / 2, 2 * a - d, 0];
      return d >= 2 * a ||
        d <= a ||
        (a + d) % 2 === 0 ||
        wrong.includes((a + d) / 2)
        ? "잘못된 후보"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["equal-roots:" + v.join(":")],
  },
  make(a, b, k) {
    const h = a - b,
      d = b === 5 ? 11 : 12,
      v = a + d;
    return {
      form: k,
      slots: k ? [a - b, a * b, d] : [a, b, a],
      branch: k ? "자연수인 다른 근 제외" : "중근",
      answer: k ? fraction(v) : `$${2 * h + h * h}$`,
      steps: k
        ? [
            `$x^2-${a - b}x-${a * b}=(x-${a})(x+${b})$이다. $x$는 자연수이므로 $p$의 진리집합은 $\\{${a}\\}$이다.`,
            `$x=${a}$에서 $q$가 참이려면 $m=${a}$ 또는 $2m-${d}=${a}$이다. 후보는 $${a}$와 ${fraction(v)}이다.`,
            `$m=${a}$이면 $2m-${d}=${2 * a}-${d}=${2 * a - d}$도 자연수이다. 따라서 $x=${2 * a - d}$에서 $q$만 참이다.`,
            `$m=${fraction(v).slice(1, -1)}$이면 두 근 중 $m$은 자연수가 아니고 $2m-${d}=${a}$이다. 이때에만 두 진리집합이 같으므로 구하는 값은 ${fraction(v)}이다.`,
          ]
        : [
            `절댓값의 식에서 $x=${h}$ 또는 $x=${a + b}$이다. $${a}-${h}=${a - h}>0$이고 $${a + b}-${a}=${b}>0$이므로 $p$의 진리집합은 $\\{${h}\\}$이다.`,
            `$p$가 충분조건이므로 $x=${h}$는 $q$의 방정식의 근이다. 필요조건이기도 하므로 다른 실근은 없어야 한다.`,
            `따라서 $${h}$는 중근이다. $x^2-ax+b=(x-${h})^2=x^2-${2 * h}x+${h * h}$이다.`,
            `$a=${2 * h}$, $b=${h * h}$이므로 $a+b=${2 * h}+${h * h}=${2 * h + h * h}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [s, t, v] = slots.map(int);
    const P = range(form ? 1 : -80, 80).filter((x) =>
      form ? x * x === s * x + t : Math.abs(x - s) === t && x < v,
    );
    need(P.length === 1);
    const h = P[0];
    if (form) {
      const doubled = [2 * h, h + v].filter((j) =>
        range(1, 100).every(
          (x) => (2 * x === j || x === j - v) === P.includes(x),
        ),
      );
      need(doubled.length === 1);
      return res(fraction(doubled[0]));
    }
    const coeff = range(1, 100).find((a) => a * a === 4 * h * (a - h));
    if (coeff === undefined) throw Error("한 해를 갖는 계수 누락");
    return res(coeff + coeff * h - h * h, [v - h, s + t - v]);
  },
});
