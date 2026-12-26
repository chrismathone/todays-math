import { int, range, res, need } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function situation(a: number, b: number, s: number, k: number) {
  const x = s - b,
    y = k ? s / a : s - a,
    d = k ? 2 * s - b : s * s - a * b;
  return { x, y, d, ans: k ? (s * s) / a : x + y };
}
const pair = (n: number, x: number, y: number) => `$${n}$, $(${x}, ${y})$`;
type Row = [a: number, b: number, s: number, k: number];
const rows: Row[] = [
  [3, 7, 19, 0],
  [3, 7, 39, 1],
  [8, 4, 17, 0],
  [5, 3, 35, 1],
];

export const groupPair = spec<Row>({
  key: "group-pair",
  title: "두 양수의 합이나 곱이 일정하도록 항 묶기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-15-c2"],
  plan: "더하거나 곱해서 한 수로 고정되는 두 양수를 고른다.",
  why: "등호가 원래 두 수가 같을 때가 아님을 식에 대입하여 밝힌다.",
  prompt: [
    "두 양수 $x$, $y$가 $xy+@x+@y=@$을 만족한다. $x+y$의 최솟값과 그때의 순서쌍 $(x,y)$를 구하시오.",
    "두 양수 $x$, $y$가 $x+@y=@$을 만족한다. $(x+@)y$의 최댓값과 그때의 순서쌍 $(x,y)$를 구하시오.",
  ],
  args: [],
  more: {
    domain: "양수 두 개와 양의 정수인 계수",
    when: "얻은 등호의 두 값이 양수이며 주어진 조건을 만족한다.",
    branch: "양변에 상수 더하기 / 가중한 합",
    load: "계산한 제곱수 네 자리 이하",
    count: 4,
    each: () => rows,
    test(a, b, s, k) {
      const { x, y, d, ans } = situation(a, b, s, k);
      const z = k ? d / (a + 1) : (Math.sqrt((a + b) ** 2 + 4 * d) - a - b) / 2;
      if (Math.abs(ans - (k ? (z + b) * z : 2 * z)) < 1e-8)
        return "처음 두 수를 같게 둠";
      if (x === y || x < 1 || y < 1 || !Number.isInteger(y)) return "등호";
      return differs(
        ans,
        [a, b, d],
        k
          ? [s * s, (d * d) / (4 * a), (s * s) / a + b, (d * d) / 4, 0]
          : [2 * s, s, 2 * Math.sqrt(d) - a - b, 2 * s - a, 2 * s - b, 0],
      );
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["group-pair:" + v.join(":")],
  },
  make(a, b, s, k) {
    const { x, y, d, ans } = situation(a, b, s, k);
    return {
      form: k,
      slots: k ? [a, d, b] : [a, b, d],
      answer: pair(ans, x, y),
      branch: k ? "가중한 합" : "양변에 상수 더하기",
      steps: k
        ? [
            `$x+${b}$와 $${a}y$는 모두 양수이고 합은 $${d}+${b}=${2 * s}$이다.`,
            `산술평균과 기하평균의 관계로 $\\sqrt{${a}(x+${b})y}\\le ${s}$이므로 $(x+${b})y\\le \\frac{${s * s}}{${a}}=${ans}$이다.`,
            `등호는 $x+${b}=${a}y=${s}$일 때, 즉 $x=${x}$, $y=${y}$일 때만 성립한다.`,
            `실제로 $${x}+${a * y}=${d}$이고 $${s}\\times ${y}=${ans}$이므로 최댓값은 $${ans}$이다.`,
          ]
        : [
            `양변에 $${a * b}$을 더하면 $(x+${b})(y+${a})=${d}+${a * b}=${s * s}$이다.`,
            `두 인수가 양수이므로 산술평균과 기하평균의 관계로 $(x+${b})+(y+${a})\\ge 2\\sqrt{${s * s}}=${2 * s}$이다. 따라서 $x+y\\ge ${2 * s}-${a + b}=${ans}$이다.`,
            `등호는 $x+${b}=y+${a}=${s}$일 때, 즉 $x=${x}$, $y=${y}$일 때만 성립한다.`,
            `이때 $xy+${a}x+${b}y=${x * y}+${a * x}+${b * y}=${d}$이므로 최솟값은 $${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int);
    if (form) {
      const x = (b - c) / 2,
        y = (b - x) / a;
      need(x > 0 && y > 0);
      return res(pair((x + c) * y, x, y));
    }
    // t=x+y로 놓으면 x에 관한 이차방정식의 판별식이 0인 경계가 된다.
    const values = range(1, c).filter(
      (t) => (t + a - b) ** 2 === 4 * (c - b * t),
    );
    need(values.length === 1);
    const z = values[0],
      x = (z + a - b) / 2;
    return res(pair(z, x, z - x));
  },
});
