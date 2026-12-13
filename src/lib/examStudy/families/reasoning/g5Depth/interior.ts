import type { ReasoningCase } from "../types";
import { fifth, pairs, read, requireList, mark } from "./common";
const facts = [
  [8, 4, 6, 12],
  [9, 6, 12, 18],
  [12, 4, 8, 18],
  [12, 6, 9, 30],
  [16, 4, 10, 24],
  [12, 8, 12, 42],
  [15, 6, 15, 33],
  [20, 4, 10, 32],
  [12, 9, 24, 36],
  [20, 5, 20, 35],
  [18, 6, 18, 39],
  [16, 8, 24, 44],
];
function make([w, h, a, b]: number[]): ReasoningCase {
  const aUsesWidth = (2 * a) % w === 0 && (2 * b) % h === 0;
  const across = aUsesWidth ? a : b,
    side = aUsesWidth ? b : a;
  const x = (2 * side) / h,
    y = (2 * across) / w;
  const xs = [x, w - x].sort((p, q) => p - q),
    ys = [y, h - y].sort((p, q) => p - q);
  const wrongBase = (2 * side) % w ? w : h;
  const wrongArea = wrongBase === w ? side : across;
  const answer = pairs(xs.flatMap((i) => ys.map((j) => [i, j])));
  const half = (w * h) / 2;
  if (
    half === a + b ||
    a === b ||
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    (2 * wrongArea) % wrongBase === 0
  )
    throw Error("위치가 구별되지 않습니다.");
  return {
    parameters: { w, h, a, b },
    branch: aUsesWidth ? "first-horizontal" : "first-vertical",
    content: `가로 $${w}$ cm, 세로 $${h}$ cm인 직사각형 모눈종이가 있다. 한 칸은 한 변이 $1$ cm인 정사각형이다. 테두리가 아닌 모눈의 한 꼭짓점에서 직사각형의 네 꼭짓점까지 선분을 그어 삼각형 네 개로 나누었다.\n\n이 중 두 삼각형의 넓이가 각각 $${a}$ cm², $${b}$ cm²이다. 선분을 그은 점에서 왼쪽 변까지의 거리와 아래쪽 변까지의 거리를 cm 단위로 차례로 짝지어 모두 구하고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `직사각형의 위쪽 변과 아래쪽 변을 각각 밑변으로 놓은 두 삼각형은 밑변의 길이가 모두 $${w}$ cm이다. 두 높이를 합하면 직사각형의 세로인 $${h}$ cm이다.`,
      `따라서 두 삼각형 넓이의 합은 $${w}\\times ${h}\\div 2=${half}$ (cm²)이다. 왼쪽 변과 오른쪽 변을 밑변으로 해도 두 높이의 합이 $${w}$ cm이므로 넓이의 합은 역시 $${half}$ cm²이다.`,
      `주어진 두 넓이의 합은 $${a}+${b}=${a + b}$ (cm²)로 $${half}$ cm²와 다르다. 따라서 한 삼각형은 가로인 변을, 다른 삼각형은 세로인 변을 밑변으로 한다.`,
      `삼각형의 넓이를 두 배 하면 밑변의 길이와 높이의 곱이다. 모눈의 꼭짓점에서 테두리까지의 거리는 자연수이므로 넓이의 두 배가 밑변의 길이로 나누어떨어져야 한다.`,
      `넓이가 $${wrongArea}$ cm²인 삼각형에서 $${2 * wrongArea}=${wrongBase}\\times ${Math.floor((2 * wrongArea) / wrongBase)}+${(2 * wrongArea) % wrongBase}$이므로 밑변이 $${wrongBase}$ cm일 수 없다. 따라서 밑변이 $${w}$ cm인 삼각형의 넓이가 $${across}$ cm²이고, 밑변이 $${h}$ cm인 삼각형의 넓이가 $${side}$ cm²이다.`,
      `세로인 변에서 점까지의 거리는 $${side}\\times 2\\div ${h}=${x}$ (cm)이다. 그 변이 왼쪽이면 왼쪽까지의 거리는 $${x}$ cm, 오른쪽이면 $${w}-${x}=${w - x}$ (cm)이다.`,
      `가로인 변에서 점까지의 거리는 $${across}\\times 2\\div ${w}=${y}$ (cm)이다. 그 변이 아래쪽이면 아래쪽까지의 거리는 $${y}$ cm, 위쪽이면 $${h}-${y}=${h - y}$ (cm)이다.`,
      `왼쪽까지의 거리와 아래쪽까지의 거리를 하나씩 골라 만나게 하면 네 점이 모두 직사각형 안의 모눈 꼭짓점이다. 어느 점을 택해도 $${h}\\times ${x}\\div 2=${side}$, $${w}\\times ${y}\\div 2=${across}$가 되어 주어진 두 넓이가 나온다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `마주 보는 두 변을 밑변으로 한 넓이의 합이 $${half}$ cm²임을 보여 두 넓이가 이웃한 삼각형에서 나옴을 판단한다.`,
        "마주 보는 삼각형의 두 높이를 합한다.",
        "같은 밑변에 대한 두 높이를 이어 직사각형의 절반과 비교한다.",
        "넓이가 큰 쪽의 밑변이 항상 길다고 본다.",
      ),
      mark(
        `모눈점 조건으로 밑변 $${wrongBase}$ cm와 넓이 $${wrongArea}$ cm²의 조합을 제외하고 두 높이 $${x}$ cm와 $${y}$ cm를 구한다.`,
        "한 높이를 바르게 구한다.",
        "밑변의 길이별로 가능한 높이를 한 칸씩 늘리며 넓이 목록을 만든다.",
        "넓이를 밑변의 길이로만 나누어 높이를 구한다.",
      ),
      mark(
        "반대쪽 변까지의 거리도 구하고 두 방향을 따로 고를 수 있음을 확인해 모든 짝을 찾는다.",
        "한 가지 위치를 정확히 찾아 넓이를 확인한다.",
        "한 위치를 찾은 뒤 모눈종이를 위아래와 좌우로 뒤집어 가능한 위치를 확인한다.",
        "거리가 어느 변에서부터 잰 값인지 정해져 있다고 본다.",
      ),
    ],
  };
}
export const interiorFamily = fifth({
  id: "reasoning-g5-four-triangles",
  section: "1-6-4 평행사변형과 삼각형의 넓이",
  title: "이름표가 사라진 두 삼각형의 넓이",
  insight:
    "마주 보는 두 넓이의 합으로 배치를 구별하고 높이가 모눈 칸 수라는 조건으로 밑변을 정한 뒤 반대쪽 위치도 모두 복원한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [w, h, a, b] = read(
      content,
      /^가로 \$([1-9]\d?)\$ cm, 세로 \$([1-9]\d?)\$ cm인 직사각형 모눈종이가 있다\. 한 칸은 한 변이 \$1\$ cm인 정사각형이다\. 테두리가 아닌 모눈의 한 꼭짓점에서 직사각형의 네 꼭짓점까지 선분을 그어 삼각형 네 개로 나누었다\.\n\n이 중 두 삼각형의 넓이가 각각 \$([1-9]\d{0,2})\$ cm², \$([1-9]\d{0,2})\$ cm²이다\. 선분을 그은 점에서 왼쪽 변까지의 거리와 아래쪽 변까지의 거리를 cm 단위로 차례로 짝지어 모두 구하고, 다른 경우가 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const results: number[][] = [];
    for (let i = 1; i < w; i++)
      for (let j = 1; j < h; j++) {
        const areas = [h * i, h * (w - i), w * j, w * (h - j)];
        const index = areas.indexOf(2 * a);
        if (index < 0) continue;
        areas.splice(index, 1);
        if (areas.includes(2 * b)) results.push([i, j]);
      }
    return pairs(requireList(results));
  },
});
