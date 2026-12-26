import { E, at, n, res, eq, need } from "../../check";
import { spec } from "../../spec";
import { grid, spread, nonzero, expr, signed, bounded, tex, wrap } from "./kit";
type A = [a: number, k: number];
const branches = ["기울기가 음수", "기울기가 양수"];
const prompts = ["$p+q$"].map(
  (ask) =>
    "함수 $f(x)=@$에 대하여 $f\\circ g=g\\circ f$를 만족시키는 모든 일차함수 $g$의 그래프가 공통으로 지나는 점을 $(p, q)$라 하자. " +
    ask +
    "의 값을 구하시오.",
);
function solve(a: number, k: number) {
  const b = k * (1 - a),
    ask = Number(a > 1);
  const val = (x: number) => 2 * x;
  const answer = val(k);
  return {
    b,
    ask,
    answer,
    errors: [
      val(b),
      val(b / (1 + a)),
      val(b / a),
      val(-k),
      val(0),
      val(a * k),
      k,
      a + b,
      k + b,
      2 * b,
    ],
  };
}
export const commonPoint = spec<A>({
  key: "common-point-for-commuting-lines",
  title: "합성의 차례를 바꿀 수 있는 일차함수들의 공통점",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "미지의 일차함수의 기울기를 문자로 두고 상수항을 그 문자로 나타낸 뒤 기울기에 관계없는 점을 찾는다.",
  why: "항등식에서 얻은 계수 조건을 기울기가 달라져도 변하지 않는 그래프 위의 점으로 해석하고 그 점이 하나임을 확인해야 한다.",
  concepts: [5],
  pre: [],
  bundle: "계수 조건",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2부터 8까지이고 공통점의 두 좌표는 같은 정수이다.",
    when: "상수항을 좌표로 보거나 기울기의 부호를 바꾸어도 같은 값이 나오지 않는다.",
    branch: branches.join(" / "),
    load: "상수항 비교와 식의 정리",
    each: () => spread(grid(nonzero(8), nonzero(8)), "공통점"),
    test: (a, k) => {
      const { b, answer, errors, ask } = solve(a, k);
      if (Math.abs(a) <= 1 || Math.abs(b) > 36 || (ask && Math.abs(k) === 1))
        return "계수";
      return bounded(answer, errors);
    },
    same: (a) => ["교환점:" + Math.abs(a)],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(a, k) {
    const { b, answer, ask } = solve(a, k);
    const letter = (c: number, v: string) => expr(c, 0).replace("x", v);
    return {
      branch: branches[ask]!,
      form: 0,
      slots: [expr(a, b)],
      answer: tex(answer),
      steps: [
        "$g(x)=mx+n$이라 놓는다. $m\\ne 0$이고 $(f\\circ g)(x)=" +
          a +
          "(mx+n)" +
          signed(b) +
          "$, $(g\\circ f)(x)=m(" +
          expr(a, b) +
          ")+n$이다.",
        "일차항의 계수는 둘 다 $" +
          a +
          "m$이다. 상수항을 비교하면 $" +
          letter(a, "n") +
          signed(b) +
          "=" +
          letter(b, "m") +
          "+n$이므로 $" +
          letter(a - 1, "n") +
          "=" +
          expr(b, -b).replace("x", "m") +
          "$이다.",
        a === 2
          ? "따라서 $g(x)=m(x-2)+2$이다."
          : "따라서 $n=" +
            expr(-k, k).replace("x", "m") +
            "$이고 $g(x)=m(" +
            expr(1, -k) +
            ")" +
            signed(k) +
            "$이다.",
        "모든 $m\\ne 0$에 대하여 $g(" +
          k +
          ")=" +
          k +
          "$이다. $x\\ne " +
          k +
          "$이면 기울기에 따라 함숫값이 달라지므로 공통점은 $(" +
          k +
          ", " +
          k +
          ")$뿐이다.",
        "따라서 $p+q=" + k + "+" + wrap(k) + "=" + answer + "$" + "이다.",
      ],
    };
  },
  check([slot]) {
    const F = E(slot!),
      roots = Array.from({ length: 81 }, (_, i) => i - 40).filter(
        (x) => at(F, "x", x) === x,
      );
    need(roots.length === 1, "고정되는 값");
    const p = roots[0]!;
    return res(n(p + p), [eq("g(" + p + ")", p)]);
  },
});
