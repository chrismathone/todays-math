import { int, res } from "../../check";
import { spec } from "../../spec";

const items = [
  ["$x^2=@$", "$@$은 소수이다.", "$\\sqrt{49}=7$", "$4^3=10$"],
  [
    "$\\sqrt{16}=-4$",
    "$6$은 $@$의 양의 약수이다.",
    "$x+2<@$",
    "$0$은 정수이다.",
  ],
  [
    "$3$은 $14$의 양의 약수이다.",
    "$x$는 유리수이다.",
    "$|-@|=-7$",
    "$@$은 홀수이다.",
  ],
  [
    "$0$은 양수이다.",
    "$x^2=@x$",
    "$\\sqrt{@}$은 무리수이다.",
    "$5$와 $15$는 서로소이다.",
  ],
];
const rows: [number, number][] = [
  [0, 13],
  [1, 24],
  [2, 18],
  [3, 36],
];

export const closedStatement = spec<[number, number]>({
  key: "closed-statement",
  title: "명제와 조건을 구별하여 참과 거짓 판정하기",
  format: "단답형",
  difficulty: "기본",
  ability: "understanding",
  concepts: [1, 2],
  pre: [],
  plan: "변수의 값에 따라 참과 거짓이 달라지는 문장을 가리고 남은 명제의 참과 거짓을 판정한다.",
  why: "아직 값이 정해지지 않은 변수에 따라 참과 거짓이 갈리는 문장은 거짓인 명제와 구별해야 한다.",
  prompt: items.map(
    (list, i) =>
      "다음 네 문장에서 $x$는 값이 정해지지 않은 실수이다. " +
      (i === 0 || i === 3
        ? "참인 명제의 번호와 거짓인 명제의 번호를 차례로 구하시오. 해당하는 번호가 여럿이면 작은 것부터 모두 쓰고 없으면 ‘없음’으로 쓰시오.\n"
        : "참인 명제의 개수와 거짓인 명제의 개수를 차례로 구하시오.\n") +
      list
        .map((v, j) =>
          i === 0 || i === 3
            ? `($${j + 1}$) ` + v
            : ["(가) ", "(나) ", "(다) ", "(라) "][j] + v,
        )
        .join("\n"),
  ),
  args: [],
  more: {
    domain: "소수, 약수, 홀수, 제곱근에 관한 수의 판단과 실수 조건",
    when: "변수에 따라 참과 거짓이 실제로 달라지고 수의 성질을 반대로 판정하면 답이 바뀐다.",
    branch: "문장의 번호 / 두 개수",
    load: "두 자리 수까지의 판정",
    count: 4,
    each: () => rows,
    test(k, v) {
      const truth = [
        v > 1 &&
          Array.from({ length: v - 2 }, (_, i) => i + 2).every(
            (d) => v % d !== 0,
          ),
        v % 6 === 0,
        v % 2 === 1,
        !Number.isInteger(Math.sqrt(v)),
      ][k];
      return truth !== [true, true, false, false][k]
        ? "수의 성질을 반대로 판단"
        : false;
    },
    twin: (k, v) => k + "-" + v,
    same: (k) => ["statement:" + k],
  },
  make(k, v) {
    const explain = [
      [
        `($1$)은 $x=3$이면 참이고 $x=4$이면 거짓이므로 명제가 아니다.`,
        `($2$)는 $${v}$의 양의 약수가 $1$과 $${v}$뿐이므로 참이다. ($3$)은 $\\sqrt{49}=7$이므로 참이고 ($4$)는 $4^3=64$이므로 거짓이다.`,
      ],
      [
        `(다)는 $x=3$이면 참이고 $x=5$이면 거짓이므로 명제가 아니다.`,
        `(가)는 $\\sqrt{16}=4$이므로 거짓이고 (나)는 $${v}=6\\times 4$이므로 참이다. (라)는 정수에 $0$도 들어가므로 참이다.`,
      ],
      [
        `(나)는 $x=1$이면 참이고 $x=\\sqrt{2}$이면 거짓이므로 명제가 아니다.`,
        `(가)는 $14=3\\times 4+2$이므로 거짓이고 (다)는 $|-7|=7$이므로 거짓이다. (라)는 $${v}=2\\times 9$이므로 거짓이다.`,
      ],
      [
        `($2$)는 $x=6$이면 참이고 $x=2$이면 거짓이므로 명제가 아니다.`,
        `($1$)은 $0$이 양수가 아니므로 거짓이다. ($3$)은 $\\sqrt{${v}}=6$이므로 거짓이고 ($4$)는 두 수의 공통인 양의 약수에 $5$도 있으므로 거짓이다.`,
      ],
    ];
    const answer = [
      "참 $2$, $3$, 거짓 $4$",
      "참 $2$, 거짓 $1$",
      "참 $0$, 거짓 $3$",
      "참 없음, 거짓 $1$, $3$, $4$",
    ][k];
    return {
      slots: [
        [9, v],
        [v, 7],
        [7, v],
        [6, v],
      ][k],
      form: k,
      branch: k === 0 || k === 3 ? "문장의 번호" : "두 개수",
      answer,
      steps: [
        ...explain[k],
        [
          "참인 번호는 $2$, $3$이고 거짓인 번호는 $4$이다.",
          "참인 명제는 (나), (라)의 두 개이고 거짓인 명제는 (가) 하나이다.",
          "참인 명제는 없고 거짓인 명제는 (가), (다), (라)의 세 개이다.",
          "참인 명제는 없고 거짓인 번호는 $1$, $3$, $4$이다.",
        ][k],
      ],
    };
  },
  check(slots, form) {
    const [r, s] = slots.map(int);
    const v = form === 1 ? r : s;
    const target = form === 1 ? s : r;
    const facts = [
      Array.from({ length: v }, (_, i) => i + 1).filter((d) => v % d === 0)
        .length === 2,
      Number.isInteger(v / 6),
      v % 2 !== 0,
      Math.floor(Math.sqrt(v)) ** 2 !== v,
    ];
    const marks = [
      [null, facts[0], true, false],
      [false, facts[1], null, true],
      [false, null, false, facts[2]],
      [false, null, facts[3], false],
    ][form];
    function list(t: boolean) {
      const xs = marks.flatMap((v, i) => (v === t ? [i + 1] : []));
      return form === 0 || form === 3
        ? xs.map((x) => `$${x}$`).join(", ") || "없음"
        : `$${xs.length}$`;
    }
    return res(`참 ${list(true)}, 거짓 ${list(false)}`, [
      [Math.sqrt(target), target - 2, target, target][form],
    ]);
  },
});
