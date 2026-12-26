import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { fromLabels, graphKey, draw, read, expected } from "./graph-reading";

type Row = [p: number, q: number, u: number, v: number];
// 세로 점근선, 가로 점근선, 곡선 위의 점. 좌표는 그림에만 쓴다.
const rows: Row[] = [
  [3, 4, 0, 2],
  [-5, 3, 6, 2],
  [-5, -3, 0, -5],
  [5, 2, 7, 6],
];
const signName = (n: number) => (n > 0 ? "양수" : n < 0 ? "음수" : "0");
function decision(a: number, b: number, c: number, order: boolean) {
  if (!order) return [a + c, b, a * c - b].map(signName).join(", ");
  if (new Set([a, b, c]).size !== 3) return "같은 계수";
  const values = { a, b, c };
  return (
    "$" +
    Object.entries(values)
      .sort(([, left], [, right]) => left - right)
      .map(([name]) => name)
      .join("<") +
    "$"
  );
}
function keep(p: number, q: number, u: number, v: number) {
  const c = -p,
    k = (u - p) * (v - q),
    b = k + q * c;
  if (!p || !q || !k || !b) return "축이나 점근선과 일치";
  if (u === 0 && q + c === 0) return "첫 식이 영";
  if (u !== 0 && new Set([q, b, c]).size !== 3) return "계수가 같음";
  const correct = decision(q, b, c, !!u);
  const slips =
    u === 0
      ? [
          decision(v, v * c, c, false),
          decision(q, k, c, false),
          decision(q, v, c, false),
          decision(q, p * v, p, false),
          [signName(q + c), signName(b), signName(k)].join(", "),
        ]
      : [
          decision(v, v * c, c, true),
          decision(q, v, c, true),
          decision(q, k, c, true),
          decision(q, v * (u + p) - q * u, p, true),
          decision(q, v * (u + c), c, true),
          decision(q, -b, c, true),
        ];
  return slips.includes(correct)
    ? "점근선 부호나 분자의 상수항을 오독해도 맞음"
    : false;
}

export const coefficientView = spec<Row>({
  key: "coefficient-view",
  title: "그래프로 분수식의 계수와 부호 판단하기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1, 3, 5],
  pre: [],
  plan: "두 점근선과 한 점의 좌표를 읽고 분모가 $0$이 되는 값과 분자의 계수를 구한다.",
  why: "수직 점근선의 좌표는 분모 상수항과 부호가 반대다. 분자의 상수항과 나눈 뒤의 나머지도 구별한다.",
  figure: { only: "두 점근선과 한 점의 좌표" },
  prompt: [
    "그림과 같이 유리함수 $y=\\dfrac{ax+b}{x+c}$의 그래프가 $y$축 위에 표시한 점을 지난다. 세 식 $a+c$, $b$, $ac-b$가 각각 양수, 음수, $0$ 중 어느 것인지 차례로 쓰시오.",
    "그림과 같이 표시한 점은 유리함수 $y=\\dfrac{ax+b}{x+c}$의 그래프 위에 있다. 세 상수 $a$, $b$, $c$의 대소 관계를 부등호를 써서 나타내시오.",
    "그림과 같이 유리함수 $y=\\dfrac{ax+b}{x+c}$의 그래프 위에 한 점이 표시되어 있다. 세 식 $a+c$, $b$, $ac-b$가 각각 양수, 음수, $0$ 중 어디에 해당하는지 차례로 쓰시오.",
    "그림과 같이 두 점근선과 그래프 위의 한 점이 주어져 있다. 이 유리함수의 식을 $y=\\dfrac{ax+b}{x+c}$로 나타낼 때 세 상수 $a$, $b$, $c$를 작은 것부터 부등호로 연결하시오.",
  ].map((s) => s + "\n좌표축을 가로지르는 두 점선은 점근선이다."),
  args: [],
  more: {
    domain: "두 점근선과 곡선 위의 한 점",
    when: "점은 점근선 밖이고 세 식의 부호나 계수의 순서가 정해진다.",
    branch: "절편과 가지의 방향 / 축 밖의 점 대입",
    load: "좌표의 절댓값 일곱 이하",
    count: 4,
    each: () => rows,
    test: keep,
    twin: graphKey,
    same: (...row) => ["graph-coefficients:" + graphKey(...row)],
  },
  make(p, q, u, v) {
    const k = (u - p) * (v - q),
      a = q,
      c = -p,
      b = k - p * q,
      order = u !== 0;
    const ans = decision(a, b, c, order);
    return {
      form: rows.findIndex(([x, y]) => x === p && y === q),
      branch: order ? "축 밖의 점 대입" : "절편과 가지의 방향",
      slots: [],
      answer: ans,
      figure: draw(p, q, k, u, v),
      steps: [
        `그림의 두 점근선은 $x=${p}$, $y=${q}$이다. $y=a+\\dfrac{b-ac}{x+c}$에서 $-c=${p}$, $a=${a}$이므로 $c=${c}$이다.`,
        order
          ? `점 $(${u},${v})$에서 $x+c=${u}${sgn(c)}=${u + c}$이다. 따라서 $${u * a}+b=${u + c}\\times ${v < 0 ? `(${v})` : v}=${(u + c) * v}$에서 $b=${b}$이다.`
          : `점 $(0,${v})$에서 $\\dfrac{b}{c}=${v}$이므로 $b=${c}\\times ${v < 0 ? `(${v})` : v}=${b}$이다.`,
        ...(order
          ? [
              `$a=${a}$, $b=${b}$, $c=${c}$이므로 $${[a, b, c].sort((x, y) => x - y).join("<")}$이다.`,
              `따라서 ${ans}이다.`,
            ]
          : [
              `$a+c=${a}${sgn(c)}=${a + c}$이다. 수직 점근선의 오른쪽 가지는 $y=${q}$보다 ${k > 0 ? "위" : "아래"}에 있다. $x+c>0$에서 $b-ac${k > 0 ? ">" : "<"}0$이므로 $ac-b${k > 0 ? "<" : ">"}0$이다.`,
              `$ac-b=${a * c}${sgn(-b)}=${-k}$이므로 차례로 ${ans}이다.`,
            ]),
      ],
    };
  },
  check(slots, form, _choices, g, figure) {
    need(!slots.length && form >= 0 && form < 4);
    const { p, q, u, v } = read(g, figure);
    const { a, b, c } = fromLabels({ p, q, u, v });
    need(
      form % 2 === 0
        ? u === 0 && a + c !== 0 && b !== 0
        : u !== 0 && new Set([a, b, c]).size === 3,
    );
    const k = b - a * c;
    const ans =
      form % 2
        ? "$" +
          Object.entries({ a, b, c })
            .sort(([, left], [, right]) => left - right)
            .map(([letter]) => letter)
            .join("<") +
          "$"
        : [q - p, -p * v, -k].map((w) => (w < 0 ? "음수" : "양수")).join(", ");
    return withGraph(res(ans, [a, b, c]), expected(p, q, k, u, v));
  },
});
