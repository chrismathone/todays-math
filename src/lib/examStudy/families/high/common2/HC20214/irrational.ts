import { int, range, res } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function data(a: number, b: number, c: number, k: number) {
  const m = k ? b / a : (a * b) / c,
    h = m / 2;
  return { m, h, trial: c - h * h };
}
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [8, 6, 3, 0],
  [3, 18, 2, 1],
  [10, 9, 5, 0],
  [4, 32, 3, 1],
];

export const irrational = spec<Row>({
  key: "irrational",
  title: "무리수가 유리수가 되는 모순으로 계수 구하기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-11-c2"],
  plan: "유리수인 두 값을 견주고 무리수의 계수가 $0$이 아니면 모순임을 보인다.",
  why: "필요한 계수를 구한 다음 실제로 되는 무리수가 있는지 확인한다.",
  prompt: [
    "유리수 $m$에 대하여 다음 식의 값이 유리수가 되도록 하는 무리수 $x$가 존재한다. $m$의 값을 구하시오.\n$\\frac{mx+@}{@x+@}$",
    "두 식 $x^2+mx$, $@x^2+@x$의 값이 모두 유리수가 되도록 하는 무리수 $x$가 존재한다. 유리수 $m$의 값을 구하시오. 단, $\\sqrt{@}$는 무리수이다.",
  ],
  args: [],
  more: {
    domain: "유리수 계수와 임의의 무리수",
    when: "계수가 $0$인 경우를 따로 확인하고 실제 성립하는 예가 있다.",
    branch: "분모의 계수 / 두 식의 차",
    load: "두 식의 소거",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { m, h } = data(a, b, c, k);
      if (k && (!Number.isInteger(h) || Number.isInteger(Math.sqrt(c))))
        return "무리수의 예";
      return differs(
        m,
        [a, b, c],
        k
          ? [a / b, -b / a, h, a * b, b - a, 0]
          : [a / c, b / c, a / b, (a * c) / b, (-a * b) / c, (b * c) / a, 0],
      );
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["irrational:" + v.join(":")],
  },
  make(a, b, c, k) {
    const { m, h, trial } = data(a, b, c, k);
    return {
      form: k,
      slots: [a, b, c],
      branch: k ? "두 식의 차" : "분모의 계수",
      answer: `$${m}$`,
      steps: k
        ? [
            `두 번째 식에서 첫 번째 식의 $${a}$배를 빼면 $(${b}-${a}m)x$가 된다. 유리수끼리 계산한 값이므로 이 차도 유리수이다.`,
            `$${b}-${a}m\\ne 0$이라 가정하면 이 차를 $0$이 아닌 유리수 $${b}-${a}m$으로 나누어 $x$가 유리수가 된다. 이는 모순이다.`,
            `따라서 $${b}-${a}m=0$에서 $m=${m}$이다.`,
            `실제로 $x=\\sqrt{${c}}-${h}$는 무리수이고 $x^2+${m}x=(x+${h})^2-${h * h}=${c}-${h * h}=${trial}$이다. 둘째 값은 이 값의 $${a}$배이므로 둘 다 유리수이다.`,
          ]
        : [
            `$${b}x+${c}=0$이면 $x$가 유리수이므로 분모는 $0$이 아니다. 주어진 식의 값을 유리수 $r$이라 하면 $mx+${a}=${b}rx+${c}r$이다.`,
            `$(m-${b}r)x=${c}r-${a}$이다. $m-${b}r\\ne 0$이라고 가정하면 양변을 이 수로 나누어 $x$가 유리수가 되므로 모순이다.`,
            `따라서 $m=${b}r$이고 $${c}r=${a}$이므로 $m=\\frac{${b}\\times ${a}}{${c}}=${m}$이다.`,
            `이때 분자는 분모의 $${a % c === 0 ? a / c : "\\frac{" + a + "}{" + c + "}"}$배이다. 따라서 어느 무리수를 넣어도 식의 값은 유리수이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int);
    if (form) {
      const m = b / a;
      return res(m, [c - (m * m) / 4]);
    }
    const m = range(-120, 120).filter(
      (u) => (u + a) * (2 * b + c) === (2 * u + a) * (b + c),
    );
    if (m.length !== 1) throw Error("두 일차식의 비");
    return res(m[0]);
  },
});
