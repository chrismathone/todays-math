import { E, coef, int, eq, n, res } from "../../check";
import { spec } from "../../spec";
import { expr, grid, nonzero, spread, bounded, ratio } from "./kit";
type Args = [
  side: number,
  a: number,
  b: number,
  d: number,
  e: number,
  c: number,
];
const branches = ["경계를 왼쪽에 포함", "경계를 오른쪽에 포함"];
function solve(
  side: number,
  a: number,
  b: number,
  d: number,
  e: number,
  c: number,
) {
  const [m, k] = side ? [d, e] : [a, b];
  const [u, v] = side ? [a, b] : [d, e];
  const p = 2 * m * k,
    q = k * k + c;
  return {
    m,
    k,
    p,
    q,
    answer: p + q + 2 * u * v,
    errors: [
      p + q,
      4 * u * v + v * v + c,
      4 * m * k + q,
      p + v * v + c + 2 * u * v,
      m * k + q + u * v,
      p + 2 * u * v,
      p + q + u * v,
      m * k + q + 2 * u * v,
      m + u + m * c + k,
    ],
  };
}
const forms = ["x\\le 0", "x\\ge 0"].map(
  (range, i) =>
    "두 함수 $f(x)=\\begin{cases} @ & (" +
    (i ? "x<0" : "x\\le 0") +
    ") \\\\ @ & (" +
    (i ? "x\\ge 0" : "x>0") +
    ") \\end{cases}$, $g(x)=@$에 대하여 $" +
    range +
    "$일 때 $(g\\circ f)(x)=ax^2+bx+c$이고 나머지 구간에서 $(g\\circ f)(x)=dx^2+ex+h$이다. 상수 $b$, $c$, $e$에 대하여 $b+c+e$의 값을 구하시오.",
);
export const pieceCoefficient = spec<Args>({
  key: "coefficient-on-half-line",
  format: "단답형",
  difficulty: "응용",
  title: "구간을 정해 읽는 합성함수의 계수",
  ability: "calculation",
  plan: "주어진 범위에서 쓰는 식을 정한 뒤 식 전체를 제곱하고 필요한 계수를 읽는다.",
  why: "입력의 범위를 보고 안쪽 식을 선택하고 제곱을 전개해 일차항과 상수항을 가려야 한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "순서와 대입",
  prompt: forms,
  args: [],
  more: {
    domain:
      "두 일차식의 기울기는 절댓값 2 또는 3, 상수항의 절댓값은 1부터 5까지이다.",
    when: "다른 식을 쓰거나 일차항의 두 배를 빠뜨리거나 바깥 식을 먼저 대입하면 답이 다르다.",
    branch: branches.join(" / "),
    load: "두 일차식을 각각 제곱하고 상수를 더한다.",
    each: () =>
      spread(
        grid(
          [0, 1],
          [-3, -2, 2, 3],
          nonzero(5),
          [-3, -2, 2, 3],
          nonzero(5),
          nonzero(5),
        ),
        "조각 계수",
      ),
    test: (...g) => {
      const [side, a, b, d, e, c] = g;
      const s = solve(...g);
      if (Math.abs(a) === Math.abs(d) || b === e || !s.q)
        return "경계 또는 계수";
      const wrong = [a * c + b, d * c + e];
      return bounded(s.answer, [
        ...s.errors,
        ...wrong,
        a + d + (side ? d : a) * c + (side ? e : b),
        side ? d * c + e : a * c + b,
      ]);
    },
    same: (...g) => {
      const { m, k } = solve(...g);
      return [
        "조각의 계수:" +
          Math.abs(m) +
          ":" +
          ratio(k * k, g[5], g[1] * g[2], g[3] * g[4]),
      ];
    },
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => solve(...g).errors[0]!,
  },
  make(...args) {
    const [side, a, b, d, e, c] = args;
    const { m, k, p, q, answer } = solve(...args);
    const [u, v] = side ? [a, b] : [d, e];
    const other = side ? "x<0" : "x>0";
    const range = side ? "x\\ge 0" : "x\\le 0";
    return {
      form: side,
      slots: [expr(a, b), expr(d, e), expr(1, 0, c)],
      branch: branches[side]!,
      answer: "$" + answer + "$",
      steps: [
        "$" +
          range +
          "$이면 $f(x)=" +
          expr(m, k) +
          "$이다. $x=0$일 때도 이 식을 쓴다.",
        "이 범위에서 $(g\\circ f)(x)=g(f(x))=(" +
          expr(m, k) +
          ")^2" +
          (c > 0 ? "+" : "") +
          c +
          "=" +
          expr(m * m, p, q) +
          "$이다.",
        "$" +
          other +
          "$이면 $f(x)=" +
          expr(u, v) +
          "$이므로 $(g\\circ f)(x)=(" +
          expr(u, v) +
          ")^2" +
          (c > 0 ? "+" : "") +
          c +
          "=" +
          expr(u * u, 2 * u * v, v * v + c) +
          "$이다.",
        "계수를 비교하면 $b=" +
          p +
          "$, $c=" +
          q +
          "$, $e=" +
          2 * u * v +
          "$이므로 $b+c+e=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    const h = E(slots[form]!),
      outer = E(slots[2]!);
    const j = E(slots[1 - form]!);
    const result = [0, 1, 2].map((t) => int(coef(outer, "x", t)));
    const m = int(coef(h, "x", 1)),
      k = int(coef(h, "x", 0));
    return res(
      n(
        result[2]! * 2 * m * k +
          result[1]! * m +
          result[2]! * k * k +
          result[1]! * k +
          result[0]! +
          2 * int(coef(j, "x", 1)) * int(coef(j, "x", 0)) * result[2]! +
          result[1]! * int(coef(j, "x", 1)),
      ),
      [eq("f(x)", h)],
      [eq("f(x)", j)],
    );
  },
});
