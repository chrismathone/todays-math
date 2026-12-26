import { int, only, res, range } from "../../check";
import { guard, ratio } from "./cells";
import { spec } from "../../spec";

const U = range(1, 15);
const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
function holds(x: number, a: number, b: number, k: number, flip = false) {
  return [
    flip ? x < a + b : x <= a + b,
    flip ? x > a - b : x >= a - b,
    x > b && (flip ? x < a : x <= a),
    (flip ? a < x : a <= x) && x < b,
    flip ? Math.abs(x - a) < b : Math.abs(x - a) <= b,
    flip ? Math.abs(x - a) <= b : Math.abs(x - a) < b,
  ][k];
}
function sets(a: number, b: number, k: number) {
  return {
    P: U.filter((x) => holds(x, a, b, k)),
    N: U.filter((x) => !holds(x, a, b, k)),
  };
}
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [6, 4, 0],
  [9, 3, 1],
  [7, 4, 2],
  [5, 12, 3],
  [10, 3, 4],
  [9, 4, 5],
];

export const restoreCut = spec<Row>({
  key: "restore-cut",
  title: "부정의 진리집합에서 경계의 정수 복원",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "부정의 진리집합을 전체집합에서 빼고 남는 수의 양 끝을 식의 등호와 대조한다.",
  why: "신뢰할 수 있는 경계를 찾고 이웃한 정수를 대입해 상수가 하나로 정해짐을 보여야 한다.",
  prompt: [
    "x\\le a+@",
    "x\\ge a-@",
    "@<x\\le a",
    "a\\le x<@",
    "|x-a|\\le @",
    "|x-a|<@",
  ].map(
    (rel) =>
      "전체집합 $U=\\{1,2,3,\\ldots,15\\}$에서 $x$에 대한 조건 $p:" +
      rel +
      "$의 부정의 진리집합은 $@$이다. 정수 $a$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain: "전체집합은 1부터 15까지의 자연수, 정수 상수는 4부터 10까지",
    when: "원래 조건이 참인 값과 거짓인 값이 모두 있고 등호를 바꾸면 후보가 달라진다.",
    branch: "한 경계 / 한 끝을 고정 / 두 끝의 가운데",
    load: "연속한 자연수 열다섯 이하",
    count: 6,
    each: () => rows,
    test(a, b, k) {
      const { P, N } = sets(a, b, k);
      if (!P.length || !N.length) return "빈 칸";
      const solutions = (target: number[], flip: boolean) =>
        range(-30, 30).filter(
          (v) =>
            U.filter((x) => holds(x, v, b, k, flip)).join() === target.join(),
        );
      if (
        solutions(P, false).join() !== String(a) ||
        solutions(N, false).includes(a) ||
        solutions(P, true).includes(a)
      )
        return "경계 오류";
      return guard(
        a,
        [b, 15],
        [N.length, P.length, k < 4 ? 2 * b - a : P[0] + P.at(-1)!],
      );
    },
    twin: (a, b, k) => [a, b, k].join(":"),
    same: (a, b, k) => ["cut:" + sets(a, b, k).P.join(",")],
  },
  make(a, b, k) {
    const { P, N } = sets(a, b, k),
      lo = P[0],
      hi = P.at(-1)!;
    const reason = [
      `$${hi}$에서 참이고 $${hi + 1}$에서 거짓이므로 $${hi}\\le a+${b}<${hi + 1}$이다. 정수이므로 $a+${b}=${hi}$이다.`,
      `$${lo - 1}$에서 거짓이고 $${lo}$에서 참이므로 $${lo - 1}<a-${b}\\le ${lo}$이다. 정수이므로 $a-${b}=${lo}$이다.`,
      `$x>${b}$인 수 중 $${hi}$까지 참이고 $${hi + 1}$부터 거짓이므로 $${hi}\\le a<${hi + 1}$이다.`,
      `$x<${b}$인 수 중 $${lo - 1}$까지 거짓이고 $${lo}$부터 참이므로 $${lo - 1}<a\\le ${lo}$이다.`,
      `양 끝이 전체집합의 양 끝과 다르므로 $a-${b}=${lo}$, $a+${b}=${hi}$이다.`,
      `정수이므로 $|x-a|\\le ${b - 1}$이다. 양 끝이 전체집합의 양 끝과 다르므로 $a-${b - 1}=${lo}$, $a+${b - 1}=${hi}$이다.`,
    ];
    return {
      slots: [b, set(N)],
      form: k,
      branch:
        k < 2
          ? "한쪽 경계"
          : k < 4
            ? "한쪽을 고정한 두 경계"
            : "절댓값의 두 경계",
      answer: `$${a}$`,
      steps: [
        `$p$의 진리집합은 주어진 집합의 여집합이므로 $${set(P)}$이다.`,
        reason[k],
        k >= 4
          ? `두 식을 더하면 $2a=${lo}+${hi}=${lo + hi}$이므로 $a=${a}$이다.`
          : `따라서 정수 $a$의 값은 $${a}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const b = int(slots[0]);
    const neg = slots[1].match(/\d+/g)!.map(Number);
    const wanted = range(1, 15).filter((x) => !neg.includes(x));
    const candidates = range(-40, 40).filter((a) =>
      range(1, 15).every(
        (x) =>
          [
            x > a + b,
            x < a - b,
            x <= b || x > a,
            x < a || x >= b,
            x < a - b || x > a + b,
            x <= a - b || x >= a + b,
          ][form] === neg.includes(x),
      ),
    );
    return res(only(candidates), [
      form === 0 || form === 2 ? wanted.at(-1)! : wanted[0],
    ]);
  },
});
