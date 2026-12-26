import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { at, E, range, root } from "../../check";
import { tex, term, expr, factor, ratio } from "./kit";
type A = [
  i: number,
  a: number,
  b: number,
  c: number,
  u: number,
  v: number,
  w: number,
];
const branches = [
  "통분할 때 더하는 항",
  "첫 곱을 전개하면 일차항이 사라짐",
  "첫 곱에서 일차항이 남음",
];
function solve(
  i: number,
  a: number,
  b: number,
  c: number,
  u: number,
  v: number,
  w: number,
) {
  const m = u * (b - c) + v - w,
    l = b * w - c * v;
  const A = (u * a + v) * (a - c),
    B = (u * a + w) * (a - b);
  const value = (x: number) =>
    (i ? 1 : -1) * ((u * x + v) * (x - c) - (u * x + w) * (x - b));
  const values = [a, b, c].map(value),
    answer = values.reduce((s, t) => s + t, 0);
  return {
    m: i ? m : -m,
    l: i ? l : -l,
    answer,
    values,
    misses: [
      -answer,
      ...values,
      ...values.map((x) => answer - x),
      [a, b, c].reduce(
        (s, x) => s + (u * x + v) * (x - c) + (u * x + w) * (x - b),
        0,
      ),
      [a, b, c].reduce(
        (s, x) => s + (u * x + v) * (x - b) - (u * x + w) * (x - c),
        0,
      ),
      m * (a + b + c) + l,
      3 * l,
      m * (a + b + c),
      m * (a + b + c) - 3 * l,
      ...[a, b, c].map((x) => answer - 2 * m * x),
      A + B,
      A,
      -B,
      B,
      -A,
      u * a + w - (u * a + v),
      m,
      l,
      -l,
      -m,
      m * a,
      l - m * a,
      ...(i ? [-l - m * a] : [l + m * a]),
      0,
      (u * a + v) * (a - b) - (u * a + w) * (a - c),
      (i ? 1 : -1) * (m * a + l + 2 * c * (u * a + v)),
    ],
  };
}
const head =
  "다음 등식이 분모가 모두 $0$이 아닌 모든 실수 $x$에 대하여 성립한다.";
const prompts = ["+", "-"].map(
  (op) =>
    head +
    " 원래 등식의 분모 중 하나 이상이 $0$이 되는 서로 다른 모든 실수 $t$에 대하여 $P(t)$의 합을 구하시오. (단, $P(x)$는 일차식이다.)\n\n$\\dfrac{@}{(@)(@)}" +
    op +
    "\\dfrac{P(x)}{(@)(@)}=\\dfrac{@}{@}$",
);
export const absentLinear = spec<A>({
  key: "recover-value-at-cancelled-input",
  title: "원래 분모가 영인 세 입력에서 다항식 값의 합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "알려진 분수에서 공통인수를 약분하고 통분한다. 두 이차식의 차를 일차식으로 나타내고 처음 분모가 0이 되는 세 수에서 다항식의 값을 더한다.",
  why: "항등식에 넣을 수를 정할 때 약분으로 없어진 금지값까지 찾아야 한다.",
  concepts: [1, 2, 3],
  pre: [],
  bundle: "인수와 통분",
  prompt: prompts,
  args: [],
  more: {
    domain: "서로 다른 영점 세 개와 상수항의 절댓값 6 이하",
    when: "뺄셈 순서, 통분 인수 선택, 약분된 항 누락으로 답이 같아지지 않는다.",
    branch: branches.join(" / "),
    load: "이차식의 인수분해와 두 항의 통분",
    each: (): A[] => [
      [1, -4, 2, -1, 1, 2, -2],
      [1, -5, -4, -2, 1, -2, 3],
    ],
    test: (...g) => {
      const [, a, b, c, u, v, w] = g,
        { m, l, answer, misses } = solve(...g);
      if (
        new Set([a, b, c].map(Math.abs)).size !== 3 ||
        w === v ||
        !m ||
        !l ||
        Math.abs(m) > 10 ||
        Math.abs(l) > 18 ||
        [a, b].some((z) => u * z + v === 0) ||
        [a, c].some((z) => u * z + w === 0) ||
        Math.abs(answer) > 40 ||
        Math.abs(answer) < 5 ||
        [u * a, v * a, v, w, u, a, b, c, v - u * a]
          .map(Math.abs)
          .includes(Math.abs(answer))
      )
        return "약분 조건";
      return misses.includes(answer) ? "일부만 계산" : "";
    },
    same: (i, a, b, c, u, v, w) => [
      "빈자리:" + ratio(u * a, u * b, u * c, v, w),
    ],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).misses[0]!),
  },
  make(...g) {
    const [i, a, b, c, u, v, w] = g,
      { m, l, answer, values } = solve(...g);
    const F = expr(u, v - u * a, -a * v),
      G = expr(u, v),
      H = expr(u, w);
    const S = "(" + G + ")" + factor(c),
      T = "(" + H + ")" + factor(b);
    return {
      form: i,
      branch: branches[i ? 1 + Number(u * c !== v) : 0]!,
      slots: [F, term(a), term(b), term(b), term(c), H, term(c)],
      answer: tex(answer),
      steps: [
        "$" +
          F +
          "=" +
          factor(a) +
          "(" +
          G +
          ")$이다. $x=" +
          a +
          "$에서는 원래 식이 정의되지 않는다.",
        "첫 분수를 약분하고 양변에 $" +
          factor(b) +
          factor(c) +
          "$를 곱하면 $" +
          S +
          (i ? "-" : "+") +
          "P(x)=" +
          T +
          "$이다.",
        "이 등식은 세 수 $" +
          a +
          "$, $" +
          b +
          "$, $" +
          c +
          "$를 제외한 모든 실수에서 성립하므로 다항식의 항등식이다. 따라서 $P(x)=" +
          (i ? S + "-" + T : T + "-" + S) +
          "=" +
          expr(m, l) +
          "$이다.",
        "처음 분모들에서 $0$을 만드는 수는 $" +
          a +
          "$, $" +
          b +
          "$, $" +
          c +
          "$이다. " +
          [a, b, c]
            .map((x, j) => "$P(" + x + ")=" + values[j] + "$")
            .join(", ") +
          "이므로 구하는 합은 $" +
          values[0] +
          (values[1]! > 0 ? "+" : "") +
          values[1] +
          (values[2]! > 0 ? "+" : "") +
          values[2] +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([L, A, B, D, C, M, H], i) {
    const f = E(L!),
      j = E(A!),
      k = E(B!),
      r = E(D!),
      s = E(C!),
      g = E(M!),
      h = E(H!);
    const t = root(A!);
    need(
      root(A!) === t &&
        root(B!) === root(D!) &&
        root(C!) === root(H!) &&
        at(f, "x", t) === 0,
      "약분과 분모",
    );
    const xs = range(-8, 8).filter((x) =>
      [j, k, r, s, h].every((p) => at(p, "x", x) !== 0),
    );
    const y = xs.map((x) => {
      const den = at(h, "x", x) * at(j, "x", x) * at(k, "x", x);
      const num =
        (i ? -1 : 1) *
        at(r, "x", x) *
        at(s, "x", x) *
        (at(g, "x", x) * at(j, "x", x) * at(k, "x", x) -
          at(f, "x", x) * at(h, "x", x));
      need(num % den === 0, "함숫값");
      return num / den;
    });
    const p = y[1]! - y[0]!,
      q = xs[1]! - xs[0]!;
    need(
      p !== 0 && xs.every((x, i) => (y[i]! - y[0]!) * q === (x - xs[0]!) * p),
      "일차성",
    );
    const inputs = range(-10, 10).filter((x) =>
      [j, k, r, s, h].some((z) => at(z, "x", x) === 0),
    );
    need(inputs.length === 3, "세 입력");
    const values = inputs.map((x) => y[0]! + ((x - xs[0]!) * p) / q);
    return res(
      n(values.reduce((s, v) => s + v, 0)),
      inputs.map((x, j) => eq("P(" + x + ")", values[j]!)),
    );
  },
});
