import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { factor, ratio, signed } from "../m2Depth/shared";

const tex = String.raw;
const section = "일차함수의 그래프와 연립방정식의 해";
const answerFor = (low: number, high: number) =>
  `가능한 값은 $t=${low}$ 및 $t=${high}$이다. $t=${low}$에서는 둘째 직선과의 교점이 왼쪽이고, $t=${high}$에서는 첫째 직선과의 교점이 왼쪽이다.`;

function make(i: number, above: boolean) {
  const a = 2 + (i % 3);
  const b = a + 1 + (i % 2);
  const x = 2 + (i % 5);
  const y = i - 5;
  const c = a * x + y;
  const d = b * x - y;
  const height = 2 + Math.floor(i / 4) + Number(above);
  const r = y + (above ? height : -height);
  const scale = i % 2 ? 3 : 2;
  const low = y - scale * height;
  const high = y + scale * height;
  const delta = `t${signed(-y)}`;
  const width = ratio(a + b, a * b);
  const refWidth = ratio((a + b) * height, a * b);
  const refArea = ratio((a + b) * height * height, 2 * a * b);
  const answer = answerFor(low, high);
  return {
    parameters: { a, b, c, d, r, multiplier: scale * scale },
    branch: above ? "기준 가로선이 교점 위" : "기준 가로선이 교점 아래",
    content: `첫째 직선 $${a}x+y=${c}$, 둘째 직선 $${b}x-y=${d}$가 있다. 가로선 $y=${r}$과 이 두 직선이 둘러싸는 삼각형을 기준으로 삼는다. 가로선 $y=t$와 이 두 직선이 둘러싸는 삼각형의 넓이가 기준 삼각형 넓이의 $${scale * scale}$배가 되도록 하는 실수 $t$를 모두 구하시오. 각각의 $t$에서 가로선이 둘째 직선과 만나는 점과 첫째 직선과 만나는 점 중 어느 점이 왼쪽에 있는지도 설명하시오.`,
    ...response(
      answer,
      mark(
        tex`두 직선의 식을 연립하여 변끼리 더하면 $${a + b}x=${c}+${d}=${c + d}$이다. 따라서 $x=${x}$이고 첫째 식에 대입하면 $y=${c}-${a}\times${x}=${y}$이다. 두 직선의 교점은 $(${x},${y})$이고, 두 삼각형에서 이 점이 가로 밑변과 마주 보는 꼭짓점이다.`,
        "두 직선을 연립해 교점의 한 좌표를 구했다.",
        "각 식을 $y$에 관해 정리해 같은 좌표를 구할 수 있다.",
        "두 직선의 절편 중 하나를 교점으로 보았다.",
      ),
      mark(
        tex`$y=t$를 두 식에 각각 넣으면 교점들의 가로 좌표는 첫째가 $\frac{${c}-t}{${a}}$, 둘째가 $\frac{${d}+t}{${b}}$이다. 둘째에서 첫째를 빼면 $${width}(${delta})$이다. 따라서 밑변 길이는 $${width}|${delta}|$이고, 꼭짓점의 세로 좌표에서 가로선까지의 높이는 $|${delta}|$이다.`,
        "가로선과 두 직선이 만나는 점들의 가로 좌표를 구했다.",
        "꼭짓점에서 세로로 한 단위 움직일 때 두 가로 좌표가 얼마나 변하는지 계산해도 된다.",
        "가로 좌표의 차를 부호에 상관없이 그대로 밑변 길이로 썼다.",
      ),
      mark(
        tex`기준 가로선 $y=${r}$에서 높이는 $|${r}-${factor(y)}|=${height}$이고 밑변은 $${refWidth}$이다. 넓이는 $\frac{1}{2}\times ${refWidth}\times ${height}=${refArea}$이다. 밑변과 높이가 모두 높이의 변화와 같은 비율로 변하므로, 새 높이가 기준 높이의 $${scale}$배이면 넓이가 $${scale * scale}$배이다. 이보다 작은 높이에서는 밑변과 높이가 모두 작아 넓이도 작고, 큰 높이에서는 모두 커 넓이도 크다.`,
        "기준 삼각형의 밑변과 높이를 구했거나 두 길이가 같은 비율로 변함을 보였다.",
        "넓이를 높이의 제곱에 일정한 수를 곱한 식으로 나타내어 비교할 수 있다.",
        "넓이가 몇 배가 되려면 높이가 같은 배수여야 한다고 판단했다.",
      ),
      `가로선이 꼭짓점을 지나는 $t=${y}$에서는 밑변의 두 끝점이 겹치므로 삼각형이 생기지 않는다. 양의 높이가 정해지면 그 높이를 만드는 가로선은 꼭짓점 위와 아래에 한 개씩 있다.`,
      mark(
        tex`새 높이는 $${scale}\times${height}=${scale * height}$이다. 따라서 두 가로선은 꼭짓점보다 $${scale * height}$만큼 아래 또는 위에 있다. 아래에서는 둘째 가로 좌표에서 첫째를 뺀 값이 음수이고, 위에서는 양수이다. ${answer}`,
        "필요한 높이를 이용해 두 위치를 구했지만 가로 좌표의 순서를 설명하지 못했거나 위치를 한 곳만 구했다.",
        "두 $t$를 교점 좌표의 식에 각각 대입해 왼쪽 교점을 밝힐 수 있다.",
        "가로선이 꼭짓점 위에 있을 때만 삼각형이 생긴다고 판단했다.",
      ),
    ),
  };
}

export const horizontalTriangleArea = written({
  id: "reasoning-m2-high-graph-system-horizontal-triangle-area",
  grade: "중2",
  section,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-04-08-c6"],
  title: "삼각형 넓이의 배수에서 두 가로선의 위치 찾기",
  insight:
    "세 교점을 연립해 가로 밑변과 높이가 함께 변함을 밝히고, 넓이 배수에서 거리를 역산해 꼭짓점 양쪽의 위치와 교점 순서를 판정한다.",
  cases: range(0, 11).flatMap((i) => [make(i, false), make(i, true)]),
  inspect(content) {
    const [a, c, b, d, r, multiplier] = read(
      content,
      /^첫째 직선 \$([2-4])x\+y=(-?\d{1,2})\$, 둘째 직선 \$([3-6])x-y=(-?\d{1,2})\$(?:이|가) 있다\. 가로선 \$y=(-?\d{1,2})\$(?:과|와) 이 두 직선이 둘러싸는 삼각형을 기준으로 삼는다\. 가로선 \$y=t\$와 이 두 직선이 둘러싸는 삼각형의 넓이가 기준 삼각형 넓이의 \$([49])\$배가 되도록 하는 실수 \$t\$를 모두 구하시오\. 각각의 \$t\$에서 가로선이 둘째 직선과 만나는 점과 첫째 직선과 만나는 점 중 어느 점이 왼쪽에 있는지도 설명하시오\.$/,
    ).map(Number);
    const x = (c + d) / (a + b);
    const y = b * x - d;
    const height = Math.abs(r - y);
    requireCondition(
      Number.isInteger(x) &&
        x >= 2 &&
        x <= 6 &&
        Number.isInteger(y) &&
        y >= -5 &&
        y <= 6 &&
        height >= 2 &&
        height <= 5 &&
        a < b,
    );
    // Measure the signed horizontal gap by scaling both coordinates by a*b.
    const gap = (t: number) => a * (d + t) - b * (c - t);
    const scaledArea = (t: number) => Math.abs(gap(t) * (t - y));
    const target = scaledArea(r) * multiplier;
    // At distance 4*height both base and height are four times the original,
    // so larger distances cannot work. Each side is strictly monotone, and a
    // verified integer candidate on each side exhausts the real solutions.
    const hits = range(y - 4 * height, y + 4 * height).filter(
      (t) => scaledArea(t) === target,
    );
    requireCondition(hits.length === 2 && gap(hits[0]) < 0 && gap(hits[1]) > 0);
    return {
      answer: answerFor(hits[0], hits[1]),
      methods: [
        [`(${x},${y})`],
        [`${ratio(gap(y + 1), a * b)}(t${signed(-y)})`],
        [`=${ratio(scaledArea(r), 2 * a * b)}`, `=${height}`],
        [`=${y - hits[0]}`, answerFor(hits[0], hits[1])],
      ],
    };
  },
});
