import { res, n, eq, need } from "../../check";
import { spec } from "../../spec";
import {
  grid,
  spread,
  nonzero,
  span,
  bounded,
  read,
  signed,
  expr,
  tex,
  ratio,
} from "./kit";
type A = [a: number, d: number, c: number, t: number];
const branches = ["양의 기울기", "음의 기울기"];
const forms = ["양수", "음수"].map(
  (sign, i) =>
    "두 함수 $f(x)=ax+b$, $g(x)=\\dfrac{a@}{@}x@$에 대하여 $" +
    (i ? "g\\circ f" : "f\\circ g") +
    "$가 항등함수이다. $a$의 값이 " +
    sign +
    "일 때, $f(@)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
);
function solve(a: number, d: number, c: number, t: number) {
  const r = a * (a + d),
    other = -d - a,
    b = -a * c;
  return {
    b,
    r,
    answer: a * t + b,
    errors: [
      other * (t - c),
      a * t,
      a * t + c,
      a * t - c,
      a * t + a * c,
      t - c,
      a * t - r * c,
      a * t - c * (a + d),
      a * t + b * r,
      a * t + b / a,
    ],
  };
}
function slot(a: number, d: number, c: number, t: number) {
  return [signed(d), a * (a + d), signed(c), t];
}
export const identityPair = spec<A>({
  key: "identity-composition-constants",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  title: "합성함수가 항등함수일 때의 두 상수",
  plan: "기울기의 곱이 1이고 합성식의 상수항이 0임을 이용한다. 두 근 중 부호 조건에 맞는 값으로 식을 정한다.",
  why: "항등함수의 일차항과 상수항을 모두 비교하고 주어진 부호로 기울기를 결정해야 한다.",
  concepts: [2, 5],
  pre: ["h2-03-02-c3"],
  bundle: "계수 조건",
  prompt: forms,
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2부터 6까지이고 두 기울기의 곱을 정하는 분모는 24 이하이다.",
    when: "다른 근이나 상수항을 빠뜨린 값이 정답과 다르다.",
    branch: branches.join(" / "),
    load: "이차방정식 한 번과 일차방정식 한 번",
    each: () =>
      spread(grid(nonzero(6), span(2, 5), nonzero(5), nonzero(5)), "항등함수"),
    test: (...g) => {
      const [a, d] = g;
      const { r, answer, errors } = solve(...g);
      if (Math.abs(a) < 2 || r < 4 || r > 24 || Math.abs(a + d) < 2)
        return "기울기";
      return bounded(answer, errors);
    },
    same: (a, d, c, t) => [
      "항등:" + [Math.abs(a), Math.abs(a + d)].sort().join("/"),
      "항등입력:" + ratio(t, c),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[1]!),
  },
  make(...g) {
    const [a, d, c, t] = g;
    const { r, b, answer } = solve(...g);
    const side = Number(a < 0);
    const fac = (k: number) => "(a" + signed(k) + ")";
    const slope = "\\dfrac{a" + signed(d) + "}{" + r + "}";
    const m = "\\dfrac{a(a+" + d + ")}{" + r + "}";
    return {
      slots: slot(...g),
      form: side,
      branch: branches[side]!,
      answer: tex(answer),
      steps: [
        side
          ? "$(g\\circ f)(x)=" + slope + "(ax+b)" + signed(c) + "$이다."
          : "$(f\\circ g)(x)=a\\left(" +
            slope +
            "x" +
            signed(c) +
            "\\right)+b$이다.",
        "항등함수이므로 $x$의 계수가 $1$이고 상수항은 $0$이다. 따라서 $" +
          m +
          "=1$에서 $a^2+" +
          d +
          "a-" +
          r +
          "=0$이다.",
        "$" +
          fac(-a) +
          fac(a + d) +
          "=0$이므로 $a=" +
          a +
          "$ 또는 $a=" +
          (-a - d) +
          "$이다. 부호 조건에 맞는 값은 $a=" +
          a +
          "$이다.",
        (side
          ? "상수항에서 $\\dfrac{" +
            (a + d) +
            "b}{" +
            r +
            "}" +
            signed(c) +
            "=0$"
          : "상수항에서 $" + a * c + "+b=0$") +
          "이므로 $b=" +
          b +
          "$이다.",
        "따라서 $f(x)=" +
          expr(a, b) +
          "$이므로 $f(" +
          t +
          ")=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([ds, rs, cs, ts], form) {
    const [d, r, c, t] = [ds, rs, cs, ts].map((v) =>
      read(v!.replace(/^\+/, "")),
    ) as [number, number, number, number];
    need(d > 0 && r > 0, "양수 조건");
    const a = (-d + (form ? -1 : 1) * Math.sqrt(d * d + 4 * r)) / 2;
    need(Number.isInteger(a) && a !== 0 && a + d !== 0, "기울기");
    const b = form ? (-r * c) / (a + d) : -a * c;
    return res(n(a * t + b), [eq("a", a)], [eq("b", b)]);
  },
});
