import { int, only, range, res } from "../../check";
import { spec } from "../../spec";

type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [7, 3, 3, 0],
  [14, 10, 2, 1],
  [12, 5, 5, 0],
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
    "정수 $x$에 대하여 두 조건 $p:x^2-@x-@=0$, $q:|x|\\le @$가 있다.\n가정 $p$가 참인 정수 $x$의 합을 $a$, 명제 $p\\to q$의 반례가 되는 정수 $x$를 $b$라 할 때, $a+b$의 값을 구하시오.",
    "정수 $x$에 대하여 두 조건 $p:|3x-@|=@$ 또는 $x=@$, $q:x<@$이 있다.\n가정 $p$가 참인 정수 $x$의 합을 $a$, 명제 $p\\to q$의 반례가 되는 정수 $x$를 $b$라 할 때, $a+b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "서로 다른 부호의 두 근 또는 절댓값 식의 두 후보와 별도 정수 조건",
    when: "등호에서 결론이 갈리고 남는 정수 반례는 하나이다.",
    branch: "두 정수 근 / 정수가 아닌 후보 제외",
    load: "두 자리 이하 곱셈과 부등식",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const y = k ? (a + b) / 3 : a;
      const z = k ? c : -b,
        ans = y + z + y;
      if (
        k
          ? c >= y || (a - b) % 3 === 0 || !Number.isInteger(y)
          : a <= c || b !== c
      )
        return "후보";
      const all = y + z,
        wrong = [
          2 * y,
          all,
          2 * z,
          2 * all,
          all + z,
          k ? all + (a - b) / 3 + y : all + y + z,
          k ? all : all + z + y,
          ...(k ? [all + (2 * (a - b)) / 3, all + y + (2 * (a - b)) / 3] : []),
        ];
      return [...wrong, ...(k ? [a, b, c, y, 3] : [a - b, a * b, c])].includes(
        ans,
      )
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
      slots: k ? [a, b, c, y] : [a - b, a * b, c],
      answer: `$${2 * y + (k ? c : -b)}$`,
      steps: [
        "반례가 되려면 가정 $p$가 참이고 결론 $q$가 거짓이어야 한다.",
        ...(k
          ? [
              `$3x-${a}=${b}$ 또는 $3x-${a}=-${b}$에서 $x=${y}$ 또는 $x=\\dfrac{${a - b}}{3}$이다. 뒤의 수는 정수가 아니다.`,
              `별도로 주어진 $x=${c}$도 가정을 만족시킨다. $${c}<${y}$이므로 이때 결론은 참이다.`,
              `$x=${y}$에서는 $x<${y}$가 성립하지 않으므로 결론이 거짓인 반례는 $x=${y}$뿐이다.`,
            ]
          : [
              `$x^2-${a - b}x-${a * b}=(x+${b})(x-${a})$이므로 $p$의 진리집합은 $\\{-${b}, ${a}\\}$이다.`,
              `$|-${b}|=${b}$이고 $${c}-${b}=0$이므로 음의 근에서 등호가 성립하여 결론은 참이다. 양의 근에서는 $${a}-${c}=${a - c}>0$이므로 결론이 거짓이다.`,
              `따라서 반례는 $x=${a}$이다.`,
            ]),
        k
          ? `$a=${c}+${y}=${c + y}$, $b=${y}$이므로 $a+b=${c + y}+${y}=${c + 2 * y}$이다.`
          : `$a=-${b}+${a}=${a - b}$, $b=${a}$이므로 $a+b=${a - b}+${a}=${2 * a - b}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, bound] = slots.map(int);
    const P = range(-100, 100).filter((x) =>
      form ? x === c || (3 * x - a) ** 2 === b * b : x * x === a * x + b,
    );
    const bad = only(P.filter((x) => (form ? x >= bound : x > c || x < -c)));
    return res(P.reduce((s, x) => s + x, 0) + bad, [form ? c : c + P[0]]);
  },
});
