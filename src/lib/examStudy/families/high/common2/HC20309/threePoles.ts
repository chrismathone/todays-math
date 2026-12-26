import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E, at, root } from "../../check";
import { term, factor, expr, tex, ratio, wrong, signed } from "./kit";
type A = [
  i: number,
  a: number,
  b: number,
  c: number,
  A: number,
  B: number,
  C: number,
];
const branches = ["분자가 모두 상수", "한 분자에 x가 있음"];
const forms = ["C", "x+C"].map(
  (t) =>
    "양변이 정의되는 모든 실수 $x$에 대하여 다음 등식이 성립한다. 세 상수 $A$, $B$, $C$에 대하여 $A+2B-3C$의 값을 구하시오.\n\n$\\dfrac{A}{@}+\\dfrac{B}{@}+\\dfrac{" +
    t +
    "}{@}=\\dfrac{@}{(@)(@)(@)}$",
);
function coeff(
  i: number,
  a: number,
  b: number,
  c: number,
  A: number,
  B: number,
  C: number,
) {
  const h = A + B + C - i * (a + b),
    m = -(b + c) * A - (a + c) * B - (a + b) * C + i * a * b,
    r = A * b * c + B * a * c + C * a * b;
  const answer = A + 2 * B - 3 * C;
  const vals = [(a - b) * (a - c), (b - a) * (b - c), (c - a) * (c - b)];
  const errors = [
    A + B + C,
    A + 2 * B + 3 * C,
    A + 2 * B - 3 * (C + c),
    A + 2 * B - 3 * (C - c),
    -A + 2 * B - 3 * C,
    A - 2 * B - 3 * C,
    A + 2 * B,
    A - 3 * C,
    2 * B - 3 * C,
    A * vals[0]! + 2 * B * vals[1]! - 3 * ((C + i * c) * vals[2]! - i * c),
    A + 2 * C - 3 * B,
    B + 2 * A - 3 * C,
    C + 2 * B - 3 * A,
    A + 2 * B - 3 * (C + i * c) * vals[2]!,
    A * (a - b) + 2 * B * (b - a) - 3 * ((C + i * c) * (c - a) - i * c),
  ];
  const spots = [a, b, c];
  const values = [A, B, C],
    weights = [1, 2, -3];
  for (const [j, x] of spots.entries()) {
    const z = values[j]!,
      shift = i && j === 2 ? c : 0;
    for (const y of spots.filter((y) => y !== x))
      errors.push(answer + weights[j]! * (x - y - 1) * (z + shift));
    errors.push(answer - weights[j]! * z, answer - 2 * weights[j]! * z);
  }
  return { h, m, r, answer, errors };
}
export const threePoles = spec<A>({
  key: "three-terms-of-an-identity",
  title: "세 분수에서 한 항씩 남기는 대입",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "분모를 지운 다항식 등식이 항등식임을 확인한 뒤 나머지 두 항이 사라지는 수를 넣는다.",
  why: "분모가 영이 되는 수를 원래 분수에 바로 넣지 않고 항등식에 대입한다. 분자가 일차식이면 상수항도 따로 구한다.",
  concepts: [2],
  pre: [],
  bundle: "분수의 재구성",
  prompt: forms,
  args: [],
  more: {
    domain: "서로 다른 세 일차식의 영점과 계수는 절댓값 5 이하의 정수이다.",
    when: "한 계수 누락, 한 부호, 마지막 분자의 항을 잘못 처리하면 답이 달라진다.",
    branch: branches.join(" / "),
    load: "대입 세 번과 가중합",
    each: (): A[] => [
      [0, -4, 1, 3, -3, 1, 3],
      [1, -4, -1, 3, 3, 4, -2],
      [0, 1, 3, -5, 3, -2, -4],
      [1, -1, -5, -3, -2, 2, -4],
    ],
    test: (...g) => {
      const [, a, b, c, A, B, C] = g,
        { answer, errors, h, m, r } = coeff(...g);
      if (
        new Set([Math.abs(a), Math.abs(b), Math.abs(c)]).size !== 3 ||
        new Set([A, B, C]).size !== 3 ||
        !h ||
        !m ||
        !r ||
        C === -c ||
        Math.abs(r) > 65 ||
        Math.abs(m) > 40 ||
        Math.abs(h) > 12 ||
        Math.abs(answer) < 6 ||
        [h, m, r].map(Math.abs).includes(Math.abs(answer))
      )
        return "영점과 계수";
      return wrong(answer, errors);
    },
    same: (i, a, b, c, A, B, C) => [
      "세자리:" + i + ":" + ratio(a, b, c) + ":" + ratio(A, B, C),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(coeff(...g).errors[0]!),
  },
  make(...g) {
    const [i, a, b, c, A, B, C] = g,
      { h, m, r, answer } = coeff(...g);
    const F = i ? expr(1, h, m, r) : expr(h, m, r);
    const one = (
      k: number,
      l: number,
      t: number,
      z: number,
      v: string,
      offset: number,
    ) => {
      const mul = (k - l) * (k - t),
        rhs = (offset + z) * mul;
      return (
        "$x=" +
        k +
        "$를 대입하면 $" +
        expr(mul, mul * offset).replace("x", v) +
        "=" +
        rhs +
        "$이므로 $" +
        v +
        "=" +
        z +
        "$이다."
      );
    };
    return {
      form: i,
      branch: branches[i]!,
      slots: [term(a), term(b), term(c), F, term(a), term(b), term(c)],
      answer: tex(answer),
      steps: [
        "양변에 $" +
          factor(a) +
          factor(b) +
          factor(c) +
          "$를 곱하면 다음 등식이 세 수 $" +
          a +
          "$, $" +
          b +
          "$, $" +
          c +
          "$를 제외한 모든 실수에서 성립하므로 다항식의 항등식이다.",
        "$A" +
          factor(b) +
          factor(c) +
          "+B" +
          factor(a) +
          factor(c) +
          "+" +
          (i ? "(x+C)" : "C") +
          factor(a) +
          factor(b) +
          "=" +
          F +
          "$",
        one(a, b, c, A, "A", 0),
        one(b, a, c, B, "B", 0),
        one(c, a, b, C, "C", i ? c : 0),
        "따라서 $A+2B-3C=" +
          A +
          signed(2 * B) +
          signed(-3 * C) +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, i) {
    const [a, b, c] = slots.slice(0, 3).map(root);
    const L = slots.slice(4).map(E),
      F = E(slots[3]!);
    need(
      new Set([a, b, c]).size === 3 &&
        L.every((p, k) => at(p, "x", [a, b, c][k]!) === 0),
      "세 근",
    );
    const [A, B, C] = [a, b, c].map(
      (x, k) =>
        at(F, "x", x!) /
          L.reduce((z, l, t) => (t === k ? z : z * at(l, "x", x!)), 1) -
        (k === 2 && i ? x! : 0),
    );
    need([A, B, C].every(Number.isInteger), "세 수");
    need(
      [-6, 6, 7, 8].every((v) => {
        const [u, t, r] = L.map((l) => at(l, "x", v));
        return (
          A! * t! * r! + B! * u! * r! + ((i ? v : 0) + C!) * u! * t! ===
          at(F, "x", v)
        );
      }),
      "계수 복원",
    );
    return res(
      n(A! + 2 * B! - 3 * C!),
      [eq("A", A!)],
      [eq("B", B!)],
      [eq("C", C!)],
    );
  },
});
