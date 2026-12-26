import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { at, E, range } from "../../check";
import {
  read,
  expr,
  signed,
  gcd,
  quad,
  tex,
  factor,
  ratio,
  wrong,
} from "./kit";
type A = [u: number, v: number, c: number];
const branches = [
  "두 후보가 모두 정수",
  "한 후보만 정수",
  "두 일차인수가 함께 사라지는 값 제외",
];
function solve(u: number, v: number, c: number) {
  const first = -u - c / u,
    second = -v - c / v;
  const both = Number.isInteger(second);
  const answer = both ? first + second : first;
  return {
    first,
    second,
    both,
    answer,
    errors: [
      second,
      ...(!both
        ? [first + Math.trunc(second), first + Math.round(second)]
        : []),
      u + v,
      -u - v,
      -answer,
      u - c / u,
      -u + c / u,
      -c / u,
      ...(both
        ? [first, u + v - c / u - c / v, -u - v + c / u + c / v]
        : [first + second]),
    ],
  };
}
function reduced(t: number, b: number) {
  const d = gcd(t, b);
  return (
    (t * b < 0 ? "-" : "") +
    "\\dfrac{" +
    Math.abs(t) / d +
    "}{" +
    Math.abs(b) / d +
    "}"
  );
}
const coeff = (x: number, c: number) => x * x + c;
export const cancelCoeff = spec<A>({
  key: "one-factor-left",
  title: "약분한 분모가 일차식일 조건",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "원래 분모의 두 근을 분자에 넣고 그중 계수가 정수인 경우를 모은다.",
  why: "사라지는 인수의 두 후보를 검사하고 약분된 분모가 상수가 되는 경우도 확인한다.",
  concepts: [2],
  pre: [],
  bundle: "인수와 통분",
  prompt: [
    "유리식 $\\dfrac{x^2+ax@}{@}$을 약분하여 분자와 분모에 공통인수가 없도록 하였을 때, 분모가 일차식이 되도록 하는 정수 $a$의 값을 모두 더하시오.",
    "유리식 $\\dfrac{x^2+ax-4a-16}{@}$을 약분하여 분자와 분모에 공통인수가 없도록 하였을 때, 분모가 일차식이 되도록 하는 $1\\le a\\le @$인 모든 정수 $a$의 값의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 근은 절댓값 2 이상 7 이하의 정수이고 상수항의 절댓값은 24 이하이다.",
    when: "정수 조건을 두지 않거나 서로 다른 두 경우를 혼동해도 같은 값이 되지 않는다.",
    branch: branches.join(" / "),
    load: "이차식의 인수분해와 일차식 두 개",
    each: (): A[] => [
      [-5, 4, 5],
      [-6, -4, 12],
      [4, 3, 8],
      [4, -5, -16],
    ],
    test: (...g) => {
      const [u, v, c] = g,
        { first, second, both, answer, errors } = solve(...g);
      if (c === -16) return u !== 4 || v !== -5 ? "약분 두 번" : "";
      if (
        Math.min(Math.abs(u), Math.abs(v)) < 2 ||
        Math.abs(u) === Math.abs(v) ||
        c === u * v ||
        !Number.isInteger(first) ||
        Math.abs(second) < 2 ||
        Math.abs(first) < 2 ||
        !Number.isInteger(answer) ||
        Math.abs(answer) > 28 ||
        (both && u > v) ||
        [c, u * v, u + v].map(Math.abs).includes(Math.abs(answer))
      )
        return "두 근";
      return wrong(answer, errors);
    },
    same: (u, v, c) => ["남는인수:" + ratio(u * u, u * v, v * v, c)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => (g[2] === -16 ? tex(15) : tex(solve(...g).errors[0]!)),
  },
  make(...g) {
    const [u, v, c] = g,
      { first, second, both, answer } = solve(...g);
    if (c === -16)
      return {
        form: 1,
        branch: branches[2]!,
        slots: [quad(u, v), 5],
        answer: tex(14),
        steps: [
          "$x^2+x-20=(x-4)(x+5)$이고 $x^2+ax-4a-16=(x-4)(x+a+4)$이다.",
          "$x-4$를 약분하면 분모는 $x+5$이다. 남은 분자 $x+a+4$가 $x+5$와 같을 때에만 분모가 상수가 된다.",
          "$a+4=5$에서 $a=1$이므로 이 경우는 제외한다. $a=2$, $3$, $4$, $5$일 때에는 분모가 일차식이다.",
          "따라서 구하는 합은 $2+3+4+5=14$이다.",
        ],
      };
    const root = (x: number) =>
      "$x=" +
      x +
      "$일 때 분자가 $0$이 되려면 $" +
      expr(x, coeff(x, c)).replace("x", "a") +
      "=0$이므로 ";
    return {
      branch: branches[Number(!both)]!,
      slots: [signed(c), quad(u, v)],
      answer: tex(answer),
      steps: [
        "분모는 $" +
          factor(u) +
          factor(v) +
          "$이다. 한 인수만 약분되어야 하므로 분자는 $x=" +
          u +
          "$, $x=" +
          v +
          "$ 중 하나에서만 $0$이어야 한다.",
        root(u) + "$a=" + first + "$이다.",
        root(v) +
          (both
            ? "$a=" + second + "$이다."
            : "$a=" +
              reduced(-coeff(v, c), v) +
              "$이다. 이 값은 정수가 아니다."),
        "두 후보가 다르므로 두 인수가 함께 약분될 수 없다. " +
          (both
            ? "따라서 구하는 합은 $" +
              first +
              signed(second) +
              "=" +
              answer +
              "$이다."
            : "따라서 가능한 정수는 $" +
              answer +
              "$ 하나이고 그 합은 $" +
              answer +
              "$이다."),
      ],
    };
  },
  check([cs, ds], i) {
    if (i) {
      const den = E(cs!),
        upper = read(ds!);
      const roots = range(-12, 12).filter((x) => at(den, "x", x) === 0);
      const good = range(1, upper).filter(
        (t) =>
          roots.filter((x) => x * x + t * x - 4 * t - 16 === 0).length === 1,
      );
      need(roots.length === 2 && good.length > 0, "약분하는 근");
      return res(n(good.reduce((s, t) => s + t, 0)), [eq("a", 1)]);
    }
    const c = read(cs!),
      den = E(ds!);
    const roots = range(-12, 12).filter((x) => at(den, "x", x) === 0);
    need(roots.length === 2, "분모의 두 근");
    const good = range(-48, 48).filter(
      (a) => roots.filter((t) => t * t + a * t + c === 0).length === 1,
    );
    need(good.length > 0, "계수");
    return res(n(good.reduce((s, z) => s + z, 0)), [
      ...roots,
      ...good.map((a) => eq("a", a)),
      ...roots.filter((x) => c % x !== 0).map((x) => eq("a", n(-x * x - c, x))),
    ]);
  },
});
