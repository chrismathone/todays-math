import { E, at, coef, int, eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, signed, ratio, bounded, tex } from "./kit";
type A = [a: number, b: number, c: number, d: number, e: number];
const lanes = ["일차항이 양수", "일차항이 음수"];
function solve(a: number, b: number, c: number, d: number, e: number) {
  const m = (a * a) / (d * d),
    p = (2 * a * b - 2 * m * d * e) / d,
    q = b * b + c - m * e * e - p * e;
  const value = (v: number) => 4 * m - 2 * v + b * b + c - m * e * e - v * e;
  return {
    m,
    p,
    q,
    answer: 4 * m - 2 * p + q,
    errors: [
      p,
      q,
      p + q,
      4 * m + 2 * p + q,
      -2 * p + q,
      4 * m - 2 * p,
      4 * m + q,
      4 * m - p + q,
      4 * m - 2 * p + b * b + c,
      ((a * (-2 - e)) / d + b) ** 2,
      value((2 * a * b) / d),
      value(p / 2),
      value(2 * a * b - 2 * m * d * e),
      p + b * b + c,
      p + b * b + c - m * e * e,
      p + b * b + c - p * e,
      value((2 * a * b) / d + 2 * m * e),
    ],
  };
}
export const equalComposites = spec<A>({
  key: "compare-two-compositions",
  format: "단답형",
  difficulty: "응용",
  title: "두 합성함수가 같을 때 이차함수의 계수",
  ability: "calculation",
  plan: "안쪽의 두 일차식을 각각 대입하여 차수가 높은 항부터 계수를 비교한다.",
  why: "이차항의 계수로 정한 값이 일차항과 상수항에 모두 들어간다.",
  concepts: [2, 5],
  pre: [],
  bundle: "계수 조건",
  prompt:
    "네 함수 $f(x)=@$, $g(x)=@$, $h(x)=@$, $k(x)=mx^2+px+q$에 대하여 모든 실수 $x$에서 $(g\\circ f)(x)=(k\\circ h)(x)$이다. 상수 $m$, $p$, $q$에 대하여 $k(-2)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "일차식의 기울기의 절댓값은 2부터 6까지, 상수항의 절댓값은 1부터 5까지이다.",
    when: "같은 문자끼리만 견주거나 제곱의 전개에서 두 배를 빠뜨린 값이 정답과 다르다.",
    branch: lanes.join(" / "),
    load: "이차식 두 개를 전개하고 세 계수를 차례로 구한다.",
    each: (): A[] => [
      [6, 5, -2, -3, -4],
      [-4, -3, 4, 2, 2],
    ],
    test: (...g) => {
      const [a, b, c, d, e] = g;
      const s = solve(...g);
      if (
        a % d ||
        Math.abs(a / d) === 1 ||
        e === 1 ||
        !s.p ||
        !s.q ||
        !(b * b + c) ||
        !(s.m * e * e + s.p * e) ||
        Math.abs(s.p) > 40 ||
        Math.abs(s.q) > 45 ||
        (Math.abs(a) === Math.abs(d) && a === d && b === e)
      )
        return "계수 범위";
      return bounded(s.answer, s.errors);
    },
    same: (a, b, c, d, e) => [
      "합성계수:" + Math.abs(a / d) + ":" + ratio(b * d - a * e, d, c * d),
    ],
    twin: (...g) => g.join("|"),
    drop: (...g) => tex(solve(...g).errors[2]!),
    count: 2,
  },
  make(...g) {
    const [a, b, c, d, e] = g;
    const { m, p, q, answer } = solve(...g);
    const L = expr(a * a, 2 * a * b, b * b + c);
    return {
      branch: lanes[Number(p < 0)]!,
      slots: [expr(a, b), expr(1, 0, c), expr(d, e)],
      answer: tex(answer),
      steps: [
        "$(g\\circ f)(x)=(" +
          expr(a, b) +
          ")^2" +
          signed(c) +
          "=" +
          L +
          "$이다.",
        "$(k\\circ h)(x)=m(" + expr(d, e) + ")^2+p(" + expr(d, e) + ")+q$이다.",
        "두 식이 모든 실수 $x$에서 같으므로 이차항의 계수를 비교하면 $" +
          d * d +
          "m=" +
          a * a +
          "$에서 $m=" +
          m +
          "$이다.",
        "일차항의 계수를 비교하면 $" +
          expr(d, 2 * m * d * e).replace("x", "p") +
          "=" +
          2 * a * b +
          "$에서 $p=" +
          p +
          "$이다.",
        "상수항을 비교하면 $" +
          expr(1, m * e * e + p * e).replace("x", "q") +
          "=" +
          (b * b + c) +
          "$에서 $q=" +
          q +
          "$이다.",
        "따라서 $k(-2)=4m-2p+q=" + answer + "$이다.",
      ],
    };
  },
  check([f, g, h]) {
    const F = E(f!),
      G = E(g!),
      H = E(h!);
    const t = (x: number) => at(G, "x", at(F, "x", x));
    const v = at(H, "x", 0),
      u = int(coef(H, "x", 1));
    need(u !== 0, "일차함수");
    const m = (t(1) + t(-1) - 2 * t(0)) / (2 * u * u);
    const p = (t(1) - t(-1)) / (2 * u) - 2 * m * v;
    const q = t(0) - m * v * v - p * v;
    const x = (-2 - v) / u;
    const directly =
      ((at(F, "x", 1) - at(F, "x", 0)) * x + at(F, "x", 0)) ** 2 +
      at(G, "x", 0);
    need(Math.abs(directly - (4 * m - 2 * p + q)) < 1e-8, "직접 대입");
    return res(n(4 * m - 2 * p + q), [eq("m", m), eq("p", p), eq("q", q)]);
  },
});
