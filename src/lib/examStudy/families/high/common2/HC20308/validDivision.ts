import { res, need } from "../../check";
import { spec } from "../../spec";
import { at, E as parse, range } from "../../check";
import { term, quad, sequence, factor } from "./kit";
type A = [i: number, a: number, b: number, c: number, d: number, e?: number];
const branches = [
  "인수를 공유하지 않는 세 식",
  "나누는 식의 분자와 첫 분모가 한 인수를 공유",
  "두 분모 모두 이차식",
  "첫 분모가 완전제곱식",
];
function solve(
  i: number,
  a: number,
  b: number,
  c: number,
  d: number,
  e?: number,
) {
  const top = term(i === 1 || i === 3 ? b : d),
    q = i === 3 ? factor(b) + "^2" : quad(a, b);
  const num = i === 1 || i === 3 ? quad(a, c) : term(c),
    den = i === 2 ? quad(a, e!) : term(i === 0 ? e! : d);
  const rows = [
    i === 3 ? [b] : [a, b],
    i === 2 ? [a, e!] : [i === 0 ? e! : d],
    i === 1 || i === 3 ? [a, c] : [c],
  ];
  const roots = [...new Set(rows.flat())];
  const list = sequence(roots);
  const errors = [
    ...roots.map((r) => sequence(roots.filter((x) => x !== r))),
    ...rows.map((_, i) =>
      sequence([...new Set(rows.filter((_, j) => i !== j).flat())]),
    ),
    ...(i === 0 || i === 2 ? [sequence([...roots, d])] : []),
    sequence(roots.map((x) => -x)),
    ...(rows.flat().length !== roots.length ? [sequence(rows.flat())] : []),
    sequence(roots.map((x) => (x === c ? -x : x))),
  ];
  return { roots, list, errors, slots: [top, q, num, den] };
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
    "다음 식이 정의되지 않는 실수 $x$의 값을 모두 쓰시오.\n\n$\\dfrac{@}{@}\\div\\dfrac{@}{@}$",
  args: [],
  more: {
    domain: "분모는 일차식 또는 실근 두 개를 갖는 이차식",
    when: "각 금지값을 하나라도 빼거나 분자의 영점을 더하면 답이 달라진다.",
    branch: branches.join(" / "),
    load: "인수분해 한두 번과 집합의 합",
    each: (): A[] => [
      [1, -3, -1, 5, -6],
      [0, 3, 5, 1, -6, 2],
      [2, -4, -3, -6, -1, -2],
      [3, -5, -1, 5, -6],
    ],
    test: (...g) => {
      const { list, errors } = solve(...g);
      return errors.includes(list) ? "분모나 0인 식을 빠뜨림" : "";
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
      { list, slots } = solve(...g);
    return {
      branch: branches[i]!,
      slots,
      answer: list,
      steps: [
        i === 3
          ? "첫 분모가 $0$이 되는 값은 $" + b + "$이다."
          : "$" +
            quad(a, b) +
            "=" +
            factor(a) +
            factor(b) +
            "$이므로 첫 분모가 $0$이 되는 값은 $" +
            a +
            "$, $" +
            b +
            "$이다.",
        i === 2
          ? "둘째 분모는 $" +
            factor(a) +
            factor(g[5]!) +
            "$이므로 $x=" +
            a +
            "$와 $x=" +
            g[5] +
            "$도 제외한다."
          : "나누는 식의 분모가 $0$이 되는 값은 $" +
            (i === 0 ? g[5] : d) +
            "$이다.",
        i === 1 || i === 3
          ? "나누는 식의 분자는 $" +
            factor(a) +
            factor(c) +
            "$이므로 $x=" +
            a +
            "$ 또는 $x=" +
            c +
            "$일 때 나누는 식의 값이 $0$이다."
          : "$x=" + c + "$에서 나누는 식의 값이 $0$이다.",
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
