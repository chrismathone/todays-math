import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";

const tex = String.raw;
const point = (x: string, y: number) => `$(${x},${y})$`;
const opposite = (value: string) => `-${value}`;
const operand = (value: number) => (value < 0 ? `(${value})` : String(value));

function make(u: number, v: number, ratio: number): ReasoningCase {
  const product = u * v;
  const magnitude = Math.abs(v);
  const xPositive = fraction(magnitude, ratio);
  const yPositive = Math.sign(v) * u * ratio;
  const positive = point(xPositive, yPositive);
  const negative = point(opposite(xPositive), -yPositive);
  const coincides = magnitude === ratio * u;
  const answer = coincides ? negative : `${negative}, ${positive}`;
  return {
    parameters: { u, v, ratio },
    // The "both signs" cases are split by the quadrant of A so that no
    // branch holds more than half of the cases; otherwise the cyclic
    // branch order (reasoningFamilies.test) cannot avoid repeats. Labels
    // only: content, answer, steps and parameters are unchanged.
    branch: coincides
      ? "양의 가로 좌표가 기준점과 겹침"
      : v > 0
        ? "점 A가 제1사분면에 있고 가로 좌표의 두 부호가 모두 가능"
        : "점 A가 제4사분면에 있고 가로 좌표의 두 부호가 모두 가능",
    content: tex`점 $\mathrm{A}(${u},${v})$는 반비례 관계 $y=\frac{a}{x}$의 그래프 위에 있다. 같은 그래프 위에서 $\mathrm{A}$와 다른 점을 $\mathrm{B}$라 한다. $\mathrm{B}$의 가로와 세로 좌표에서 각각 $\mathrm{A}$의 가로와 세로 좌표를 뺀 값을 가로 변화량, 세로 변화량이라 한다. 세로 변화량의 절댓값이 가로 변화량의 절댓값의 $${ratio}$배가 되는 점 $\mathrm{B}$의 좌표를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      tex`같은 반비례 그래프 위에서는 두 좌표의 곱이 같다. 점 $\mathrm{A}$에서 $a=${u}\times${operand(v)}=${product}$이므로 점 $\mathrm{B}(x,y)$에서도 $xy=${product}$이다.`,
      tex`가로 변화량은 $x-${u}$이고 세로 변화량은 $y-${operand(v)}$이다. 주어진 조건을 쓰면 $\left|y-${operand(v)}\right|=${ratio}|x-${u}|$이다. $x=${u}$이면 같은 그래프에서 $y=${v}$이므로 두 점이 겹친다. 따라서 $|x-${u}|$는 $0$보다 크다.`,
      tex`일정한 곱을 이용하면 $x\left(y-${operand(v)}\right)=xy-${operand(v)}x=${product}-${operand(v)}x=${operand(v)}(${u}-x)$이다. 양변의 절댓값을 취하면 $|x|\left|y-${operand(v)}\right|=${magnitude}|x-${u}|$이다. 주어진 조건을 넣으면 $${ratio}|x||x-${u}|=${magnitude}|x-${u}|$이다. 양변을 $|x-${u}|$로 나누어 $${ratio}|x|=${magnitude}$, 즉 $|x|=${xPositive}$를 얻는다.`,
      tex`$x=${xPositive}$인 후보의 세로 좌표는 $${product}\div\left(${xPositive}\right)=${yPositive}$이다. 반비례 그래프는 원점에 대하여 대칭이므로 $x=-${xPositive}$인 후보의 세로 좌표는 $${-yPositive}$이다. 실제로 두 후보의 좌표의 곱은 부호를 동시에 바꾸기 전과 같아 모두 $${product}$이다.`,
      coincides
        ? tex`${positive}는 $\mathrm{A}$와 겹치므로 제외한다. ${negative}에서는 가로 변화량이 $-${2 * u}$이고 세로 변화량이 $${-2 * v}$이다. 절댓값을 비교하면 $${2 * u}\times${ratio}=${2 * magnitude}$이므로 조건을 만족한다. 다른 가로 좌표는 $${ratio}|x|=${magnitude}$에 맞지 않으므로 답은 ${answer}이다.`
        : tex`두 후보의 가로 좌표는 각각 $${u}$와 다르다. 두 후보 모두 $xy=${product}$이고 $${ratio}|x|=${magnitude}$이다. 따라서 $|x|\left|y-${operand(v)}\right|=${magnitude}|x-${u}|=${ratio}|x||x-${u}|$이다. $|x|$로 나누면 두 후보에서 모두 세로 변화량의 절댓값이 가로 변화량의 절댓값의 $${ratio}$배이다. 다른 가로 좌표는 $${ratio}|x|=${magnitude}$에 맞지 않으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        tex`두 점의 좌표 곱이 $${product}$이고 두 방향의 변화량을 비교하는 조건이 $\left|y-${operand(v)}\right|=${ratio}|x-${u}|$임을 밝혔다.`,
        "두 좌표의 일정한 곱을 구하거나 가로·세로 변화량을 해당 좌표의 차로 나타냈다.",
        "세로 좌표를 상수를 가로 좌표로 나눈 식으로 나타내어 두 변화량을 비교했다.",
        "두 점의 좌표 차를 비교하는 대신 한 점의 세로 좌표가 가로 좌표의 주어진 배수라고 보았다.",
      ),
      mark(
        tex`$xy=${product}$을 이용해 $x\left(y-${operand(v)}\right)=${operand(v)}(${u}-x)$를 만들고 가로 좌표가 $${u}$와 다름을 근거로 $${ratio}|x|=${magnitude}$를 얻었다.`,
        "일정한 곱을 이용해 가로 좌표에 두 세로 좌표의 차를 곱한 식을 정리했다.",
        tex`$y=\frac{${product}}{x}$를 세로 좌표의 차에 넣고 공통인 $|x-${u}|$를 찾아 나눴다.`,
        "가로 변화량이 영이 아닌 이유를 확인하지 않고 양변을 그 절댓값으로 나눴다.",
      ),
      mark(
        `가로 좌표의 두 부호를 모두 고려하여 ${negative}, ${positive}를 얻었다.`,
        "가로 좌표의 한 부호를 대입하여 세로 좌표를 바르게 구했다.",
        "먼저 음의 가로 좌표에 대응하는 세로 좌표를 구하고 원점에 대한 대칭으로 두 번째 후보를 얻었다.",
        "가로 좌표의 절댓값이 양수라는 이유로 가로 좌표 자체가 양수라고 보았다.",
      ),
      mark(
        coincides
          ? tex`${positive}는 $\mathrm{A}$와 같아 제외하고 ${negative}에서 두 변화량의 절댓값을 비교했다.`
          : tex`두 후보가 $\mathrm{A}$와 다르고 좌표의 곱과 변화량 조건을 모두 만족하며 다른 가로 좌표는 불가능함을 확인했다.`,
        "한 후보가 기준점과 겹치는지 확인하거나, 한 후보에서 주어진 배수 조건을 확인했다.",
        "정리한 변화량 조건을 좌표의 곱과 함께 거꾸로 적용하여 가능한 점을 확인했다.",
        "두 변화량이 영이어도 배수 관계는 성립한다는 이유로 기준점 자체를 포함했다.",
      ),
    ],
  };
}

export const inverseGraphCoordinateChange = advanced({
  id: "reasoning-m1-phase2-inverse-graph-coordinate-change",
  section: "반비례 관계 y=a/x의 그래프",
  directSelectionOnly: true,
  prerequisites: [
    "m1-04-01-c7",
    "m1-04-02-c6",
    "m1-02-02-c4",
    "m1-02-04-c1",
    "m1-02-04-c6",
    "m1-03-05-c3",
  ],
  geometryPoints: "AB",
  title: "가로와 세로 변화량으로 정하는 반비례 그래프의 점",
  insight:
    "두 점의 좌표 곱이 같아 두 방향의 변화량에서 공통인 차를 찾을 수 있다. 배수 조건은 한 좌표의 절댓값을 정하며, 두 부호와 기준점에 겹치는 경우까지 판정해야 한다.",
  cases: [
    [2, 4, 2],
    [3, 9, 3],
    [4, 16, 4],
    [2, 9, 2],
    [3, 14, 3],
    [4, 10, 4],
    [3, 6, 2],
    [4, 15, 2],
    [5, 9, 3],
    [4, 6, 3],
    [5, 10, 4],
    [3, 11, 4],
  ].flatMap(([u, magnitude, ratio]) =>
    [-1, 1].map((sign) => make(u, sign * magnitude, ratio)),
  ),
  solve(content, figure) {
    const [u, v, ratio] = read(
      content,
      figure,
      /^점 \$\\mathrm\{A\}\((\d+),(-?\d+)\)\$는 반비례 관계 \$y=\\frac\{a\}\{x\}\$의 그래프 위에 있다\. 같은 그래프 위에서 \$\\mathrm\{A\}\$와 다른 점을 \$\\mathrm\{B\}\$라 한다\. \$\\mathrm\{B\}\$의 가로와 세로 좌표에서 각각 \$\\mathrm\{A\}\$의 가로와 세로 좌표를 뺀 값을 가로 변화량, 세로 변화량이라 한다\. 세로 변화량의 절댓값이 가로 변화량의 절댓값의 \$(\d+)\$배가 되는 점 \$\\mathrm\{B\}\$의 좌표를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (u <= 0 || !v || ratio <= 0)
      throw Error("점 또는 변화량의 비가 올바르지 않습니다.");
    // The signed differences give two lines through A. For each line
    // y = sx + b, the quadratic sx² + bx - uv has the known root u.
    // Its remaining root has numerator -(su+b) and denominator s.
    const points = [-ratio, ratio].flatMap((slope) => {
      const intercept = v - slope * u;
      const numerator = -(slope * u + intercept);
      if (!numerator || numerator === u * slope) return [];
      const x = numerator / slope;
      const y = numerator + intercept;
      const sign = Math.sign(x);
      return [
        {
          x,
          answer: point(
            `${sign < 0 ? "-" : ""}${fraction(Math.abs(numerator), ratio)}`,
            y,
          ),
        },
      ];
    });
    return points
      .sort((p, q) => p.x - q.x)
      .map((p) => p.answer)
      .join(", ");
  },
});
