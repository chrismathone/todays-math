import { int, only, range, res } from "../../check";
import { spec } from "../../spec";

type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [7, 3, 5, 0],
  [14, 10, 2, 1],
  [12, 5, 7, 0],
  [17, 10, 5, 1],
];

export const rootException = spec<Row>({
  key: "root-exception",
  title: "식의 해와 정수 범위에서 반례 찾기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-09-c3"],
  plan: "방정식의 해를 모두 구하고 정수에 속하는지 점검한 뒤 결론도 참인 수를 지운다.",
  why: "가정의 두 근을 가리거나 별도 후보를 합친 뒤 정수 조건과 결론을 적용한다.",
  prompt: [
    "정수 $x$에 대하여 두 조건 $p:x^2-@x-@=0$, $q:|x|\\le @$가 있다.\n명제 $p\\to q$의 반례가 되는 정수 $x$의 값을 구하시오.",
    "정수 $x$에 대하여 두 조건 $p:|3x-@|=@$ 또는 $x=@$, $q:x<6$이 있다.\n명제 $p\\to q$의 반례가 되는 정수 $x$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "서로 다른 부호의 두 근 또는 절댓값 식의 두 후보와 별도 정수 조건",
    when: "결론도 참인 해가 있고 남는 정수 반례는 하나이다.",
    branch: "두 정수 근 / 정수가 아닌 후보 제외",
    load: "두 자리 이하 곱셈과 부등식",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const y = k ? (a + b) / 3 : a;
      if (
        k
          ? c >= 6 || (a - b) % 3 === 0 || !Number.isInteger(y) || y <= 6
          : a <= c || b >= c
      )
        return "후보";
      return [
        k ? a : a - b,
        k ? b : a * b,
        c,
        6,
        3,
        k ? c : -b,
        k ? (a - b) / 3 : b,
        k ? c + y : a - b,
        k ? y + (a - b) / 3 : a + b,
      ].includes(y)
        ? "오독"
        : false;
    },
    twin: (a, b, c) => [a, b, c].join(":"),
    same: (a, b, c, k) => ["exception:" + k + ":" + [a, b, c].join(":")],
  },
  make(a, b, c, k) {
    const y = k ? (a + b) / 3 : a;
    return {
      branch: k ? "정수 범위" : "부호가 다른 두 근",
      form: k,
      slots: k ? [a, b, c] : [a - b, a * b, c],
      answer: `$${y}$`,
      steps: [
        "반례가 되려면 가정 $p$가 참이고 결론 $q$가 거짓이어야 한다.",
        ...(k
          ? [
              `$3x-${a}=${b}$ 또는 $3x-${a}=-${b}$에서 $x=${y}$ 또는 $x=\\dfrac{${a - b}}{3}$이다. 뒤의 수는 정수가 아니다.`,
              `별도로 주어진 $x=${c}$도 가정을 만족시킨다. $${c}<6$이므로 이때 결론은 참이다.`,
              `$${y}>6$이므로 결론이 거짓인 반례는 $x=${y}$뿐이다.`,
            ]
          : [
              `$x^2-${a - b}x-${a * b}=(x+${b})(x-${a})$이므로 $p$의 진리집합은 $\\{-${b}, ${a}\\}$이다.`,
              `$|-${b}|=${b}\\le ${c}$이므로 음의 근에서 결론은 참이다. 양의 근에서는 $${a}-${c}=${a - c}>0$이므로 결론이 거짓이다.`,
              `따라서 반례는 $x=${a}$이다.`,
            ]),
      ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int);
    const answer = only(
      range(-100, 100).filter((x) =>
        form
          ? (x === c || (3 * x - a) ** 2 === b * b) && x >= 6
          : x * x === a * x + b && (x > c || x < -c),
      ),
    );
    return res(answer, [form ? c : answer - c]);
  },
});
