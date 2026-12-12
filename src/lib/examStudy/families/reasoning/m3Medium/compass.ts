import type { ReasoningCase } from "../types";
import { mark, medium, operand, read, root } from "./shared";

const drawings = [
  [-3, 4, true, "정사각형", [17]],
  [5, 3, true, "정사각형", [26]],
  [-1, -4, false, "정사각형", [10]],
  [3, 8, false, "정사각형", [7]],
  [-6, -2, true, "직사각형", [2, 5]],
  [4, -4, true, "직사각형", [2, 3]],
  [-3, 2, false, "직사각형", [3, 5]],
  [2, -5, false, "직사각형", [1, 4]],
  [-2, 1, true, "직각삼각형", [5, 2]],
  [6, 4, true, "직각삼각형", [7, 4]],
  [-4, -1, false, "직각삼각형", [6, 1]],
  [7, 2, false, "직각삼각형", [6, 5]],
] as const;

function make([
  a,
  b,
  near,
  shape,
  lengths,
]: (typeof drawings)[number]): ReasoningCase {
  const [m, n = 0] = lengths;
  const square = shape === "정사각형";
  const diagonal = shape === "직사각형";
  const shapeText = square
    ? `넓이가 $${m}$인 정사각형의 한 변`
    : diagonal
      ? `가로와 세로가 각각 $${m}$, $${n}$인 직사각형의 대각선`
      : `빗변과 다른 한 변의 길이가 각각 $${m}$, $${n}$인 직각삼각형의 나머지 한 변`;
  const area = square ? m : diagonal ? m * m + n * n : m * m - n * n;
  const findRadius = square
    ? `정사각형의 넓이는 한 변의 길이를 제곱한 값이므로 $r^2=${area}$이다.`
    : diagonal
      ? `직사각형을 대각선으로 나누면 각 직각삼각형에서 대각선이 빗변이 된다. 피타고라스 정리에 따라 $r^2=${m}^2+${n}^2=${m * m}+${n * n}=${area}$이다.`
      : `피타고라스 정리에 따라 $r^2+${n}^2=${m}^2$이다. 따라서 $r^2=${m * m}-${n * n}=${area}$이다.`;
  const radical = root(area);
  const right = a < b === near;
  const p = `${a}${right ? "+" : "-"}${radical}`;
  const order = near ? "가까운" : "먼";
  const floor = Math.floor(Math.sqrt(area));
  const low = right ? a + floor : a - floor - 1;
  const first = b <= low ? b + 1 : low + 1;
  const last = b <= low ? low : b - 1;
  const count = last - first + 1;
  const answer = `$p=${p}$이고 정수는 $${count}$개`;
  const direction = right ? "오른쪽" : "왼쪽";

  const between =
    first === last
      ? `두 점 사이에는 정수 $${first}$만 있다.`
      : `두 점 사이의 가장 작은 정수는 $${first}$이고 가장 큰 정수는 $${last}$이다. 따라서 개수는 $${last}-${operand(first)}+1=${count}$이다.`;
  return {
    parameters: { a, b, near, shape, lengths },
    branch: square
      ? "넓이에서 변의 길이 찾기"
      : diagonal
        ? "두 변에서 빗변 찾기"
        : "빗변에서 다른 변 찾기",
    content: `수직선 위의 두 점 $\\mathrm{A}$, $\\mathrm{B}$가 나타내는 수는 각각 $${a}$, $${b}$이다. 점 $\\mathrm{A}$를 중심으로 하고 ${shapeText}의 길이를 반지름으로 하는 원을 그린다. 원과 수직선이 만나는 두 점 중 점 $\\mathrm{B}$에서 더 ${order} 점을 $\\mathrm{P}$라 한다. 점 $\\mathrm{P}$가 나타내는 수 $p$와 두 점 $\\mathrm{B}$, $\\mathrm{P}$ 사이에 있는 정수의 개수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `원의 중심이 수직선 위에 있으므로 두 교점은 중심에서 양쪽으로 반지름만큼 떨어져 있다. 그 거리를 $r$이라 하면 $\\overline{\\mathrm{AP}}=r$이다.`,
      `${findRadius} 길이는 양수이므로 $r=${radical}$이다. 두 교점이 나타내는 수는 왼쪽부터 $${a}-${radical}$, $${a}+${radical}$이다.`,
      `점 $\\mathrm{B}$는 점 $\\mathrm{A}$의 ${a < b ? "오른쪽" : "왼쪽"}에 있다. $\\overline{\\mathrm{AB}}=${Math.max(a, b)}-${operand(Math.min(a, b))}=${Math.abs(a - b)}$이다. 점 $\\mathrm{B}$에서 중심의 반대편 교점까지의 거리는 $${Math.abs(a - b)}+r$이고 같은 쪽 교점까지는 $|${Math.abs(a - b)}-r|$이다.`,
      `두 양수의 합은 차의 절댓값보다 크다. 따라서 기준점에서 더 ${order} 점 $\\mathrm{P}$는 중심의 ${direction}에 있으므로 $p=${p}$이다.`,
      `$${floor}^2=${floor ** 2}$, $${floor + 1}^2=${(floor + 1) ** 2}$이고 $${floor ** 2}<${area}<${(floor + 1) ** 2}$이므로 $${floor}<r<${floor + 1}$이다. ${right ? `각 수에 $${a}$를 더하면` : `$${a}$에서 각각 빼면 순서가 바뀌므로`} $${low}<p<${low + 1}$이다.`,
      `점 $\\mathrm{B}$가 나타내는 수 $${b}$는 끝이므로 세지 않는다. ${between}`,
      `실제로 $p-${operand(a)}=${right ? "" : "-"}${radical}$이므로 중심에서의 거리와 방향이 모두 맞는다. $${first - 1}$과 $${last + 1}$은 각각 끝점이거나 두 점 사이를 벗어난다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${shape}에서 $r^2=${area}$를 얻고 길이의 부호를 정한다.`,
        square
          ? "넓이를 한 변의 길이의 제곱으로 나타낸다."
          : "직각삼각형의 빗변이 어느 것인지 구별한다.",
        square
          ? `한 변의 길이가 $${radical}$이면 넓이가 $${m}$임을 확인한다.`
          : `세 길이의 제곱으로 피타고라스 정리가 성립함을 역으로 보인다.`,
        square
          ? "주어진 넓이를 대각선 길이의 제곱으로 본다."
          : diagonal
            ? "두 변의 제곱을 뺀다."
            : "빗변과 다른 변의 제곱을 더한다.",
      ),
      mark(
        `두 교점까지의 거리를 비교하여 중심의 ${direction} 교점을 고른다.`,
        `$${a}-r$, $${a}+r$ 두 수를 구한다.`,
        `중심을 두 교점의 중점으로 보고 $\\mathrm{B}$가 어느 쪽에 있는지 비교한다.`,
        `더 ${order} 점을 고를 때 중심을 원점으로 잘못 본다.`,
      ),
      mark(
        `$${low}<p<${low + 1}$을 보이고 양 끝을 뺀 정수 $${count}$개를 확인한다.`,
        `$${floor}<r<${floor + 1}$을 구한다.`,
        `$${b}$에서 한 칸씩 이동하며 중심까지의 거리를 반지름과 비교한다.`,
        `끝점에 해당하는 정수 $${b}$도 포함한다.`,
      ),
    ],
  };
}

export const compass = medium({
  id: "reasoning-m3-compass",
  section: "무리수와 실수",
  geometryPoints: "ABP",
  title: "수직선에서 교점과 기준점 사이의 정수 세기",
  insight:
    "도형에서 얻은 길이를 수직선 위에 옮기고, 기준점에 대한 두 교점의 위치를 비교한 뒤 무리수가 끼어 있는 한 칸을 찾아야 한다.",
  cases: drawings.map(make),
  solve(content, figure) {
    const [center, reference, description, choice] = read(
      content,
      figure,
      /^수직선 위의 두 점 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$가 나타내는 수는 각각 \$(-?[1-9]\d?|0)\$, \$(-?[1-9]\d?|0)\$이다\. 점 \$\\mathrm\{A\}\$를 중심으로 하고 (.+)의 길이를 반지름으로 하는 원을 그린다\. 원과 수직선이 만나는 두 점 중 점 \$\\mathrm\{B\}\$에서 더 (가까운|먼) 점을 \$\\mathrm\{P\}\$라 한다\. 점 \$\\mathrm\{P\}\$가 나타내는 수 \$p\$와 두 점 \$\\mathrm\{B\}\$, \$\\mathrm\{P\}\$ 사이에 있는 정수의 개수를 구하고 그 이유를 설명하시오\.$/,
    );
    const square = /^넓이가 \$([1-9]\d?)\$인 정사각형의 한 변$/.exec(
      description,
    );
    const rectangle =
      /^가로와 세로가 각각 \$([1-9]\d?)\$, \$([1-9]\d?)\$인 직사각형의 대각선$/.exec(
        description,
      );
    const triangle =
      /^빗변과 다른 한 변의 길이가 각각 \$([1-9]\d?)\$, \$([1-9]\d?)\$인 직각삼각형의 나머지 한 변$/.exec(
        description,
      );
    let radius: number;
    if (square) radius = Math.sqrt(+square[1]);
    else if (rectangle) radius = Math.hypot(+rectangle[1], +rectangle[2]);
    else if (triangle)
      radius = Math.sqrt(
        (+triangle[1] - Number(triangle[2])) *
          (+triangle[1] + Number(triangle[2])),
      );
    else throw Error("길이를 정할 수 없습니다.");
    const a = Number(center),
      b = Number(reference);
    const n = Math.round(radius * radius);
    if (a === b || !(radius > 0) || Number.isInteger(Math.sqrt(n)))
      throw Error("두 점과 무리수인 반지름이 필요합니다.");
    // Compare actual distances and count integers strictly between the points.
    const points = [a - radius, a + radius].sort(
      (x, y) => Math.abs(x - b) - Math.abs(y - b),
    );
    const p = points[choice === "가까운" ? 0 : 1];
    let count = 0;
    for (let k = Math.ceil(Math.min(b, p)); k < Math.max(b, p); k++) {
      if (k !== b) count++;
    }
    return `$p=${a}${p < a ? "-" : "+"}\\sqrt{${n}}$이고 정수는 $${count}$개`;
  },
});
