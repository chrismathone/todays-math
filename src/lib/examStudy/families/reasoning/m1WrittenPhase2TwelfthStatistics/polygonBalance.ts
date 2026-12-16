import { mark, read } from "../m1Medium/shared";
import { chart, readChart } from "../m1Statistics/charts";
import { fraction } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  "그림은 학생들의 하루 준비 시간을 나타낸 도수분포다각형이다. 꺾은선과 가로축으로 둘러싸인 부분을 세로선 하나로 두 부분으로 나누려 한다. 두 부분의 넓이가 같아지도록 하는 세로선은 가로축의 몇 분인 곳을 지나는지 구하고, 그 위치가 하나뿐인 이유를 설명하시오.";
const question = new RegExp(prompt.replaceAll(".", "\\."), "u");
const answer = (time: string) => `세로선은 가로축의 $${time}$분인 곳을 지난다.`;
const totalFormula = (width: number, values: number[], total: number) =>
  `$${width}\\times(${values.join("+")})=${total}$`;
const leftFormula = (
  width: number,
  left: number,
  height: number,
  area: number,
) =>
  `$\\frac{${width}\\times${left}}{2}+\\frac{${width}\\times(${left}+${height})}{2}=${area}$`;
const cutFormula = (
  center: number,
  missing: number,
  height: number,
  time: string,
) => `$${center}+\\frac{${missing}}{${height}}=${time}$`;

function make(
  width: number,
  left: number,
  height: number,
  right: number,
): ReasoningCase {
  const values = [left, height, height, right];
  const start = (5 * width) / 2;
  const end = start + width;
  const total = width * (left + 2 * height + right);
  const half = total / 2;
  const before = (width * (2 * left + height)) / 2;
  const after = before + width * height;
  const missing = half - before;
  const time = fraction(start * height + missing, height);
  const whole = `이 도수분포다각형과 가로축 사이의 넓이는 같은 자료의 히스토그램에서 직사각형 넓이의 합과 같다. 계급의 크기가 $${width}$이고 도수가 차례로 $${left}$, $${height}$, $${height}$, $${right}$이므로 전체 넓이는 ${totalFormula(width, values, total)}이다. 양쪽에 필요한 넓이는 각각 $${total}\\div2=${half}$이다.`;
  const flat = `둘째와 셋째 계급의 계급값은 $${start}$분과 $${end}$분이고, 그 사이의 선분은 높이가 $${height}$로 일정하다. 왼쪽 끝의 도수 $0$인 점부터 $${start}$분까지는 가로 폭이 각각 $${width}$인 삼각형과 사다리꼴로 나뉜다. 두 넓이의 합은 ${leftFormula(width, left, height, before)}이다. $${end}$분까지 세면 높이 $${height}$인 직사각형의 넓이가 더해져 $${before}+${width}\\times${height}=${after}$이다. $${before}<${half}<${after}$이므로 찾는 세로선은 이 선분을 지난다.`;
  const cut = `$${start}$분부터 넓이를 $${half}-${before}=${missing}$만큼 더해야 한다. 높이가 $${height}$로 일정하므로 부족한 넓이를 채우는 가로 길이는 $${fraction(missing, height)}$분이다. 따라서 가로축에서 만나는 위치는 ${cutFormula(start, missing, height, time)}분이다.`;
  const unique =
    "둘러싸인 부분 안에서 세로선을 오른쪽으로 옮기면 왼쪽 넓이가 계속 커지므로 두 넓이가 같아지는 위치는 하나뿐이다.";
  return {
    parameters: { width, values },
    branch: time.includes("\\frac")
      ? "계급값 사이의 분수 위치"
      : "계급값 사이의 정수 위치",
    figureSpec: chart("freqPolygon", width, values),
    content: prompt,
    answer: answer(time),
    steps: [whole, flat, cut, unique, answer(time)],
    methods: [
      mark(
        whole,
        "그림에서 계급의 크기와 각 계급의 도수를 바르게 읽었다.",
        "인접한 점 사이의 삼각형 또는 사다리꼴을 모두 합하여 전체 넓이를 구했다.",
        "계급의 크기를 곱하지 않고 도수의 합을 전체 넓이로 보았다.",
      ),
      mark(
        flat,
        "가운데 수평인 선분의 시작점 왼쪽 넓이를 바르게 구했다.",
        "오른쪽 끝부터 사다리꼴의 넓이를 누적하여 절반이 들어 있는 구간을 찾았다.",
        "가운데 계급 경계가 그림 속 수평인 선분을 항상 반으로 가른다고 판단했다.",
      ),
      mark(
        cut + " " + unique,
        "목표 넓이와 수평인 선분 시작점까지의 넓이의 차를 구했다.",
        "오른쪽에서 필요한 직사각형의 폭을 구해 수평인 선분 끝에서 뺐다.",
        "추가할 직사각형의 넓이를 그대로 가로 길이로 더했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  read(content, undefined, question);
  const { width, values } = readChart(figure, "freqPolygon", 4);
  if (width % 2 || width < 4 || width > 12 || values[1] !== values[2])
    throw Error("계급의 크기와 수평인 선분을 확인해야 합니다.");
  // Use integrals in doubled area units, directly from consecutive points.
  const heights = [0, ...values, 0];
  const strips = heights.slice(1).map((h, i) => width * (h + heights[i]));
  const total = strips.reduce((a, b) => a + b, 0) / 2;
  const [a, b, middle] = strips;
  const remaining = total - a - b;
  if (!(remaining > 0 && remaining < middle))
    throw Error("그림의 절반 넓이가 수평 구간에 없습니다.");
  const start = (5 * width) / 2;
  const height = heights[2];
  const time = fraction(start * 2 * height + remaining, 2 * height);
  return {
    width,
    values,
    total,
    before: (a + b) / 2,
    missing: remaining / 2,
    start,
    height,
    time,
  };
}

export const polygonBalance: ReasoningFamily = {
  id: "reasoning-m1-phase2-polygon-balance",
  grade: "중1",
  section: "도수분포다각형",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-04-c3", "m1-08-04-c5"],
  title: "도수분포다각형의 넓이를 반으로 가르는 위치",
  insight:
    "전체 넓이의 절반을 사다리꼴의 누적 넓이와 비교해 가를 구간을 찾는다. 수평 구간에서 부족한 넓이를 직사각형의 폭으로 되돌려 가로축 위의 위치를 정한다.",
  cases: [
    make(4, 4, 8, 8),
    make(10, 8, 10, 4),
    make(6, 6, 10, 2),
    make(8, 10, 8, 4),
    make(6, 2, 8, 6),
    make(10, 4, 6, 8),
    make(8, 10, 12, 4),
    make(12, 4, 8, 10),
  ],
  solve(content, figure) {
    return answer(solvePrinted(content, figure).time);
  },
  methodEvidence(content, figure) {
    const { width, values, total, before, missing, start, height, time } =
      solvePrinted(content, figure);
    return [
      [totalFormula(width, values, total)],
      [leftFormula(width, values[0], height, before)],
      [cutFormula(start, missing, height, time)],
    ];
  },
};
