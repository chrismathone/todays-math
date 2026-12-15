import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import { factor } from "./m2Depth/shared";
import type { ReasoningFamily } from "./types";

const section = "반비례 관계 y=a/x의 그래프";
const tex = String.raw;
const P = tex`\mathrm{P}`;
const Q = tex`\mathrm{Q}`;
const candidateNames = [Q, tex`\mathrm{R}`, tex`\mathrm{S}`];
type Point = { x: number; y: number };

function pointName(index: number) {
  return candidateNames[index]!;
}

function pointRecord(point: Point, index: number) {
  return `$${pointName(index)}(${point.x},${point.y})$`;
}

function surveyAnswer(index: number) {
  return `같은 반비례 그래프 위에 있는 후보는 점 $${pointName(index)}$뿐이다. 가로 좌표는 영일 수 없고, 곱의 절댓값이 같아도 부호가 다르면 같은 그래프 위에 있지 않다.`;
}

function readSurvey(content: string) {
  const [x, y, qx, qy, rx, ry, sx, sy] = read(
    content,
    /^점 \$\\mathrm\{P\}\((-?\d+),(-?\d+)\)\$가 반비례 그래프 위에 있다\. 같은 그래프 위에 있을 수 있는 점의 후보는 \$\\mathrm\{Q\}\((-?\d+),(-?\d+)\)\$, \$\\mathrm\{R\}\((-?\d+),(-?\d+)\)\$, \$\\mathrm\{S\}\((-?\d+),(-?\d+)\)\$이다\. 한 학생은 가로 좌표가 영인 후보도 가능하다고 했고, 다른 학생은 두 좌표를 곱한 값의 절댓값만 기준점과 같으면 된다고 했다\. 각 주장이 성립하지 않는 이유를 후보를 들어 설명하고, 실제로 같은 그래프 위에 있는 후보를 구하시오\.$/,
  ).map(Number);
  const a = x * y;
  requireCondition(a !== 0);
  const records = [
    { x: qx, y: qy },
    { x: rx, y: ry },
    { x: sx, y: sy },
  ];
  const products = records.map((point) => point.x * point.y);
  const axisIndex = only([0, 1, 2].filter((i) => records[i]!.x === 0));
  const oppositeIndex = only([0, 1, 2].filter((i) => products[i] === -a));
  const answerIndex = only([0, 1, 2].filter((i) => products[i] === a));
  return { a, axisIndex, oppositeIndex, answerIndex };
}

const checkSurvey: ReasoningFamily = {
  id: "reasoning-m1-basic-inverse-proportion-record-rejection",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "영과 부호 있는 곱으로 반비례 기록 판정하기",
  insight:
    "기준점에서 곱을 정한 뒤, 가로 좌표가 영인 후보와 곱의 절댓값만 일치하는 후보를 서로 다른 이유로 제외한다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((sign) => {
      const x = 2 * (1 + (i % 3));
      const y = sign * (i + 2);
      const a = x * y;
      const valid = { x: -x / 2, y: -2 * y };
      const onAxis = { x: 0, y: i + 1 };
      const opposite = { x: x, y: -y };
      const records = [valid, onAxis, opposite];
      const shift = (i + Number(sign > 0)) % 3;
      const candidates = records.map(
        (_, index) => records[(index + shift) % 3]!,
      );
      const axisIndex = candidates.indexOf(onAxis);
      const oppositeIndex = candidates.indexOf(opposite);
      const answerIndex = candidates.indexOf(valid);
      const answer = surveyAnswer(answerIndex);
      return {
        parameters: {
          x,
          y,
          axisIndex,
          oppositeIndex,
          axisHeight: onAxis.y,
        },
        branch: sign < 0 ? "기준점의 곱이 음수" : "기준점의 곱이 양수",
        content: `점 $${P}(${x},${y})$가 반비례 그래프 위에 있다. 같은 그래프 위에 있을 수 있는 점의 후보는 ${candidates.map(pointRecord).join(", ")}이다. 한 학생은 가로 좌표가 영인 후보도 가능하다고 했고, 다른 학생은 두 좌표를 곱한 값의 절댓값만 기준점과 같으면 된다고 했다. 각 주장이 성립하지 않는 이유를 후보를 들어 설명하고, 실제로 같은 그래프 위에 있는 후보를 구하시오.`,
        ...response(
          answer,
          tex`반비례 관계의 식은 $y=\frac{a}{x}\,(a\ne0,\ x\ne0)$이다. 양변에 가로 좌표를 곱하면 $xy=a$이므로 같은 그래프 위의 점은 부호까지 같은 곱을 갖는다.`,
          mark(
            tex`기준점 $${P}$의 좌표를 곱하면 $a=${x}\times${factor(y)}=${a}$이다. 점 $${pointName(axisIndex)}$의 가로 좌표는 $x=0$이므로 분모가 영이 되어 이 식의 그래프 위에 있을 수 없다.`,
            "기준점의 두 좌표를 곱해 비례상수를 구하거나, 분모가 영인 후보를 찾아 제외했다.",
            "한 좌표가 영이면 곱이 영이 되어 기준점의 곱과 다름을 설명해도 된다.",
            "가로 좌표가 영일 때도 나눗셈이 성립한다고 했다.",
          ),
          mark(
            tex`점 $${pointName(oppositeIndex)}$에서 두 좌표의 곱은 $${opposite.x}\times${factor(opposite.y)}=${-a}$이다. 기준점의 곱과 절댓값은 같지만 부호가 달라 제외된다. 점 $${pointName(answerIndex)}$에서 두 좌표의 곱은 $${factor(valid.x)}\times${factor(valid.y)}=${a}$이고 가로 좌표도 영이 아니므로 같은 그래프 위에 있다.`,
            "후보 하나의 곱을 부호까지 바르게 구하고 기준점의 곱과 비교했다.",
            "기준점에서 구한 반비례식에 가로 좌표를 넣고 세로 좌표가 일치하는지 확인해도 된다.",
            "두 좌표의 곱에서 부호를 없애고 절댓값만 비교했다.",
          ),
          tex`반비례식에 점 $${pointName(answerIndex)}$의 가로 좌표를 넣어도 $\frac{${a}}{${valid.x}}=${valid.y}$로 세로 좌표와 일치한다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    return surveyAnswer(readSurvey(content).answerIndex);
  },
  methodEvidence(content) {
    const { a, axisIndex, oppositeIndex, answerIndex } = readSurvey(content);
    return [
      [`=${a}$`, pointName(axisIndex), "x=0"],
      [pointName(oppositeIndex), `=${-a}$`, pointName(answerIndex), `=${a}$`],
    ];
  },
};

function describeInterval(low: number, lowClosed: boolean, high: number) {
  return lowClosed ? tex`${low}\le x<${high}` : tex`${low}<x\le${high}`;
}

function inInterval(x: number, low: number, lowClosed: boolean, high: number) {
  return lowClosed ? low <= x && x < high : low < x && x <= high;
}

function windowAnswer(x: number, y: number) {
  return `점 $${Q}$의 좌표는 $(${x},${y})$이다.`;
}

function readWindow(content: string) {
  const [x, y, lowY, highY, low, lowSymbol, highSymbol, high] = read(
    content,
    /^점 \$\\mathrm\{P\}\((-?\d+),(-?\d+)\)\$가 반비례 그래프 위에 있다\. 같은 그래프 위의 점 \$\\mathrm\{Q\}\$의 세로 좌표 후보는 \$(\d+)\$, \$(\d+)\$이며, 가로 좌표의 범위는 \$(-?\d+)(<|\\le )x(<|\\le)(-?\d+)\$이다\. 두 세로 좌표 후보에 해당하는 가로 좌표를 각각 구하고, 범위의 끝값이 포함되는지 확인하여 점 \$\\mathrm\{Q\}\$의 좌표를 구하시오\.$/,
  );
  const [px, py, first, second, left, right] = [
    x,
    y,
    lowY,
    highY,
    low,
    high,
  ].map(Number);
  const a = px * py;
  const lowClosed = lowSymbol === "\\le ";
  requireCondition(
    a !== 0 &&
      first > 0 &&
      first < second &&
      left < right &&
      lowClosed !== (highSymbol === "\\le"),
  );
  const firstX = a / first;
  const secondX = a / second;
  requireCondition(Number.isInteger(firstX) && Number.isInteger(secondX));
  const chosen = only(
    [
      { x: firstX, y: first },
      { x: secondX, y: second },
    ].filter((point) => inInterval(point.x, left, lowClosed, right)),
  );
  return { a, firstX, secondX, chosen };
}

const selectInWindow: ReasoningFamily = {
  id: "reasoning-m1-basic-inverse-proportion-ordinate-window",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "세로 좌표 후보와 가로 범위로 점 고르기",
  insight:
    "기준점에서 일정한 곱을 구하고 두 세로 좌표에 해당하는 가로 좌표를 각각 복원한다. 끝값을 포함하는 쪽을 확인하여 가능한 점 하나를 고른다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((sign) => {
      const first = 2 + (i % 3);
      const second = first + 1;
      const scale = 1 + Math.floor((i - 1) / 3);
      const a = sign * scale * first * second;
      const px = scale * first * second;
      const py = sign;
      const firstX = a / first;
      const secondX = a / second;
      const low = Math.min(firstX, secondX);
      const high = Math.max(firstX, secondX);
      const lowClosed = i % 2 === 0;
      const chosenX = lowClosed ? low : high;
      const excludedX = lowClosed ? high : low;
      const chosenY = chosenX === firstX ? first : second;
      const interval = describeInterval(low, lowClosed, high);
      const answer = windowAnswer(chosenX, chosenY);
      return {
        parameters: { px, py, first, second, low, high, lowClosed },
        branch: lowClosed ? "왼쪽 끝값을 포함" : "오른쪽 끝값을 포함",
        content: `점 $${P}(${px},${py})$가 반비례 그래프 위에 있다. 같은 그래프 위의 점 $${Q}$의 세로 좌표 후보는 $${first}$, $${second}$이며, 가로 좌표의 범위는 $${interval}$이다. 두 세로 좌표 후보에 해당하는 가로 좌표를 각각 구하고, 범위의 끝값이 포함되는지 확인하여 점 $${Q}$의 좌표를 구하시오.`,
        ...response(
          answer,
          tex`반비례 관계의 식은 $y=\frac{a}{x}\,(a\ne0,\ x\ne0)$이다. 같은 그래프 위에서는 두 좌표의 곱이 $a$로 일정하다.`,
          mark(
            tex`점 $${P}$에서 $a=${px}\times${factor(py)}=${a}$이다. 세로 좌표가 $${first}$일 때 가로 좌표는 $${factor(a)}\div${first}=${firstX}$이고, 세로 좌표가 $${second}$일 때는 $${factor(a)}\div${second}=${secondX}$이다.`,
            "기준점의 곱을 구하거나 두 후보 중 하나의 가로 좌표를 바르게 구했다.",
            "일정한 곱이 되도록 두 세로 좌표에 각각 대응하는 인수를 찾아도 된다.",
            "가로 좌표와 세로 좌표를 더하거나 비례상수를 세로 좌표에 곱했다.",
          ),
          mark(
            tex`가로 좌표의 범위가 $${interval}$이므로 ${lowClosed ? "왼쪽" : "오른쪽"} 끝값 $${chosenX}$는 포함하고, 다른 끝값 $${excludedX}$는 포함하지 않는다. 따라서 가능한 가로 좌표는 $x=${chosenX}$이고, 이에 대응하는 세로 좌표는 $y=${chosenY}$이다.`,
            "두 가로 좌표 후보 중 하나에 대해 범위에 포함되는지 바르게 판단했다.",
            "두 후보를 주어진 부등식에 각각 대입해 판단해도 된다.",
            "미만이나 초과로 표시된 쪽의 끝값까지 포함했다.",
          ),
          tex`고른 점의 가로 좌표는 영이 아니고 $${factor(chosenX)}\times${chosenY}=${a}$이므로 같은 반비례 그래프 위에 있다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { chosen } = readWindow(content);
    return windowAnswer(chosen.x, chosen.y);
  },
  methodEvidence(content) {
    const { a, firstX, secondX, chosen } = readWindow(content);
    return [
      [`=${a}$`, `=${firstX}$`, `=${secondX}$`],
      [`x=${chosen.x}`, `y=${chosen.y}`],
    ];
  },
};

export const m1BasicInverseProportionGraph = [checkSurvey, selectInWindow];
