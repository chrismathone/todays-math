import { mark } from "../m2Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const coefficient = (n: number) => (n === 1 ? "" : String(n));
const linear = (a: number, b: number) => `${coefficient(a)}x+${b}`;
const area = (a: number, b: number) =>
  `${coefficient(a)}x^2+${coefficient(b)}x`;

function prompt(
  a: number,
  b: number,
  c: number,
  d: number,
  p: number,
  q: number,
) {
  return tex`$x>0$이고 두 직사각형 $R$, $S$의 세로 길이는 같은 식 $kx$로 나타낼 수 있다고 한다. $k$는 자연수이다. $S$의 가로 길이는 $R$의 가로 길이보다 $${linear(p, q)}$만큼 길다. $R$의 넓이는 $${area(a, b)}$, $S$의 넓이는 $${area(c, d)}$라고 적혀 있다. 이 길이와 넓이의 관계가 모든 $x>0$에서 성립할 수 있는지 판정하시오. 가능하다면 두 직사각형의 세로 길이와 각각의 가로 길이를 식으로 구하시오. 그 이유를 설명하시오.`;
}

function dimensions(
  a: number,
  b: number,
  c: number,
  d: number,
  p: number,
  q: number,
) {
  const quadratic = c - a;
  const linearTerm = d - b;
  const k = quadratic / p;
  const agrees = linearTerm === k * q;
  const possible = Number.isInteger(k) && k > 0 && agrees;
  const answer = possible
    ? `두 직사각형의 세로 길이는 $${coefficient(k)}x$이고 가로 길이는 $R$이 $${linear(a / k, b / k)}$, $S$가 $${linear(c / k, d / k)}$이다.`
    : "주어진 길이와 넓이의 관계는 성립할 수 없다.";
  const areaFact = `$S$의 넓이에서 $R$의 넓이를 빼면 $${area(quadratic, linearTerm)}$이다.`;
  const equation = `세로 길이가 같으므로 넓이의 차는 $kx(${linear(p, q)})=${coefficient(p)}kx^2+${coefficient(q)}kx$여야 한다.`;
  const comparison = tex`두 식이 모든 $x>0$에서 같으려면 $x^2$의 계수에서 $k=\dfrac{${quadratic}}{${p}}$, $x$의 계수에서 $k=\dfrac{${linearTerm}}{${q}}$가 나와야 한다.`;
  const check = possible
    ? `두 계수가 주는 값이 모두 자연수 $${k}$이므로 이 값으로 세로 길이가 유일하게 정해진다.`
    : agrees
      ? tex`두 계수가 주는 값은 같지만 $\dfrac{${quadratic}}{${p}}$는 자연수가 아니어서 세로 길이의 조건에 어긋난다.`
      : "두 계수가 주는 값이 서로 달라 두 식을 같게 만드는 하나의 $k$는 없다.";
  const widthFact = possible
    ? `각 넓이의 항을 세로 길이 $${coefficient(k)}x$로 나누면 가로 길이가 각각 정해진다. 두 가로 길이는 $x>0$에서 양수이고 그 차는 $${linear(p, q)}$이다.`
    : "가로 길이를 어떻게 정해도 공통인 세로 길이로 넓이의 차를 만들 수는 없다.";
  return {
    agrees,
    possible,
    answer,
    areaFact,
    equation,
    comparison,
    check,
    widthFact,
  };
}

function makeCase(
  a: number,
  b: number,
  c: number,
  d: number,
  p: number,
  q: number,
): ReasoningCase {
  const {
    agrees,
    possible,
    answer,
    areaFact,
    equation,
    comparison,
    check,
    widthFact,
  } = dimensions(a, b, c, d, p, q);
  return {
    parameters: { a, b, c, d, p, q },
    branch: possible ? "같은 자연수" : agrees ? "같은 분수" : "서로 다른 값",
    content: prompt(a, b, c, d, p, q),
    answer,
    steps: [
      "직사각형의 넓이는 가로 길이와 세로 길이의 곱이다.",
      areaFact,
      equation,
      `${comparison} ${check}`,
      `${widthFact} ${answer}`,
    ],
    methods: [
      mark(
        `${areaFact} ${equation}`,
        "넓이의 차를 구했거나 공통인 세로 길이에 가로 길이의 차를 곱하는 식을 세웠다.",
        "두 넓이를 각각 세로 길이로 나눈 뒤 두 가로 길이의 차에 대한 식을 만들었다.",
        "가로 길이의 차를 넓이의 차로 사용했다.",
      ),
      mark(
        `${comparison} ${check}`,
        "넓이 차 식의 한 계수로 $k$의 후보를 정했다.",
        "두 식을 $x$로 나눈 후 일차항과 상수항의 계수를 대조했다.",
        "두 계수 중 하나에만 맞는 값을 가능한 것으로 보았다.",
      ),
      mark(
        widthFact,
        possible
          ? "각 넓이를 공통 세로 길이로 나누거나 가로 길이 하나를 바르게 구했다."
          : "두 길이를 정하려면 같은 자연수 $k$가 먼저 정해져야 함을 밝혔다.",
        possible
          ? "한 직사각형의 가로 길이를 넓이로부터 구하고 주어진 길이 차를 더해 다른 가로 길이를 구한 뒤 넓이를 확인했다."
          : "세로 길이 후보를 하나 골라 곱한 식이 나머지 넓이 조건에 어긋나는 항을 보였다.",
        "넓이를 가로 길이로 그대로 사용하거나 넓이 조건과 맞지 않는 길이를 인정했다.",
      ),
    ],
  };
}

function given(content: string, figure?: Record<string, unknown>) {
  const match = [...content.matchAll(/\$(\d*)x(\^2)?\+(\d+)(x?)\$/gu)];
  const values = match.flatMap(([, a, , b]) => [Number(a || 1), Number(b)]);
  const [p, q, a, b, c, d] = values;
  if (figure || prompt(a, b, c, d, p, q) !== content) {
    throw Error("두 넓이와 가로 길이 차를 확인해야 합니다.");
  }
  return [a, b, c, d, p, q] as const;
}

export const areaDifference: ReasoningFamily = {
  id: "reasoning-m2-phase2-rectangle-area-difference",
  grade: "중2",
  section: "다항식의 곱셈과 나눗셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 넓이의 차로 공통 세로 길이의 가능 여부 판정하기",
  insight:
    "공통 세로 길이를 넓이 차의 두 계수로 각각 검사한다. 두 계수가 같은 자연수 값을 줄 때만 각각의 가로 길이가 정해진다.",
  prerequisites: ["m1-03-04-c7", "m2-01-07-c3"],
  cases: (
    [
      [6, 9, 12, 21, 2, 4],
      [8, 4, 20, 13, 3, 2],
      [5, 10, 8, 16, 2, 4],
      [12, 8, 16, 20, 1, 3],
      [6, 5, 11, 11, 3, 2],
      [7, 4, 12, 14, 2, 4],
      [9, 12, 24, 18, 5, 2],
      [8, 16, 21, 25, 3, 2],
      [13, 8, 20, 22, 4, 8],
      [10, 5, 30, 20, 4, 3],
      [9, 3, 18, 12, 3, 4],
      [4, 2, 8, 8, 2, 3],
    ] as const
  ).map(([a, b, c, d, p, q]) => makeCase(a, b, c, d, p, q)),
  solve(content, figure) {
    return dimensions(...given(content, figure)).answer;
  },
  methodEvidence(content, figure) {
    const { equation, comparison, widthFact } = dimensions(
      ...given(content, figure),
    );
    return [[equation], [comparison], [widthFact]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
