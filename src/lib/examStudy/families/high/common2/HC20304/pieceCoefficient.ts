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
    answer: p + q,
    errors: [
      2 * u * v + v * v + c,
      m * k + q,
      q,
      p,
      p + k + c,
      m + c,
      m * m + p + q,
      p + k * k,
      m + k + c,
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
    "$일 때 $(g\\circ f)(x)=ax^2+bx+c$이다. 상수 $a$, $b$, $c$에 대하여 $b+c$의 값을 구하시오.",
);
export const pieceCoefficient = spec<Args>({
  key: "coefficient-on-half-line",
  format: "단답형",
  difficulty: "응용",
  title: "구간을 정해 읽는 합성함수의 계수",
  idle: {
    slots: [0, 1],
    why: "두 구간 가운데 지정하지 않은 쪽 식은 범위를 가려 쓰는 판단을 위한 조건이다. 선택한 쪽은 다시 읽어 해설과 대조한다.",
  },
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
    load: "일차식 하나를 제곱하고 상수를 더한다.",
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
        side ? d * c + e : a * c + b,
      ]);
    },
    same: (...g) => {
      const { m, k } = solve(...g);
      return ["조각의 계수:" + Math.abs(m) + ":" + ratio(k * k, g[5])];
    },
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => solve(...g).errors[0]!,
  },
  make(...args) {
    const [side, a, b, d, e, c] = args;
    const { m, k, p, q, answer } = solve(...args);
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
        "계수를 비교하면 $b=" +
          p +
          "$, $c=" +
          q +
          "$이므로 $b+c=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    const h = E(slots[form]!),
      outer = E(slots[2]!);
    const result = [0, 1, 2].map((t) => int(coef(outer, "x", t)));
    const m = int(coef(h, "x", 1)),
      k = int(coef(h, "x", 0));
    return res(
      n(
        result[2]! * 2 * m * k +
          result[1]! * m +
          result[2]! * k * k +
          result[1]! * k +
          result[0]!,
      ),
      [eq("f(x)", h)],
    );
  },
});
