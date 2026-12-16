import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { coefficient, factor, ratio, signed } from "../m2Depth/shared";
import { reasoningJosa } from "../reasoningJosa";

const tex = String.raw;
type Point = readonly [number, number];
type Line = readonly [number, number];
const valueAt = ([a, b]: Line, x: number) => a * x + b;
const equation = ([a, b]: Line) => `y=${coefficient(a)}x${signed(b)}`;
const answerFor = (first: Line, second: Line, xs: number[]) =>
  `두 그래프의 식은 $${equation(first)}$, $${equation(second)}$이고, 두 그래프의 점이 모두 $x$축 아래쪽에 있는 정수 $x$는 ${xs.map((x) => `$${x}$`).join(", ")}이다.`;

function prompt(points: readonly Point[]) {
  return `서로 다른 두 일차함수의 그래프를 그렸다. 몇 가지 가로 좌표에서 두 그래프의 세로 좌표 중 큰 값을 기록했다. 아래 순서쌍의 첫째 성분은 가로 좌표이고, 둘째 성분은 기록한 값이다. 기록은 ${points.map(([x, y]) => `$(${x},${y})$`).join(", ")}이다. 두 그래프의 식을 각각 구하시오. 또 같은 가로 좌표에서 두 그래프의 점이 모두 $x$축 아래쪽에 놓이는 정수 $x$를 빠짐없이 구하시오.`;
}

function make(p: number, a: number, b: number, h: number, j: number) {
  const first: Line = [-a, a * p - h];
  const second: Line = [b, -b * p - j];
  const points = [-3, -2, -1, 1, 2, 3].map((delta): Point => {
    const x = p + delta;
    return [x, Math.max(valueAt(first, x), valueAt(second, x))];
  });
  const lower = first[1] / a;
  const upper = -second[1] / b;
  const xs = range(Math.floor(lower) + 1, Math.ceil(upper) - 1);
  const answer = answerFor(first, second, xs);
  return {
    parameters: { points },
    branch:
      Number.isInteger(lower) && Number.isInteger(upper)
        ? "양쪽 경계가 정수"
        : "분수인 경계가 있음",
    content: prompt(points),
    ...response(
      answer,
      mark(
        `기록에서 처음 세 순서쌍과 마지막 세 순서쌍을 각각 살핀다. 각 묶음에서 가로 좌표는 차례로 $1$씩 늘고, 가운데 기록값은 양끝 기록값의 평균이다. 각 묶음의 가운데 기록값을 낸 그래프를 하나 고른다. 같은 간격으로 떨어진 양끝에서 이 그래프의 두 세로 좌표의 평균은 가운데 세로 좌표와 같다. 이 그래프의 양끝 세로 좌표는 각각 양끝 기록값 이하이다. 어느 하나라도 그곳의 기록값보다 작다면 두 세로 좌표의 평균은 양끝 기록값의 평균보다 작아진다. 가운데에서는 두 평균이 같으므로 양끝에서도 두 세로 좌표가 각각 기록값과 같다. 따라서 각 묶음의 세 순서쌍을 모두 지나는 그래프가 하나씩 있다.`,
        "기록의 각 세 점에서 가운데 기록값이 양끝 기록값의 평균임을 밝혔다.",
        "선택한 그래프에서 왼쪽 한 칸과 오른쪽 한 칸의 세로 변화량이 같아 양끝 중 한쪽이 낮으면 다른 쪽은 기록보다 높아진다고 설명할 수 있다.",
        "각 세 순서쌍이 일직선에 놓인다는 사실만으로 세 점이 원래 두 그래프 중 하나에서 왔다고 단정했다.",
      ),
      mark(
        ([first, second] as const)
          .map((line, i) => {
            const [[x, y], [nextX, nextY]] = points.slice(3 * i, 3 * i + 2);
            const [slope, intercept] = line;
            return tex`${i === 0 ? "처음" : "마지막"} 세 순서쌍을 지나는 그래프의 기울기는 $(${nextY}-${factor(y)})\div(${nextX}-${factor(x)})=${slope}$이다. $(${x},${y})$를 대입해 $y$절편을 구하면 $${y}-${factor(slope)}\times ${factor(x)}=${intercept}$이므로 식은 $${equation(line)}$이다.`;
          })
          .join(" ") +
          " 두 기울기가 서로 다르므로 이들은 원래의 두 그래프이며, 각 묶음의 서로 다른 두 점이 그 직선 하나를 정하므로 다른 쌍은 없다.",
        "한 묶음의 서로 다른 두 점에서 그 그래프의 기울기나 식을 올바르게 얻었다.",
        "각 묶음의 양끝 두 좌표를 사용하여 두 그래프를 각각 구할 수 있다.",
        "첫 기록과 마지막 기록을 한 직선의 두 점으로 간주했다.",
      ),
      mark(
        tex`각 그래프에서 $y=0$을 넣어 $x$절편을 찾는다. 첫째 식에서는 $${a}x=${first[1]}$이므로 $x=${ratio(first[1], a)}$이다. 기울기가 음수인 이 그래프는 그보다 오른쪽에서 $x$축 아래에 놓인다. 둘째 식에서는 $${b}x=${-second[1]}$이므로 $x=${ratio(-second[1], b)}$이다. 기울기가 양수인 이 그래프는 그보다 왼쪽에서 $x$축 아래에 놓인다. 두 조건을 합치면 $${ratio(first[1], a)}<x<${ratio(-second[1], b)}$이다.`,
        "한 그래프에서 $x$절편을 구하고 $x$축 아래쪽에 놓이는 방향을 맞게 판단했다.",
        "두 그래프의 식에 각각 $y<0$을 적용하여 부등식을 풀어도 된다.",
        "$x$축 위의 점도 아래쪽에 포함하거나 기울기의 부호에 따른 방향을 반대로 판단했다.",
      ),
      mark(
        `이 범위에서 가장 작은 정수는 $${xs[0]}$이고 가장 큰 정수는 $${xs[xs.length - 1]}$이다. 사이의 정수 ${xs.map((x) => `$${x}$`).join(", ")}는 모두 두 조건에 맞으며, 범위 밖의 정수는 한 그래프 이상이 $x$축 위에 있거나 축보다 위에 있으므로 제외한다.`,
        "정수의 한쪽 끝을 바르게 얻었거나 범위 안의 정수를 일부 맞게 제시했다.",
        "자신이 구한 두 식에서 가능한 연속 정수와 양쪽의 바로 다음 정수를 대입하고, 각 그래프의 증가·감소로 그 바깥도 제외할 수 있다.",
        "두 그래프 중 한 그래프만 $x$축 아래에 놓이는 정수도 포함했다.",
      ),
      answer,
    ),
  };
}

export const upperGraphRecord = written({
  id: "reasoning-m2-high-linear-properties-upper-graph-record",
  grade: "중2",
  section: "일차함수의 그래프의 성질",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-04-03-c3", "m2-04-02-c2"],
  title: "더 높은 점의 기록으로 두 직선과 공통 범위 찾기",
  insight:
    "같은 간격으로 얻은 세 최대 기록에서 각 직선의 한 묶음을 증명으로 분리하고, 두 절편과 방향으로 공통 범위를 정한다.",
  cases: range(0, 7).flatMap((i) => {
    const a = 2 + (i % 3);
    const b = 3 + (i % 3);
    const p = 2 + i;
    return [make(p, a, b, a, b), make(p, a, b, a + 1, b + 1 + (i % 2))];
  }),
  inspect(content) {
    const points = [...content.matchAll(/\((-?\d+),(-?\d+)\)/g)].map(
      ([, x, y]): Point => [Number(x), Number(y)],
    );
    const center = points[0]?.[0] + 3;
    requireCondition(
      points.length === 6 &&
        reasoningJosa(prompt(points)) === content &&
        points.every(([x], i) => x === center + [-3, -2, -1, 1, 2, 3][i]),
    );
    const lines = new Map<string, Line>();
    points.forEach(([x, y], i) => {
      for (const [u, v] of points.slice(i + 1)) {
        const slope = (v - y) / (u - x);
        const line: Line = [slope, y - slope * x];
        if (points.every(([px, py]) => valueAt(line, px) <= py))
          lines.set(equation(line), line);
      }
    });
    // A straight line under all observations can touch an entire collinear
    // triple or at most one of it. Two lines covering the triple force one
    // line to touch twice, so both required lines occur in the pair search.
    const [first, second] = only(
      [...lines.values()].flatMap((left) =>
        [...lines.values()]
          .filter(
            (right) =>
              left[0] < right[0] &&
              points.every(
                ([x, y]) => Math.max(valueAt(left, x), valueAt(right, x)) === y,
              ),
          )
          .map((right) => [left, right] as const),
      ),
    );
    requireCondition(
      Number.isInteger(first[0]) &&
        first[0] < 0 &&
        Number.isInteger(second[0]) &&
        second[0] > 0,
    );
    const extent = Math.max(Math.abs(first[1]), Math.abs(second[1])) + 1;
    const xs = range(-extent, extent).filter(
      (x) => valueAt(first, x) < 0 && valueAt(second, x) < 0,
    );
    requireCondition(xs.length > 0);
    return {
      answer: answerFor(first, second, xs),
      methods: [
        [
          "가운데 기록값은 양끝 기록값의 평균",
          "기록값 이하",
          "각각 기록값과 같다",
        ],
        [equation(first), equation(second), "다른 쌍은 없다"],
        [`${ratio(first[1], -first[0])}<x<${ratio(-second[1], second[0])}`],
        [`$${xs[0]}$`, `$${xs[xs.length - 1]}$`, "범위 밖의 정수"],
      ],
    };
  },
});
