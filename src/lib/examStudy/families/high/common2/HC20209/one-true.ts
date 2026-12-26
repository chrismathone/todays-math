import { range, int, res } from "../../check";
import { guard, ratio } from "./cells";
import { spec } from "../../spec";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
function collect(u: number, a: number, b: number, k: number) {
  const U = range(1, u),
    P = U.filter((x) => (k ? x >= a : x % a === 0)),
    Q = U.filter((x) => (k ? Math.abs(x - b) <= 3 : x <= b));
  const xs = U.filter((x) => P.includes(x) !== Q.includes(x));
  return { P, Q, xs, answer: sum(xs), U };
}
type Row = [u: number, a: number, b: number, k: number];
const rows: Row[] = [
  [11, 2, 4, 0],
  [10, 6, 5, 1],
  [14, 3, 7, 0],
  [13, 7, 9, 1],
  [15, 4, 7, 0],
  [16, 10, 12, 1],
];

export const oneTrue = spec<Row>({
  key: "one-true",
  title: "두 조건의 참과 거짓이 다른 원소의 합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "각 조건의 진리집합을 구하고 한쪽에서만 참인 두 부분을 더한다.",
  why: "겹치는 수를 두 번 센 부분과 두 조건이 모두 거짓인 부분을 따로 가려야 한다.",
  prompt: [
    "$p:$ $x$는 $@$의 배수이다.\n$q: x\\le @$",
    "$p: x^2\\ge @x$\n$q: |x-@|\\le 3$",
  ].map(
    (pair) =>
      "전체집합은 자연수의 집합 $U=\\{1,2,3,\\ldots,@\\}$이다. $x$에 대한 두 조건 $p$, $q$가 다음과 같다.\n" +
      pair +
      "\n두 조건 중 하나만 참이 되는 $x$의 값을 모두 더한 수을 구하시오.",
  ),
  args: [],
  more: {
    domain: "전체집합은 1부터 10 이상 16 이하의 수까지",
    when: "네 가지 참거짓 조합을 모두 갖고 경계를 잘못 넣으면 합이 달라진다.",
    branch: "배수와 부등식 / 이차부등식과 절댓값",
    load: "원소 열여섯 개 이하",
    count: 6,
    each: () => rows,
    test(u, a, b, k) {
      const { P, Q, xs, answer, U } = collect(u, a, b, k);
      if (
        new Set(U.map((x) => 2 * Number(P.includes(x)) + Number(Q.includes(x))))
          .size < 4
      )
        return "네 칸";
      return guard(
        answer,
        [a, b, u, 3],
        [
          P,
          Q,
          U.filter((x) => !xs.includes(x)),
          U.filter((x) => P.includes(x) || Q.includes(x)),
          U.filter((x) => P.includes(x) && Q.includes(x)),
          U.filter((x) => P.includes(x) !== (k ? Math.abs(x - b) < 3 : x < b)),
          U.filter((x) => (k ? x > a : a % x === 0) !== Q.includes(x)),
        ].map(sum),
      );
    },
    twin: (...values) => ratio(...values.slice(0, -1)),
    same: (...values) => ["one-true:" + ratio(...values.slice(0, -1))],
  },
  make(u, a, b, k) {
    const { P, Q, xs, answer } = collect(u, a, b, k);
    return {
      form: k,
      slots: [u, a, b],
      branch: k ? "두 부등식" : "배수와 부등식",
      answer: `$${answer}$`,
      steps: [
        k
          ? `$x^2\\ge ${a}x$에서 $x>0$이므로 $x\\ge ${a}$이다. 따라서 $p$의 진리집합은 $${set(P)}$이다.`
          : `$${u}$ 이하의 자연수 중 $${a}$의 배수를 모으면 $p$의 진리집합은 $${set(P)}$이다.`,
        k
          ? `$|x-${b}|\\le 3$에서 $${b - 3}\\le x\\le ${b + 3}$이므로 $U$에서 $q$의 진리집합은 $${set(Q)}$이다.`
          : `$x\\le ${b}$인 원소를 모으면 $q$의 진리집합은 $${set(Q)}$이다.`,
        `두 집합 중 한쪽에만 들어 있는 원소를 모으면 $${set(xs)}$이다.`,
        `따라서 구하는 합은 $${xs.join("+")}=${answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, a, b] = slots.map(int);
    const P = range(1, u).filter((x) =>
      form ? x * x >= a * x : Number.isInteger(x / a),
    );
    const Q = range(1, u).filter((x) =>
      form ? x >= b - 3 && x <= b + 3 : x <= b,
    );
    return res(sum(P) + sum(Q) - 2 * sum(P.filter((x) => Q.includes(x))));
  },
});
