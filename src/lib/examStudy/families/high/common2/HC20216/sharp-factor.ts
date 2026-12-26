import { int, range, res, need } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function linear(a: number, b: number, p: number, q: number, k: number) {
  const v = k ? -b : b,
    A = a + v,
    B = a * p - v * q,
    H = a * a + b * b,
    x = a * q + v * p,
    y = a - v;
  return { v, A, B, H, x, y };
}
const result = (h: number, x: number, y: number) =>
  `$${h}$, $(${x}t,${y}t)$ ($t$는 실수)`;
type Row = [a: number, b: number, p: number, q: number, k: number];
const rows: Row[] = [
  [7, 3, 4, 5, 0],
  [9, 4, 5, 6, 1],
  [8, 5, 3, 4, 0],
  [11, 6, 7, 5, 1],
];

export const sharpFactor = spec<Row>({
  key: "sharp-factor",
  title: "두 일차식을 조합하여 가장 작은 계수 증명하기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-15-c2"],
  plan: "두 조건식의 배수를 더하거나 빼서 한 제곱의 밑을 복원한 뒤 비례할 조건을 푼다.",
  why: "모든 실수에서 성립함과 더 작은 값이 불가능함을 모두 보여야 한다.",
  prompt: [
    "$(@x+@y)^2\\le k\\{(x+@y)^2+(x-@y)^2\\}$",
    "$(@x+@y)^2\\le k\\{(x+@y)^2+(x-@y)^2\\}$",
  ].map(
    (s) =>
      "모든 실수 $x$, $y$에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 최솟값을 구하고 그 근거를 쓰시오. 그때 등호가 성립하는 모든 순서쌍 $(x,y)$를 밝히시오.\n" +
      s,
  ),
  args: [],
  more: {
    domain: "두 독립인 일차식과 목표 일차식의 제곱",
    when: "$0$이 아닌 한 쌍에서 등호를 이루며 이 쌍은 더 작은 계수의 반례가 된다.",
    branch: "두 식을 더함 / 두 식을 뺌",
    load: "연립일차방정식 한 번",
    count: 4,
    each: () => rows,
    test(a, b, p, q, k) {
      const { A, B, x, y, H } = linear(a, b, p, q, k);
      if (
        x <= 0 ||
        y <= 0 ||
        Math.min(A, B) < 2 ||
        range(2, y).some((i) => x % i === 0 && y % i === 0)
      )
        return "계수 부호 또는 약분";
      return differs(
        H,
        [A, B, p, q],
        [
          A * A + B * B,
          a + b,
          (a + b) ** 2,
          a * a - b * b,
          a * a,
          b * b,
          2 * a * b,
          p * p + q * q,
          0,
        ],
      );
    },
    audit(a, b, p, q, k) {
      const { A, B, x, y, H } = linear(a, b, p, q, k);
      const val = (A * x + B * y) ** 2,
        den = (x + p * y) ** 2 + (x - q * y) ** 2;
      return val !== H * den || val <= (H - 1) * den ? "반례 또는 등호" : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["sharp-factor:" + v.join(":")],
  },
  make(a, b, p, q, k) {
    const { A, B, H, x, y } = linear(a, b, p, q, k),
      r = p + q;
    const relation = `${a}V=${k ? "-" : ""}${b}U`;
    const other =
      "완전제곱식이나 한 문자로 본 이차식의 판별식을 써도 같은 단계별 근거를 갖추면 만점이다.";
    return {
      form: k,
      slots: [A, B, p, q],
      branch: k ? "두 식을 뺌" : "두 식을 더함",
      answer: result(H, x, y),
      answerError:
        "부등식이 성립하는 값만 쓰고 최소임을 보이지 않았다. 앞에서 감점한 계산 오류는 다시 깎지 않는다. 답만 적은 경우 최솟값과 등호인 모든 쌍이 맞으면 한 점이다.",
      steps: [
        `$U=x+${p}y$, $V=x-${q}y$로 두면 $${A}x+${B}y=${a}U${k ? "-" : "+"}${b}V$이다.`,
        [
          `코시-슈바르츠의 부등식에서 $(${a}U${k ? "-" : "+"}${b}V)^2\\le (${a * a}+${b * b})(U^2+V^2)=${H}(U^2+V^2)$이므로 $k=${H}$이면 성립한다.`,
          "일차식은 복원했지만 모든 경우의 부등식을 이끌지 못했다.",
          other,
          "원래 두 계수만 제곱해 더했다.",
          [],
          {
            points: 2,
            evidence: "원식을 복원하고 모든 실수에 대하여 성립하는 값 제시",
          },
        ],
        `$U=V=0$이면 두 식을 빼서 $${r}y=0$이므로 $x=y=0$이다. 이때 양변은 모두 $0$이다.`,
        [
          `두 식 중 적어도 하나가 $0$이 아니면 등호 조건은 $${relation}$이다. 원래 식으로 쓰면 $${a}(x-${q}y)=${k ? "-" : ""}${b}(x+${p}y)$에서 $${y}x=${x}y$이다. 따라서 원점까지 포함한 모든 쌍은 $(${x}t,${y}t)$이다. 여기서 $t$는 임의의 실수이다.`,
          "비례식은 맞았지만 원래 변수의 관계를 구하지 못했다.",
          other,
          "비례식에서 부호를 바꾸거나 원점을 제외했다.",
          undefined,
          {
            points: 2,
            evidence:
              "비례의 부호와 두 식이 모두 $0$인 경우를 포함한 등호 조건",
          },
        ],
        [
          `$t=1$이면 $(x,y)=(${x},${y})$이고 $U=${x}+${p * y}=${r * a}$, $V=${x}-${q * y}=${(k ? -1 : 1) * r * b}$이다. 등호가 성립하고 $U^2+V^2>0$이므로 $k<${H}$이면 이 쌍에서 부등식이 깨진다.`,
          "",
          other,
          "원점만 대입해 더 작은 상수가 안 된다고 판단했다.",
          undefined,
          {
            points: 1,
            evidence: "$0$이 아닌 쌍에서 등호 확인과 더 작은 상수의 반례",
          },
        ],
        `따라서 최솟값은 $${H}$이고 등호는 $(x,y)=(${x}t,${y}t)$일 때만 성립한다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, p, q] = slots.map(int);
    const det = (p + q) ** 2,
      h = ((q * q + p * p) * a * a - (p - q) * 2 * a * b + 2 * b * b) / det;
    const u = (p * p + q * q) * a - (p - q) * b,
      v = 2 * b - (p - q) * a;
    let m = u,
      n = v;
    while (n) {
      const rest = m % n;
      m = n;
      n = rest;
    }
    need(m > 0);
    const x = u / m,
      y = v / m;
    need((a * x + b * y) ** 2 === h * ((x + p * y) ** 2 + (x - q * y) ** 2));
    return res(result(h, x, y), [h], [0], [x + p * y]);
  },
});
