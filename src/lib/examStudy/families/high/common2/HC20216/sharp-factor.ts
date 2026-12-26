import { int, range, res, need } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec, type HighCase } from "../../spec";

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
const band = (lo: number, hi: number) =>
  `$${lo}\\le c\\le ${hi}$, $c=${lo}$에서 $(21t,-13t)$, $c=${hi}$에서 $(34t,13t)$ ($t$는 실수)`;

function scalarBand(): HighCase {
  const other =
    "완전제곱 또는 한 문자에 대한 이차식의 판별식으로 같은 내용을 증명해도 만점이다.";
  return {
    form: 2,
    slots: [5, 97, 5, 6],
    branch: "좌변의 계수 범위",
    answer: band(-74, 69),
    answerError:
      "제곱하여 얻은 두 경계 중 하나만 썼다. 같은 수치 오류는 거듭 감점하지 않는다. 답만 적으면 범위와 두 끝값의 모든 쌍이 맞을 때 한 점이다.",
    steps: [
      "$U=x+5y$, $V=x-6y$이면 $11x=6U+5V$, $11y=U-V$이다. 따라서 모든 실수 $U$, $V$에 대응하는 $x$, $y$가 있다.",
      "따라서 $5x+cy=aU+bV$로 쓰면 $a=\\frac{c+30}{11}$, $b=\\frac{25-c}{11}$이다.",
      [
        "코시-슈바르츠의 부등식으로 $(aU+bV)^2\\le (a^2+b^2)(U^2+V^2)$이다. 따라서 $a^2+b^2\\le 97$이면 충분하다. 이때 $U=V=0$이면 $x=y=0$이며 양변은 모두 $0$이다.",
        "일차식의 두 계수만 정확히 구했다.",
        other,
        "처음 식의 두 계수를 그대로 제곱해 더했다.",
        [],
        {
          points: 2,
          evidence: "두 계수의 복원과 모든 쌍에 대해 충분한 조건 제시",
        },
      ],
      [
        "거꾸로 $a^2+b^2>97$이면 $U=a$, $V=b$가 되도록 $x$, $y$를 정할 수 있다. 그러면 $(a^2+b^2)^2>97(a^2+b^2)$이므로 부등식이 깨진다. 필요한 조건도 $a^2+b^2\\le 97$이다.",
        "등호 후보는 찾았지만 범위 밖에서 왜 깨지는지 밝히지 않았다.",
        other,
        "원점에서만 확인하고 모든 수에서 참이라고 했다.",
        undefined,
        {
          points: 2,
          evidence: "범위 밖의 반례를 만들거나 동등한 근거로 필요성을 증명",
        },
      ],
      "$(c+30)^2+(25-c)^2\\le 97\\times 121$을 정리하면 $(c+74)(c-69)\\le 0$이다. 따라서 $-74\\le c\\le 69$이다.",
      [
        "$c=-74$이면 $(a,b)=(-4,9)$이다. 등호 조건 $9U=-4V$를 풀면 $13x=-21y$이다. $c=69$이면 $(a,b)=(9,-4)$이고 $4U=-9V$에서 $13x=34y$이다. 두 직선은 모두 원점을 포함한다.",
        "",
        other,
        "비례하는 방향에서 부호를 빠뜨렸다.",
        undefined,
        {
          points: 1,
          evidence: "두 끝값 각각에서 원점까지 포함한 등호 조건 전부",
        },
      ],
      "따라서 범위는 $-74\\le c\\le 69$이다. $t$를 임의의 실수라 하면 $c=-74$일 때 $(x,y)=(21t,-13t)$이고 $c=69$일 때 $(x,y)=(34t,13t)$이다.",
    ],
  };
}
type Row = [a: number, b: number, p: number, q: number, k: number];
const rows: Row[] = [
  [7, 3, 4, 5, 0],
  [5, 97, 5, 6, 2],
  [8, 5, 3, 4, 0],
  [11, 6, 7, 5, 1],
];

export const sharpFactor = spec<Row>({
  key: "sharp-factor",
  title: "두 일차식을 조합하여 부등식을 보장하는 계수 찾기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-15-c2"],
  plan: "두 조건식의 배수를 더하거나 빼서 한 제곱의 밑을 복원한 뒤 비례할 조건을 푼다.",
  why: "상수를 움직일 때 모든 실수에서 성립할 필요충분조건을 구하고 등호의 두 변수를 복원한다.",
  prompt: [
    "$(@x+@y)^2\\le k\\{(x+@y)^2+(x-@y)^2\\}$",
    "$(@x+@y)^2\\le k\\{(x+@y)^2+(x-@y)^2\\}$",
  ]
    .map(
      (s) =>
        "모든 실수 $x$, $y$에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 최솟값을 구하고 그 근거를 쓰시오. 그때 등호가 성립하는 모든 순서쌍 $(x,y)$를 밝히시오.\n" +
        s,
    )
    .concat(
      "모든 실수 $x$, $y$에 대하여 다음 부등식이 성립하도록 하는 실수 $c$의 값의 범위를 구하고 그 근거를 쓰시오. 또 $c$가 그 범위의 양 끝값일 때 등호가 성립하는 순서쌍 $(x,y)$를 각각 모두 구하시오.\n$(@x+cy)^2\\le @\\{(x+@y)^2+(x-@y)^2\\}$",
    ),
  args: [],
  more: {
    domain: "두 독립인 일차식과 목표 일차식의 제곱",
    when: "$0$이 아닌 한 쌍에서 등호를 이루며 이 쌍은 더 작은 계수의 반례가 된다.",
    branch: "두 식을 더함 / 두 식을 뺌 / 좌변의 계수 범위",
    load: "연립일차방정식과 이차부등식",
    count: 4,
    each: () => rows,
    test(a, b, p, q, k) {
      if (k === 2) return b > a * a && p !== q ? false : "원점 밖의 등호";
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
      if (k === 2) {
        const valid = (c: number, x: number, y: number) =>
          (a * x + c * y) ** 2 <= b * ((x + p * y) ** 2 + (x - q * y) ** 2);
        return !valid(-74, 21, -13) ||
          !valid(69, 34, 13) ||
          valid(-75, 21, -13) ||
          valid(70, 34, 13)
          ? "경계의 반례 누락"
          : false;
      }
      const { A, B, x, y, H } = linear(a, b, p, q, k);
      const val = (A * x + B * y) ** 2,
        den = (x + p * y) ** 2 + (x - q * y) ** 2;
      return val !== H * den || val <= (H - 1) * den ? "반례 또는 등호" : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["sharp-factor:" + v.join(":")],
  },
  make(a, b, p, q, k) {
    if (k === 2) return scalarBand();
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
        "허용하는 상수 중 하나를 쓰고 그것이 가장 작다고 단정했다. 이 오류는 세 번째 기준에서만 감점한다. 앞에서 감점한 계산 오류는 다시 깎지 않는다. 답만 적은 경우 최솟값과 등호인 모든 쌍이 맞으면 한 점이다.",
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
          "원점 밖의 등호 확인, 판별식 또는 이와 동등한 논증으로 더 작은 값이 불가능함을 보이면 한 점이다.",
          "원점만 대입해 더 작은 상수가 안 된다고 판단했다.",
          undefined,
          {
            points: 1,
            evidence:
              "원점 밖의 등호, 판별식 또는 동등한 근거로 더 작은 상수를 배제",
          },
        ],
        `따라서 최솟값은 $${H}$이고 등호는 $(x,y)=(${x}t,${y}t)$일 때만 성립한다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, p, q] = slots.map(int);
    if (form === 2) {
      // 우변에서 좌변을 뺀 이차식의 판별식으로 두 경계와 등호 방향을 확인한다.
      const lead = 2 * b - a * a;
      need(lead > 0);
      const cross = (c: number) => b * (p - q) - a * c;
      const disc = (c: number) =>
        cross(c) ** 2 - lead * (b * (p * p + q * q) - c * c);
      const roots = range(-200, 200).filter((c) => disc(c) === 0);
      need(roots.length === 2 && disc(0) < 0);
      const [lo, hi] = roots;
      need(lead * 21 === 13 * cross(lo) && lead * 34 === -13 * cross(hi));
      return res(band(lo, hi), [b], [b], [lo, hi]);
    }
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
