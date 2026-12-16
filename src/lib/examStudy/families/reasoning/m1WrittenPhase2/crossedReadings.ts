import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";

function coefficient(y: number, x: number) {
  const sign = y < 0 ? "-" : "";
  const divisor = gcd(Math.abs(y), x);
  return x === divisor
    ? `${y / x}`
    : `${sign}\\frac{${Math.abs(y) / divisor}}{${x / divisor}}`;
}

function make(
  u: number,
  rate: number,
  k: number,
  offset: number,
): ReasoningCase {
  const b = rate * u;
  const firstY = rate * k * k;
  const secondY = rate * (k * k + offset);
  const [candidateA, candidateB] =
    (u + k) % 2 ? [firstY, secondY] : [secondY, firstY];
  const square = k * k + offset;
  const positive = rate * k;
  const negative = -positive;
  const answer = `$(${k},${positive})$, $(-${k},${negative})$`;
  return {
    parameters: { u, b, firstY, secondY },
    branch:
      rate > 0
        ? "양의 입력과 양의 비례상수가 짝을 이룸"
        : "양의 입력과 음의 비례상수가 짝을 이룸",
    content: `점 $\\mathrm{P}$는 $(${u},${candidateA})$와 $(${u},${candidateB})$ 중 하나이고 점 $\\mathrm{Q}$는 정비례 그래프 $y=${b}x$ 위에 있다. $\\mathrm{Q}$의 $x$좌표 $t$는 $0$이 아닌 정수이다. 두 점의 $x$좌표는 그대로 두고 $y$좌표끼리 서로 바꾼다. 바뀐 두 점이 한 정비례 그래프 $y=ax$ 위에 있도록 하는 $\\mathrm{P}$를 고르고, 그때 가능한 $(t,a)$를 모두 구하시오. 나머지 $\\mathrm{P}$를 고를 수 없는 이유도 설명하시오.`,
    answer: `$(${u},${firstY})$, ${answer}`,
    steps: [
      `점 $\\mathrm{P}$의 $y$좌표를 $z$라 하면 $\\mathrm{Q}$의 좌표는 $(t,${b}t)$이다. 따라서 세로좌표를 서로 바꾼 두 점은 $(${u},${b}t)$와 $(t,z)$이다.`,
      `두 점의 가로좌표가 모두 $0$이 아니므로 같은 정비례 그래프 위에 있으려면 세로좌표를 가로좌표로 나눈 값이 같아야 한다. 첫 점에서 구한 비례상수는 $a=\\frac{${b}t}{${u}}=${rate}t$이다. 둘째 점에 이 비례상수를 적용하면 $z=(${rate}t)\\times t=${rate}t^2$이다.`,
      `$z=${firstY}$이면 $t^2=${k * k}=${k}^2$이다. 양의 정수의 제곱은 정수가 커질수록 커지므로 절댓값이 $${k}$인 두 정수 $t=${k}$와 $t=-${k}$가 전부이다. 이때 비례상수 $a$는 각각 $${positive}$와 $${negative}$이다.`,
      `$z=${secondY}$이면 $t^2=${square}$이다. 그런데 $${k}^2=${k * k}<${square}<${(k + 1) * (k + 1)}=${k + 1}^2$이므로 절댓값이 정수인 $t$는 이 값을 제곱으로 만들 수 없다.`,
      `가능한 점에서 두 $t$를 각각 적용하면 첫 점의 비례상수는 $${positive}$와 $${negative}$이다. 각 비례상수를 해당 $t$에 곱하면 $(${positive})\\times ${k}=${firstY}$와 $(${negative})\\times(-${k})=${firstY}$이므로 둘째 점의 세로좌표도 맞는다. 답은 $(${u},${firstY})$와 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$\\mathrm{Q}$의 좌표를 구하고 세로좌표를 바꾼 두 점 $(${u},${b}t)$와 $(t,z)$를 정확히 나타냈다.`,
        "원래 점의 세로좌표나 바꾼 뒤의 좌표 하나를 바르게 구했다.",
        "두 점의 가로좌표와 세로좌표를 두 열로 나누어 세로좌표만 짝을 바꾸었다.",
        "가로좌표끼리도 함께 바꾸었다.",
      ),
      mark(
        `첫째 바뀐 점의 비례상수 $a=${rate}t$를 정하고 둘째 바뀐 점에 대입하여 $z=${rate}t^2$를 얻었다.`,
        "첫째 바뀐 점에서 비례상수를 구했다.",
        "두 점의 세로좌표와 가로좌표의 비가 같다는 식을 쓰고 분모를 없앴다.",
        "바뀌기 전 점의 세로좌표와 가로좌표의 비를 그대로 사용했다.",
      ),
      mark(
        `$${k}^2<${square}<${k + 1}^2$여서 세로좌표가 $${secondY}$이면 정수 $t$가 없고, $${firstY}$이면 절댓값이 $${k}$인 두 정수만 가능함을 보였다.`,
        "가능한 정수 두 개를 찾거나 다른 점을 두 연속된 제곱으로 배제했다.",
        "두 후보 각각에서 $t$가 취할 수 있는 절댓값의 범위를 좁힌 뒤 정수 값을 직접 검사했다.",
        "정수 입력이 양수라고 가정하여 음수 해를 빠뜨렸다.",
      ),
    ],
  };
}

export const crossedReadings = advanced({
  id: "reasoning-m1-phase2-crossed-readings",
  section: "정비례 관계 y=ax의 그래프",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6", "m1-02-04-c5"],
  geometryPoints: "PQ",
  title: "세로좌표를 바꾸고 한 정비례 그래프 위에 놓이는 경우",
  insight:
    "좌표를 바꾼 뒤 어느 가로좌표가 어느 세로좌표와 짝을 이루는지 다시 정한다. 두 점의 비례상수를 일치시키면 정수의 제곱 문제가 되므로, 후보를 비교하고 양쪽 부호를 빠짐없이 확인해야 한다.",
  cases: [2, 3, 4].flatMap((u) =>
    [-2, 1].flatMap((rate) =>
      [3, 4, 5, 6].flatMap((k) =>
        [1, k].map((offset) => make(u, rate, k, offset)),
      ),
    ),
  ),
  solve(content, figure) {
    const [u, first, secondU, second, b] = read(
      content,
      figure,
      /^점 \$\\mathrm\{P\}\$는 \$\((\d+),(-?\d+)\)\$와 \$\((\d+),(-?\d+)\)\$ 중 하나이고 점 \$\\mathrm\{Q\}\$는 정비례 그래프 \$y=(-?\d+)x\$ 위에 있다\. \$\\mathrm\{Q\}\$의 \$x\$좌표 \$t\$는 \$0\$이 아닌 정수이다\. 두 점의 \$x\$좌표는 그대로 두고 \$y\$좌표끼리 서로 바꾼다\. 바뀐 두 점이 한 정비례 그래프 \$y=ax\$ 위에 있도록 하는 \$\\mathrm\{P\}\$를 고르고, 그때 가능한 \$\(t,a\)\$를 모두 구하시오\. 나머지 \$\\mathrm\{P\}\$를 고를 수 없는 이유도 설명하시오\.$/,
    ).map(Number);
    if (!u || secondU !== u || !b || first === second || !first || !second)
      throw Error("두 점의 조건을 확인해야 합니다.");
    const choices = [first, second]
      .map((y) => {
        const records: string[] = [];
        // For equal ratios, |b*t|/u equals |y|/|t|. Beyond this bound
        // the first ratio exceeds |y| while the second is at most |y|.
        for (let n = 1; n <= u * Math.abs(y); n++) {
          for (const t of [n, -n]) {
            const swappedY = b * t;
            if (swappedY * t === y * u)
              records.push(`$(${t},${coefficient(swappedY, u)})$`);
          }
        }
        return { y, records };
      })
      .filter(({ records }) => records.length);
    if (choices.length !== 1 || choices[0].records.length !== 2)
      throw Error("조건에 맞는 점과 정수의 짝을 확인해야 합니다.");
    return `$(${u},${choices[0].y})$, ${choices[0].records.join(", ")}`;
  },
});
