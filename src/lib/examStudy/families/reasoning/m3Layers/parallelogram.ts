import type { ReasoningCase } from "../types";
import { layer, mark, prompt, ratio, sequence, triangles } from "./shared";

const question = prompt(
  "평행사변형의 둘레는 $#$이고 넓이는 $#$이다. 두 대각선의 교점에서 이웃한 두 변이 놓인 직선까지의 거리의 합은 $#$이다. 이웃한 두 변의 길이를 구하고 이 평행사변형이 마름모인지, 직사각형인지 각각 판단하여 그 이유를 설명하시오.",
);
const shapes = [
  [4, 10, 1, 1],
  [7, 9, 1, 1],
  [10, 24, 1, 1],
  [16, 26, 1, 1],
  [6, 6, 1, 2],
  [9, 9, 2, 3],
  [10, 10, 3, 5],
  [14, 14, 5, 7],
  [8, 16, 3, 4],
  [6, 10, 1, 2],
  [5, 15, 4, 5],
  [9, 12, 2, 3],
] as const;
function describe(a: number, b: number, rectangle: boolean) {
  return `이웃한 두 변의 길이는 $${a}$, $${b}$이고 ${rectangle ? "직사각형이지만 마름모는 아니다" : a === b ? "마름모이지만 직사각형은 아니다" : "마름모도 직사각형도 아니다"}.`;
}
function make([a, b, p, q]: (typeof shapes)[number]): ReasoningCase {
  const sum = a + b,
    perimeter = 2 * sum,
    area = (a * b * p) / q,
    distance = (sum * p) / q,
    sine = ratio(p, q);
  const equal = a === b,
    right = p === q;
  const answer = describe(a, b, right);
  if (
    !Number.isInteger(area) ||
    !Number.isInteger(distance / 2) ||
    (equal && right)
  )
    throw Error("거리의 합과 넓이 재확인");
  return {
    parameters: { perimeter, area, distance: distance / 2 },
    content: question.print(perimeter, area, distance / 2),
    answer,
    branch: equal
      ? "변의 길이가 같음"
      : right
        ? "두 변이 수직"
        : "두 조건 모두 불성립",
    steps: [
      `이웃한 두 변의 길이를 작은 것부터 $a,b$라 한다. 대변의 길이가 각각 같으므로 $2(a+b)=${perimeter}$이고 $a+b=${perimeter}\\div 2=${sum}$이다.`,
      `두 대각선은 서로를 이등분한다. 따라서 교점을 중심으로 $180^{\\circ}$ 돌리면 대변이 포개져 교점에서 마주 보는 두 직선까지의 거리가 같다. 둘을 더하면 그 대변을 밑변으로 한 높이이므로 두 높이의 합은 $2\\times ${distance / 2}=${distance}$이다.`,
      "이웃한 두 내각의 합이 $180^{\\circ}$이므로 그중 크지 않은 각을 $x$라 하면 $0^{\\circ}<x\\le 90^{\\circ}$이다. 길이가 $a$인 변을 밑변으로 하면 길이가 $b$인 변에서 높이 $b\\sin x$를 얻는다. 밑변을 바꾸면 높이는 $a\\sin x$이다.",
      `따라서 $(a+b)\\sin x=${distance}$에서 $\\sin x=\\frac{${distance}}{${sum}}=${sine}$이다. ${right ? "예각에 마주 보는 변은 빗변만큼 길 수 없으므로 $x=90^{\\circ}$이다." : "이 값이 $1$보다 작으므로 $x$는 예각이다."}`,
      `밑변과 높이를 곱하면 $ab\\sin x=${area}$이므로 $ab=${area}\\div ${sine}=${a * b}$이다. 합과 곱으로 두 길이의 차를 알 수 있다. $(b-a)^2=(a+b)^2-4ab$이므로 $(b-a)^2=${sum}^2-4\\times ${a * b}$이다.`,
      `$${sum * sum}-${4 * a * b}=${(b - a) ** 2}$이고 $b\\ge a$이므로 $b-a=${b - a}$이다. 따라서 $a=(${sum}-${b - a})\\div 2=${a}$, $b=(${sum}+${b - a})\\div 2=${b}$이다.`,
      right
        ? `실제로 길이 $${a}$, $${b}$인 변을 직각으로 이어 직사각형을 만들면 두 높이는 $${b}$, $${a}$이다.`
        : `실제로 빗변이 $${q}$이고 한 직각변이 $${p}$인 직각삼각형은 $0<${p}<${q}$이므로 그릴 수 있다. 그 직각변과 마주 보는 예각을 끼인각으로 두 변을 이어 평행사변형을 만들면 두 높이는 $${b}\\times ${sine}=${ratio(b * p, q)}$, $${a}\\times ${sine}=${ratio(a * p, q)}$이다.`,
      `두 높이의 합은 $${ratio(b * p, q)}+${ratio(a * p, q)}=${distance}$이고 넓이는 $${a}\\times ${ratio(b * p, q)}=${area}$이다. 교점에서 잰 두 거리의 합은 $${distance}\\div 2=${distance / 2}$이고 둘레도 $2(${a}+${b})=${perimeter}$이다.`,
      `${equal ? "대변까지 네 변의 길이가 모두 같다." : "이웃한 변의 길이가 달라 네 변의 길이가 같을 수 없다."} ${right ? "한 내각이 직각이면 나머지 세 내각도 모두 직각이다." : "예각인 내각이 있으므로 네 내각이 모두 직각일 수 없다."} 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `대변 사이의 두 높이의 합을 $${sum}\\sin x=${distance}$로 나타냈다.`,
        `둘레에서 두 길이의 합 $${sum}$을 구했다.`,
        "대각선 중점에서 대변까지 거리가 각각 높이의 절반임을 닮음으로 보였다.",
        "교점에서 이웃한 두 직선까지의 거리가 항상 같다고 보았다.",
      ),
      mark(
        `넓이로 곱 $${a * b}$을 구하고 두 길이의 차가 $${b - a}$임을 보였다.`,
        `넓이를 $ab\\sin x$로 썼다.`,
        `$a(${sum}-a)=${a * b}$을 인수분해하여 이웃한 변의 길이를 복원했다.`,
        "평행사변형의 넓이를 언제나 이웃한 두 변의 곱으로 계산했다.",
      ),
      mark(
        `두 길이의 대소와 $\\sin x=${sine}$에서 두 도형의 조건을 각각 확인했다.`,
        "변의 길이로 마름모인지만 판단했다.",
        right
          ? "두 높이가 각각 이웃한 변과 같아 수직임을 밝혔다."
          : "이웃한 두 변의 곱보다 넓이가 작아 끼인각이 직각일 수 없음을 밝혔다.",
        equal
          ? "마름모의 대각선이 수직이므로 이웃한 변도 수직이라 보았다."
          : "마주 보는 두 변이 같다는 사실만으로 마름모라고 단정했다.",
      ),
    ],
  };
}

export const parallelogram = layer({
  id: "reasoning-m3-layers-parallelogram",
  section: triangles,
  difficulty: "심화중",
  title: "평행사변형의 두 변과 두 거리",
  insight:
    "대각선의 교점에서 잰 두 거리를 두 높이로 연결해 끼인각과 두 변의 길이를 따로 복원해야 한다.",
  cases: shapes.map(make),
  solve(text, figure) {
    const [perimeter, area, distance] = question.read(text, figure);
    // With a+b fixed, ab increases strictly as the smaller side approaches
    // half that sum. Finding one exact pair suffices even for real lengths.
    for (const a of sequence(1, Math.floor(perimeter / 4))) {
      const b = perimeter / 2 - a;
      if (
        area * (a + b) === 2 * distance * a * b &&
        area <= a * b &&
        !(area === a * b && a === b)
      )
        return describe(a, b, area === a * b);
    }
    throw Error("평행사변형의 두 높이를 확인할 수 없습니다.");
  },
});
