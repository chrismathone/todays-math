import { int, range, res } from "../../check";
import { positive, screen, set, minus, sum } from "./witness";
import { spec } from "../../spec";

function truth(u: number, a: number, b: number, d: number, k: number) {
  const xs = positive(u),
    ends = xs.filter((x) => x <= a || x >= b),
    mult = xs.filter((x) => x % d === 0);
  return k
    ? { P: mult, Q: xs.filter((x) => x >= a && x <= b) }
    : { P: ends, Q: mult };
}
type Row = [u: number, a: number, b: number, d: number, k: number];
const rows: Row[] = [
  [13, 4, 10, 3, 0],
  [20, 12, 15, 3, 1],
  [17, 5, 11, 4, 0],
  [35, 24, 28, 4, 1],
];

export const brokenIntegers = spec<Row>({
  key: "broken-integers",
  title: "두 부분으로 갈라지는 반례의 합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-09-c3"],
  plan: "가정의 진리집합에서 결론의 진리집합을 뺀 뒤 양쪽에 남은 수를 모두 센다.",
  why: "두 부분을 따로 찾고 부등호의 양쪽 등호를 각각 확인한다.",
  prompt: [
    "자연수 $x$의 범위는 $1\\le x\\le @$이다. 두 조건은 다음과 같다.\n$p:x\\le @$ 또는 $x\\ge @$\n$q:$ $x$는 $@$의 배수이다.\n명제 $p\\to q$의 반례가 되는 수의 합을 구하시오.",
    "자연수 $x$의 범위는 $1\\le x\\le @$이다. 두 조건 $p$, $q$에 대하여 명제 $p\\to q$의 반례가 되는 수의 합을 구하시오.\n$p:$ $x$는 $@$의 배수이다.\n$q:x^2-@x+@\\le 0$",
  ],
  args: [],
  more: {
    domain: "전체 범위의 끝은 13부터 35까지이고 배수의 기준은 3 또는 4",
    when: "두 영역의 반례가 비지 않으며 어느 경계의 등호를 바꾸어도 답이 바뀐다.",
    branch: "바깥에서 배수 제외 / 배수에서 안쪽 구간 제외",
    load: "자연수 서른다섯 개 이하",
    count: 4,
    each: () => rows,
    test(u, a, b, d, k) {
      const { P, Q } = truth(u, a, b, d, k);
      const U = positive(u);
      const err = [a, b].map((end) => sum(minus(P, Q)) + (k ? end : -end));
      if (k ? a % d || b % d : !(a % d && b % d)) return "경계";
      return screen(
        P,
        Q,
        0,
        [u, ...(k ? [d, a + b, a * b] : [a, b, d])],
        [
          ...err,
          sum(minus(U, Q)),
          sum(minus(P, Q).filter((x) => x < a)),
          sum(minus(P, Q).filter((x) => x > b)),
        ],
      );
    },
    twin: (u, a, b, d) => [u, a, b, d].join(":"),
    same: (u, a, b, d, k) => ["gap:" + [u, a, b, d, k].join(":")],
  },
  make(u, a, b, d, k) {
    const { P, Q } = truth(u, a, b, d, k),
      bad = minus(P, Q),
      ans = sum(bad);
    return {
      form: k,
      slots: k ? [u, d, a + b, a * b] : [u, a, b, d],
      branch: k ? "결론 안쪽을 제외" : "가정 두 부분에서 제외",
      answer: `$${ans}$`,
      steps: [
        k
          ? `$${d}$의 배수 중 $${u}$ 이하인 자연수의 집합은 $${set(P)}$이다.`
          : `가정은 두 범위 중 한 곳에 속하면 참이므로 그 진리집합은 $${set(P)}$이다.`,
        k
          ? `$x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 $${a}\\le x\\le ${b}$에서 결론이 참이다. 두 끝도 포함한다.`
          : `$${u}$ 이하인 자연수에서 $${d}$의 배수의 집합은 $${set(Q)}$이다.`,
        `가정이 참인 수에서 결론도 참인 수를 빼면 반례의 집합은 $${set(bad)}$이다.`,
        `따라서 구하는 합은 $${bad.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, r, s, t] = slots.map(int);
    return res(
      range(1, u).reduce(
        (v, x) =>
          v +
          ((
            form
              ? Number.isInteger(x / r) && x * x - s * x + t > 0
              : !(x > r && x < s) && !Number.isInteger(x / t)
          )
            ? x
            : 0),
        0,
      ),
    );
  },
});
