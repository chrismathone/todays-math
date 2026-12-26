import { res, need } from "../../check";
import { spec } from "../../spec";
import { at, E as parse, range } from "../../check";
import { nonzero, grid, spread, term, quad, sequence, factor } from "./kit";
type A = [i: number, a: number, b: number, c: number, d: number];
const branches = [
  "분모끼리 한 인수를 공유",
  "나누는 식의 분자와 첫 분모가 한 인수를 공유",
];
function solve(i: number, a: number, b: number, c: number, d: number) {
  const roots = i ? [a, b, c, d] : [a, b, c];
  const list = sequence(roots);
  const skip = roots.map((r) => sequence(roots.filter((x) => x !== r)));
  const errors = [
    ...skip,
    sequence([a, b, d]),
    sequence(i ? [a, b, a, c, d] : [a, b, a, c]),
    sequence([b, c]),
    sequence(roots.map((x) => -x)),
    sequence([...roots, 0]),
  ];
  return { roots, list, errors };
}
export const validDivision = spec<A>({
  key: "excluded-inputs-before-division",
  title: "유리식의 나눗셈이 정의되지 않는 값",
  format: "단답형",
  difficulty: "기본",
  ability: "understanding",
  plan: "두 분모가 영이 되지 않고 나누는 식의 값도 영이 되지 않을 조건을 겹치지 않게 모은다.",
  why: "두 분모의 조건과 나누는 식 자체에 걸리는 조건을 구별한다.",
  concepts: [1],
  pre: [],
  bundle: "원래 식의 제한",
  idle: {
    slots: [0],
    why: "나누어지는 식의 분자는 나눗셈이 가능한지에 영향을 주지 않는다.",
  },
  prompt:
    "다음 식이 정의되지 않는 실수 $x$의 값을 모두 쓰시오.\\n\\n$\\dfrac{@}{@}\\div\\dfrac{@}{@}$",
  args: [],
  more: {
    domain: "분모는 일차식 또는 실근 두 개를 갖는 이차식",
    when: "각 금지값을 하나라도 빼거나 분자의 영점을 더하면 답이 달라진다.",
    branch: branches.join(" / "),
    load: "인수분해 한두 번과 집합의 합",
    each: () =>
      spread(
        grid([0, 1], nonzero(6), nonzero(6), nonzero(6), nonzero(6)),
        "나누기",
      ).slice(0, 400),
    test: (...g) => {
      const [i, a, b, c, d] = g;
      if (
        new Set([a, b, c, d].map(Math.abs)).size < 4 ||
        a > b ||
        Math.abs(a + b) > 9 ||
        Math.abs(a * b) > 24 ||
        (i && (Math.abs(a * c) > 26 || c === d))
      )
        return "영점";
      const { list, errors } = solve(...g);
      return errors.includes(list) ? "제외 조건" : "";
    },
    same: (i, a, b, c, d) => [
      "금지:" + i + ":" + [a, b, c, d].map((x) => Math.abs(x - a)).join(":"),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => solve(...g).errors[0]!,
  },
  make(...g) {
    const [i, a, b, c, d] = g,
      { list } = solve(...g);
    return {
      branch: branches[i]!,
      slots: [
        term(i ? b : d),
        quad(a, b),
        i ? quad(a, c) : term(c),
        term(i ? d : a),
      ],
      answer: list,
      steps: [
        "$" +
          quad(a, b) +
          "=" +
          factor(a) +
          factor(b) +
          "$이므로 첫 분모가 $0$이 되는 값은 $" +
          a +
          "$, $" +
          b +
          "$이다.",
        "나누는 식의 분모가 $0$이 되는 값은 $" +
          (i ? d : a) +
          "$이다. " +
          (i
            ? "분자가 $" +
              factor(a) +
              factor(c) +
              "$이므로 $x=" +
              a +
              "$ 또는 $x=" +
              c +
              "$일 때 나누는 식의 값이 $0$이다."
            : "또 $x=" + c + "$일 때 나누는 식의 값이 $0$이다."),
        "따라서 구하는 값은 중복을 빼고 " + list + "이다.",
      ],
    };
  },
  check(slots) {
    const [p, q, r, s] = slots.map(parse);
    const roots = (f: ReturnType<typeof parse>) =>
      range(-20, 20).filter((v) => at(f, "x", v) === 0);
    const hits = range(-20, 20).filter(
      (x) => !at(q!, "x", x) || !at(s!, "x", x) || !at(r!, "x", x),
    );
    need(p && hits.length >= 3, "나눗셈");
    return res("$" + hits.join(", ") + "$", [
      ...roots(q!),
      ...roots(r!),
      ...roots(s!),
    ]);
  },
});
