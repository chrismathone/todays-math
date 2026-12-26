import { need, int, range, res } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

type Row = [id: number];
const rows: Row[] = [[0], [1], [2], [3]];
const slotsByCase = [
  [8, 6, 3],
  [3, 18, 2, 9],
  [10, 9, 5],
  [2, 8, 15, 17],
];
const branches = [
  "제곱이 자연수인 무리수",
  "한 후보의 모순과 나머지 후보의 구성",
  "분모가 항상 영인 후보",
  "후보 중 유리근만 있는 방정식",
];
const keys = [37, 39, 17, 5];
const wrong = [
  [25, 13, 12, 49, 2],
  [45, 6, 33, 40, 38],
  [1, 18, 2, 10],
  [3, 8, 15, 2],
];
export const irrational = spec<Row>({
  key: "irrational",
  title: "무리수의 존재를 확인해 유리수 계수 정하기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-11-c2"],
  plan: "유리수라고 둔 식에서 계수가 사라지는 조건을 찾고 무리수가 실제로 존재하는지 확인한다.",
  why: "무리수인 수를 유리수로 만들거나 분모를 없애는 후보까지 점검해야 한다.",
  prompt: [
    "무리수 $x$에 대하여 $x^2$은 자연수이다. 다음 식의 값이 유리수가 되도록 $x$와 유리수 $m$을 정할 때 $m$의 최솟값을 구하시오. 단, $\\sqrt{2}$는 무리수이다.\n$\\frac{mx+@}{@x+@}+x$",
    "자연수 $m$에 대하여 두 식 $x^2+mx$, $@x^2+@x+\\sqrt{@}$의 값이 모두 유리수가 되는 무리수 $x$가 존재한다. 이를 만족하는 $@$ 이하의 자연수 $m$의 합을 구하시오. 단, $\\sqrt{2}$는 무리수이다.",
    "유리수 $m$에 대하여 다음 식의 값이 유리수가 되도록 하는 무리수 $x$가 존재한다. $m$의 값을 구하시오.\n$\\frac{(m^2-1)x+@(m-1)}{(@m-9)x+@m-5}$",
    "유리수 $m$에 대하여 $x^2+mx=-@$을 만족하는 무리수 $x$가 존재한다. $@x^2+(m^2+@)x$의 값이 유리수일 때 $m$의 값을 구하시오. 단, $\\sqrt{@}$은 무리수이다.",
  ],
  args: [],
  more: {
    domain: "유리수 계수와 제곱근 또는 임의의 무리수",
    when: "첫 단계의 후보를 그대로 쓰면 실제로 가능한 답과 다르다.",
    branch: branches.join(" / "),
    load: "소거 한 번과 후보 검토",
    count: 4,
    each: () => rows,
    test(id) {
      return differs(keys[id], slotsByCase[id], wrong[id]);
    },
    twin: (id) => slotsByCase[id].join(":"),
    same: (id) => ["irrational:" + branches[id]],
  },
  make(id) {
    const ans = keys[id];
    const steps = [
      [
        "$x^2=n$이라 하면 $n$은 자연수이다. $x$가 무리수이므로 $6x+3\\ne 0$이다. 주어진 값을 유리수 $r$이라 하면 $(m+3)x+8+6n=6rx+3r$이다.",
        "$(m+3-6r)x=3r-8-6n$이다. $m+3-6r\\ne 0$이라 가정하면 $x$가 유리수가 되므로 모순이다.",
        "따라서 $m+3=6r$이고 $3r=8+6n$에서 $m=2(8+6n)-3=13+12n$이다.",
        "$n=1$이면 $x$는 유리수이므로 $n\\ge 2$이다. $x=\\sqrt{2}$, $m=13+12\\times 2=37$일 때 통분하면 식의 값은 $20/3$이다. 따라서 최솟값은 $37$이다.",
      ],
      [
        "둘째 식에서 첫째 식의 $3$배를 빼면 $(18-3m)x+\\sqrt{2}$이다. 이 차도 유리수이다.",
        "$m=6$이면 차가 무리수 $\\sqrt{2}$가 되어 모순이다. 따라서 $m=6$은 제외한다.",
        "나머지 $m$에 대하여 $d=18-3m$으로 놓으면 $d\\ne 0$이다. $x=-\\frac{m}{2}-\\frac{\\sqrt{2}}{d}$는 무리수이다.",
        "$x^2+mx=(x+\\frac{m}{2})^2-\\frac{m^2}{4}=\\frac{2}{d^2}-\\frac{m^2}{4}$는 유리수이고 둘째 식과 첫째 식의 세 배의 차도 $-\\frac{md}{2}$로 유리수이다.",
        "따라서 $1$부터 $9$까지의 자연수 중 $6$만 빼면 된다. 합은 $45-6=39$이다.",
      ],
      [
        "$m=1$이면 분모가 항상 $0$이므로 제외한다. $m\\ne 1$이면 분모는 $(m-1)(9x+5)$이고 $x$가 무리수이므로 $0$이 아니다.",
        "분자와 분모를 $m-1$로 나누고 식의 값을 유리수 $r$이라 하면 $(m+1-9r)x=5r-10$이다.",
        "$m+1-9r\\ne 0$이면 $x$가 유리수가 되어 모순이다. 따라서 $5r=10$에서 $r=2$이고 $m=9\\times 2-1=17$이다.",
        "$m=17$이면 실제로 분자가 분모의 $2$배이므로 식의 값은 유리수이다.",
      ],
      [
        "둘째 식에서 $8(x^2+mx)$를 빼면 $(m^2-8m+15)x$이다. 두 값이 유리수이므로 차도 유리수이다.",
        "$m^2-8m+15\\ne 0$이면 $x$가 유리수가 되어 모순이다. 따라서 $(m-3)(m-5)=0$에서 $m=3$ 또는 $m=5$이다.",
        "$m=3$이면 $x^2+3x+2=(x+1)(x+2)=0$이므로 두 근 모두 유리수이다.",
        "$m=5$이면 $x=\\frac{-5+\\sqrt{17}}{2}$는 첫 식을 만족하는 무리수이다. 둘째 값도 $8\\times(-2)=-16$으로 유리수이므로 답은 $5$이다.",
      ],
    ];
    return {
      form: id,
      slots: slotsByCase[id],
      branch: branches[id],
      answer: "$" + ans + "$",
      steps: steps[id],
    };
  },
  check(slots, form) {
    const [a, b, c, d] = slots.map(int);
    const square = (z: number) => z >= 0 && Number.isInteger(Math.sqrt(z));
    if (form === 0) {
      const n = range(1, 20).find((j) => !square(j))!;
      const numerator = b * (a + b * n) - c * c;
      need(numerator % c === 0);
      return res(numerator / c, [n]);
    }
    if (form === 1) {
      need(c === 2);
      const ok = range(1, d).filter((m) => a * m !== b);
      return res(
        ok.reduce((s, m) => s + m, 0),
        [b / a],
      );
    }
    if (form === 2) {
      const ok = range(-100, 100).filter((m) => {
        const A = m * m - 1,
          B = a * (m - 1),
          C = b * m - 9,
          D = c * m - 5;
        return (C !== 0 || D !== 0) && A * D === B * C;
      });
      need(ok.length === 1);
      return res(ok[0], [a / c]);
    }
    const ok = range(-100, 100).filter(
      (m) =>
        m * m - b * m + c === 0 && m * m - 4 * a > 0 && !square(m * m - 4 * a),
    );
    need(ok.length === 1 && ok[0] ** 2 - 4 * a === d);
    return res(ok[0], [-b * a]);
  },
});
