import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { at, E, range, root } from "../../check";
import {
  signed,
  wrap,
  tex,
  term,
  expr,
  factor,
  ratio,
  grid,
  spread,
  nonzero,
  read,
  wrong,
} from "./kit";
type A = [
  i: number,
  a: number,
  b: number,
  c: number,
  u: number,
  v: number,
  w: number,
];
const branches = ["서로 다른 두 분모를 곱하기", "빼는 쪽의 분자를 구하기"];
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
  const answer = i ? A - B : B - A;
  return {
    m: i ? m : -m,
    l: i ? l : -l,
    answer,
    misses: [
      -answer,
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
      -l - m * a,
      0,
      (u * a + v) * (a - b) - (u * a + w) * (a - c),
      ...(!i ? [l - m * a] : [m * a + l + 2 * c * (u * a + v)]),
    ],
  };
}
const head =
  "다음 등식이 분모가 모두 $0$이 아닌 모든 실수 $x$에 대하여 성립한다.";
const prompts = ["+", "-"].map(
  (op) =>
    head +
    " 일차식 $P(x)$에 대하여 $P(@)$의 값을 구하시오.\n\n$\\dfrac{@}{(@)(@)}" +
    op +
    "\\dfrac{P(x)}{(@)(@)}=\\dfrac{@}{@}$",
);
export const absentLinear = spec<A>({
  key: "recover-value-at-cancelled-input",
  title: "약분으로 사라진 입력에서의 다항식 값",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "알려진 분수에서 공통인수를 약분한 다음 통분한다. 두 일차식의 차를 구하여 처음에 넣지 못한 수에서 다항식의 값을 계산한다.",
  why: "구하는 값을 얻기 위해 처음 식에 바로 대입할 수 없는 까닭을 알아야 한다.",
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
    each: () =>
      spread(
        grid(
          [0, 1],
          nonzero(5),
          nonzero(5),
          nonzero(5),
          [1, 2, -1, -2],
          nonzero(4),
          nonzero(4),
        ),
        "빈 자리",
      ).slice(0, 1300),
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
      return wrong(answer, misses);
    },
    same: (i, a, b, c, u, v, w) => [
      "빈자리:" + ratio(u * a, u * b, u * c, v, w),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).misses[0]!),
  },
  make(...g) {
    const [i, a, b, c, u, v, w] = g,
      { m, l, answer } = solve(...g);
    const F = expr(u, v - u * a, -a * v),
      G = expr(u, v),
      H = expr(u, w);
    const S = "(" + G + ")" + factor(c),
      T = "(" + H + ")" + factor(b);
    return {
      form: i,
      branch: branches[i]!,
      slots: [a, F, term(a), term(b), term(b), term(c), H, term(c)],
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
        "그러므로 $P(" +
          a +
          ")=" +
          m +
          "\\times " +
          wrap(a) +
          signed(l) +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([rs, L, A, B, D, C, M, H], i) {
    const f = E(L!),
      j = E(A!),
      k = E(B!),
      r = E(D!),
      s = E(C!),
      g = E(M!),
      h = E(H!);
    const t = read(rs!);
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
    const answer = y[0]! + ((t - xs[0]!) * p) / q;
    return res(n(answer), [eq("P(" + t + ")", answer)]);
  },
});
