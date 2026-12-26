import { n, res, need } from "../../check";
import { spec } from "../../spec";
import { read, tex, fraction, rational, frac, clash } from "./kit";
type A = [i: number, t: number];
const lanes = ["세제곱의 합부터 약분", "역수를 취하여 양의 차를 결정"];
const prompts = [
  "실수 $x$가 $\\dfrac{x^3+1}{x^2+x}=@$을 만족시킬 때, $\\dfrac{x^4+1}{x^3+x}$의 값을 구하시오.",
  "$1$보다 큰 실수 $x$가 $\\dfrac{x^2}{x^4+1}=\\dfrac{1}{@}$을 만족시킬 때, $\\dfrac{x^4+1}{x^3-x}$의 값을 구하시오.",
];
function calc(i: number, t: number) {
  const a = t * t + (i ? 2 : -2),
    v = i ? a : t - 1;
  const bad: [number, number][] = [
    [t, 1],
    [a, 1],
    [t, a],
    [-a, t],
    [t * t, t],
    [i ? a + 2 : a - 2, t],
    [a, t + 1],
    [a, t - 1],
    [t * t + (i ? -2 : 2), t],
    [v, t],
    [(t - 1) * (t - 1) - 2, t - 1],
    [t * t - 2, t + 1],
    [t * t, t + 2],
  ];
  return { a, v, bad };
}
export const inversePower = spec<A>({
  key: "rational-pair-before-powers",
  title: "역수의 합이나 차가 남도록 분자와 분모 나누기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "조건의 유리식을 먼저 약분하거나 뒤집어 역수와의 합 또는 차를 찾은 다음 물음의 분자와 분모를 같은 거듭제곱으로 나눈다.",
  why: "세제곱의 합을 인수분해하여 역수와의 합을 구하고 제곱의 합으로 바꾸거나, 역수와의 차의 부호를 주어진 범위로 결정한다.",
  concepts: [3],
  pre: [],
  bundle: "관계식",
  prompt: prompts,
  args: [],
  more: {
    domain: "역수와의 합 또는 차는 3 이상 8 이하의 정수",
    when: "구한 값을 제곱할 때 가운데 항이나 마지막 분모를 생략한 답과 비교한다.",
    branch: lanes.join(" / "),
    load: "유리식 정리 두 번과 곱셈 공식",
    each: (): A[] => [
      [0, 5],
      [1, 3],
      [0, 7],
      [1, 6],
    ],
    test: (...g) => {
      const [i, t] = g,
        { a, bad } = calc(...g);
      return clash(
        a,
        t,
        bad.filter((_, k) => !i || k !== 9),
      );
    },
    same: (i, t) => ["역수몫:" + i + ":" + t],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (_, t) => tex(t),
  },
  make(i, t) {
    const { a, v } = calc(i, t);
    const base = "x" + (i ? "-" : "+") + frac(1, "x"),
      square = "x^2+" + frac(1, "x^2");
    return {
      form: i,
      branch: lanes[i]!,
      slots: [v],
      answer: rational(a, t),
      steps: i
        ? [
            "$x>1$이므로 $x$와 $x^3-x$는 양수이다. 주어진 등식의 양변의 역수를 취하면 $" +
              frac("x^4+1", "x^2") +
              "=" +
              v +
              "$이므로 $" +
              square +
              "=" +
              a +
              "$이다.",
            "$(" +
              base +
              ")^2=" +
              square +
              "-2=" +
              (a - 2) +
              "$이다. $x>1$이면 $x>1>" +
              frac(1, "x") +
              "$이므로 $" +
              base +
              "=" +
              t +
              "$이다.",
            "구하는 분수의 분자와 분모를 $x^2$으로 나누면 $" +
              frac(square, base) +
              "=" +
              fraction(a, t) +
              "$이다.",
          ]
        : [
            "분모 $x(x+1)$이 $0$이 아니므로 공통인수 $x+1$을 약분한다. $" +
              frac("(x+1)(x^2-x+1)", "x(x+1)") +
              "=" +
              base +
              "-1=" +
              v +
              "$이므로 $" +
              base +
              "=" +
              t +
              "$이다.",
            "$" + square + "=(" + base + ")^2-2=" + a + "$이다.",
            "구하는 분수의 분자와 분모를 $x^2$으로 나누면 $" +
              frac(square, base) +
              "=" +
              fraction(a, t) +
              "$이다.",
          ],
    };
  },
  check([v], i) {
    const t = read(v!);
    const xs = i
      ? [Math.sqrt((t + Math.sqrt(t * t - 4)) / 2)]
      : [1, -1].map((s) => (1 + t + s * Math.sqrt((1 + t) ** 2 - 4)) / 2);
    const vals = xs.map((x) => {
      need(x > i, "범위");
      return (x ** 4 + 1) / (x ** 3 + (i ? -x : x));
    });
    const pairs = Array.from({ length: 15 }, (_, k) => k + 1)
      .map((k) => [Math.round(vals[0]! * k), k])
      .filter(([u, d]) => vals.every((v) => Math.abs(v * d! - u!) < 1e-7));
    need(pairs.length > 0, "모든 근에서 동일한 값");
    return res(n(pairs[0]![0]!, pairs[0]![1]!), [i ? t : t + 1]);
  },
});
