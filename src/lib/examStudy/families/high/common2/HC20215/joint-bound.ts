import { int, res } from "../../check";
import { spec } from "../../spec";

function edge(a: number, b: number, h: number, k: number) {
  const r = (a + 2 * b) / 5,
    d = r - a,
    e = 2 * r - b,
    ans = k ? Math.round(5 * h - (2 * a - b) ** 2) : -a * a - b * b;
  return { r, d, e, ans };
}
const response = (k: number, n: number, x: number, y: number) =>
  k ? `$\\frac{${n}}{5}$, $x+y=\\frac{${x}}{5}$` : `$${n}$, $(${x}, ${y})$`;
type Row = [a: number, b: number, h: number, k: number];
const rows: Row[] = [
  [5, 2, 0, 0],
  [3, 12, 34, 1],
  [6, 2, 0, 0],
  [4, 17, 47, 1],
];

export const jointBound = spec<Row>({
  key: "joint-bound",
  title: "두 제곱의 등호와 상수의 경계",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-14-c1"],
  plan: "$x-y$와 $y$를 묶거나 합을 한 문자로 놓고 두 제곱의 합을 다시 완전제곱식으로 바꾼다.",
  why: "독립인 경우에는 $x-y$와 $y$의 값을 동시에 만족하는 순서쌍을 찾는다. 합이 같으면 두 제곱을 따로 최소화할 수 없다.",
  prompt: [
    "모든 실수 $x$, $y$에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 최댓값과 이때 등호가 성립하는 순서쌍 $(x,y)$를 구하시오.\n$x^2-2xy+2y^2-@x+@y\\ge k$",
    "모든 실수 $x$, $y$에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 최솟값과 이때 등호가 성립하는 $x$, $y$ 사이의 관계식을 구하시오.\n$@-(x+y-@)^2-(2x+2y-@)^2\\le k$",
  ],
  args: [],
  more: {
    domain: "실수 둘의 이차식",
    when: "경계에서 대입하여 등호를 달성한다.",
    branch: "독립인 두 일차식 / 동시에 $0$이 될 수 없는 두 항",
    load: "한 번의 완전제곱 또는 연립",
    count: 4,
    each: () => rows,
    test(a, b, h, k) {
      const { r, d, e, ans } = edge(a, b, h, k);
      if (k && ((a + 2 * b) % 5 === 0 || !d || !e)) return "등호 조건";
      const wrong = k
        ? [
            h,
            h - d * d,
            h - e * e,
            h - (2 * a - b) ** 2,
            h - (a - b / 2) ** 2,
            0,
            -ans,
          ]
        : [-a * a, -b * b, -a * a - (a - b) ** 2, 0, -ans];
      if (k) {
        wrong.push(h - (Math.round(r) - a) ** 2 - (2 * Math.round(r) - b) ** 2);
        return wrong.includes(ans / 5) ? "한 항 누락" : false;
      }
      return wrong.includes(ans) ? "한 제곱 누락" : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["joint-bound:" + v.join(":")],
  },
  make(a, b, h, k) {
    const { r, d, e, ans } = edge(a, b, h, k),
      u = a + b;
    return {
      form: k,
      slots: k ? [h, a, b] : [2 * a, 2 * (a - b)],
      branch: k ? "동시에 $0$이 될 수 없는 두 항" : "독립인 두 일차식",
      answer: response(k, ans, k ? a + 2 * b : u, b),
      steps: k
        ? [
            `$t=x+y$로 놓으면 빼는 두 제곱은 $(t-${a})^2$과 $(2t-${b})^2$이다. $2\\times ${a}=${2 * a}\\ne ${b}$이므로 동시에 $0$이 될 수 없다.`,
            `두 제곱의 합은 $5t^2-${2 * a + 4 * b}t+${a * a + b * b}=5\\left(t-\\frac{${a + 2 * b}}{5}\\right)^2+\\frac{${(2 * a - b) ** 2}}{5}$이다.`,
            `좌변은 $\\frac{${ans}}{5}-5\\left(t-\\frac{${a + 2 * b}}{5}\\right)^2\\le \\frac{${ans}}{5}$이고 등호는 $t=\\frac{${a + 2 * b}}{5}$일 때만 성립한다.`,
            `실제로 $x=\\frac{${a + 2 * b}}{5}$, $y=0$이면 좌변은 $${h}-\\frac{${(2 * a - b) ** 2}}{5}=\\frac{${ans}}{5}$이다. 더 작은 $k$는 불가능하므로 최솟값은 $\\frac{${ans}}{5}$이고 등호 조건은 $x+y=\\frac{${a + 2 * b}}{5}$이다.`,
          ]
        : [
            `좌변은 $(x-y)^2+y^2-${2 * a}(x-y)-${2 * b}y$이다.`,
            `따라서 $(x-y-${a})^2+(y-${b})^2-${a * a}-${b * b}\\ge ${ans}$이다.`,
            `등호는 $x-y=${a}$이고 $y=${b}$일 때, 즉 $(x,y)=(${u}, ${b})$일 때만 성립한다.`,
            `실제로 대입하면 $${u * u}-${2 * u * b}+${2 * b * b}-${2 * a * u}+${2 * (a - b) * b}=${ans}$이다. 더 큰 $k$는 불가능하므로 최댓값은 $${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int);
    if (form) {
      const value = (t: number) => a - (t - b) ** 2 - (2 * t - c) ** 2;
      const h = (value(1) - value(-1)) / 20;
      return res(
        response(form, Math.round(value(h) * 5), Math.round(h * 5), 0),
      );
    }
    const x = a - b / 2,
      y = x - a / 2;
    return res(
      response(form, x * x - 2 * x * y + 2 * y * y - a * x + b * y, x, y),
    );
  },
});
