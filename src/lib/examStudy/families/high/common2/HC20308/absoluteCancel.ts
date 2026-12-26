import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E, at, root, range } from "../../check";
import { conclusionRule } from "../HC20304/conclusionRule";
import {
  wrong,
  expr,
  signed,
  tex,
  ratio,
  quad,
  factor,
  term,
  read,
} from "./kit";
type A = [i: number, a: number, b: number, m: number, c: number];
const lanes = [
  "두 근 사이",
  "두 근보다 왼쪽, 절댓값이 근 한 쪽을 공유",
  "두 근보다 오른쪽",
];
const prompts = ["@<x<@", "x<@", "x>@"].map(
  (cond) =>
    "$" +
    cond +
    "$인 모든 실수 $x$에 대하여 다음 등식이 성립한다. 두 상수 $p$, $q$에 대하여 $p+q$의 값을 구하는 과정을 서술하시오.\n\n$\\dfrac{|@|}{@}+\\dfrac{@}{|@|}=px+q$",
);
function calc(i: number, a: number, b: number, m: number, c: number) {
  if (i === 2) return calc(1, a, b, -m, -c);
  const sign = i ? 1 : -1,
    p = sign - m,
    q = -sign * b - c,
    answer = p + q;
  const A = sign * (1 - b),
    B = -m - c;
  return {
    sign,
    p,
    q,
    answer,
    bad: [
      -answer,
      A - B,
      -A + B,
      A,
      B,
      p,
      q,
      p - q,
      -p + q,
      sign * (1 - a) + B,
      A + m - c,
      A - m + c,
      A - c,
      sign * b - c,
      -sign * b + c,
      sign * (1 - b) - 1 - c,
    ],
  };
}
export const absoluteCancel = spec<A>({
  key: "signs-before-cancelling",
  title: "두 절댓값을 풀어 남기는 일차식",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "주어진 구간에서 두 인수의 부호를 정한 후 절댓값을 풀고 각각 약분하여 일차식의 계수를 정한다.",
  why: "분자와 분모에서 어느 인수에 절댓값이 씌워졌는지에 따라 남는 항의 부호가 바뀐다.",
  concepts: [2],
  pre: [],
  bundle: "인수와 통분",
  prompt: prompts,
  args: [],
  more: {
    domain: "경계와 일차식의 계수는 절댓값 7 이하의 0이 아닌 정수",
    when: "한쪽 또는 양쪽의 부호를 거꾸로 고르거나 남길 인수를 바꾸어도 답이 다르다.",
    branch: lanes.join(" / "),
    load: "이차식 둘의 인수분해와 일차식의 계산",
    each: (): A[] => [
      [0, 3, 4, 2, -7],
      [1, -1, 5, -2, 7],
      [0, 4, 5, -3, -3],
      [2, 2, 7, -3, -4],
    ],
    test: (...g) => {
      const [, a, b, m, c] = g,
        { p, q, answer, bad } = calc(...g);
      const slots = [a, b, a + b, a * b, m, c - m * b, c * b];
      if (
        a >= b ||
        a * b > 28 ||
        Math.abs(c * b) > 35 ||
        !p ||
        !q ||
        !answer ||
        m * b + c === 0 ||
        c === m * b ||
        m * a + c === 0 ||
        Math.abs(answer) < 5 ||
        slots.map(Math.abs).includes(Math.abs(answer))
      )
        return "남는 항";
      return wrong(answer, bad);
    },
    same: (i, a, b, m, c) => ["절댓값:" + i + ":" + m + ":" + ratio(a, b, c)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(calc(...g).bad[1]!),
    audit: (...g) => {
      const [i, a, b, m, c] = g,
        { sign, answer, bad } = calc(...g);
      return sign !==
        Math.sign((i === 2 ? 1 : a - 1 - b) * (i === 1 ? -1 : 1)) ||
        answer !== (1 - b) * sign + (i === 2 ? 1 : -1) * (m + c) ||
        wrong(answer, bad)
        ? "약분의 부호"
        : "";
    },
  },
  make(...g) {
    const [i, a, b, m, c] = g,
      { p, q, answer } = calc(...g);
    const inner = i === 1 ? a : b;
    const A = quad(a, b),
      B = expr(m, c - m * inner, -c * inner),
      C = expr(m, c);
    return {
      form: i,
      branch: lanes[i]!,
      slots: [
        ...(i ? [i === 2 ? b : a] : [a, b]),
        A,
        term(a),
        B,
        i === 2 ? expr(-1, b) : term(inner),
      ],
      answer: tex(answer),
      answerError: "결론에 다른 값을 썼다. " + conclusionRule,
      steps: [
        "$" +
          A +
          "=" +
          factor(a) +
          factor(b) +
          "$, $" +
          B +
          "=" +
          factor(inner) +
          "(" +
          C +
          ")$이다.",
        [
          "$" +
            term(a) +
            (i === 1 ? "<" : ">") +
            "0$, $" +
            (i === 2 ? expr(-1, b) : term(b)) +
            "<0$이므로 $|" +
            A +
            "|=" +
            (i ? "" : "-") +
            factor(a) +
            factor(b) +
            "$, $|" +
            (i === 2 ? expr(-1, b) : term(inner)) +
            (i === 2 ? "|=" : "|=-") +
            factor(inner) +
            "$이다.",
          "한쪽 절댓값만 맞게 풀었거나 서로 다른 두 입력 중 하나에서만 절댓값을 바르게 계산했다.",
          "구간 안의 서로 다른 두 값에서 두 절댓값을 계산하면 한 값에 $1$점씩 준다.",
          "두 절댓값을 모두 그대로 풀었다.",
          undefined,
          { evidence: "구간과 부호" },
        ],
        [
          "$x=" +
            a +
            "$, $x=" +
            b +
            "$는 구간 밖이다. 약분하면 첫 분수는 $" +
            expr(i ? 1 : -1, i ? -b : b) +
            "$이고 둘째 분수는 $" +
            (i === 2 ? C : expr(-m, -c)) +
            "$이다.",
          "두 인수분해는 맞지만 약분을 끝내지 못했다.",
          "통분 후 약분도 인정한다. 서로 다른 두 입력에서 좌변을 구하면 한 입력에 $1$점씩 준다.",
          "분자의 한 항만 약분했다.",
          undefined,
          { evidence: "인수분해와 약분" },
        ],
        [
          "따라서 $px+q=" +
            expr(p, q) +
            "$이다. 이 등식이 구간의 모든 수에서 성립하므로 $p=" +
            p +
            "$, $q=" +
            q +
            "$이다.",
          "일차항이나 상수항 하나만 맞게 구했다.",
          "두 대입식으로 합을 구한 근거도 만점이다. 대입식이 바르면 계산 실수와 따로 본다.",
          "상수항의 부호를 반대로 썼다.",
          undefined,
          { evidence: "두 계수" },
        ],
        "따라서 $p+q=" + p + signed(q) + "=" + answer + "$이다.",
      ],
    };
  },
  check(slots, i) {
    const [A, U, B, V] = slots.slice(i ? 1 : 2);
    const a = root(U!),
      inner = root(V!),
      b =
        i === 1
          ? range(-9, 9).find((v) => v > a && at(E(A!), "x", v) === 0)!
          : inner;
    need(
      read(slots[0]!) === (i === 2 ? b : a) &&
        (i !== 0 || read(slots[1]!) === b) &&
        (i !== 1 || inner === a) &&
        a < b,
      "경계",
    );
    const F = E(A!),
      G = E(B!),
      j = E(U!),
      r = E(V!);
    const domain = i === 2 ? b + 1 : i ? a - 1 : (a + b) / 2;
    const orientation = (domain - a) * (domain - b) < 0 ? -1 : 1;
    need(
      at(F, "x", a) === 0 && at(F, "x", b) === 0 && at(G, "x", inner) === 0,
      "인수",
    );
    const vals = [-3, -2, 0].map((x) => {
      const first = (orientation * at(F, "x", x)) / at(j, "x", x);
      const next =
        (Math.sign(at(r, "x", i === 2 ? b + 1 : inner - 1)) * at(G, "x", x)) /
        at(r, "x", x);
      return first + next;
    });
    const q = vals[2]!,
      p = vals[1]! - vals[0]!;
    need(vals[1] === -2 * p + q, "두 일차식");
    return res(
      n(p + q),
      [E(U!), E(V!)],
      [eq("x", a), eq("x", b)],
      [eq("p", p), eq("q", q)],
    );
  },
});
