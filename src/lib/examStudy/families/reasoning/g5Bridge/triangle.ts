import type { ReasoningCase } from "../types";
import { fifth, mark, read, requireList } from "../g5Depth/common";
import { cm } from "./common";

type Cut = [whole: number, left: number, shift: number, gap: number];
const cuts: Cut[] = [
  [18, 6, 4, 10],
  [21, 9, 2, 9],
  [24, 8, 3, 16],
  [25, 10, 2, 15],
  [30, 9, 5, 18],
  [32, 12, 6, 16],
  [21, 6, 2, 3],
  [24, 3, 4, 6],
  [27, 9, 2, 3],
  [28, 8, 2, 4],
  [36, 6, 3, 12],
  [42, 6, 6, 6],
];

const square = (n: number) => `$${n}\\,\\mathrm{cm}^2$`;
const segment = (name: string) => `$\\overline{\\mathrm{${name}}}$`;

function make([whole, left, shift, gap]: Cut): ReasoningCase {
  const small = (whole - gap) / 2;
  const large = small + gap;
  const targets = [small, large].filter((area) => area > left);
  const proof = targets.flatMap((area) => {
    const gain = area - left;
    const height = (2 * gain) / shift;
    const base = (2 * whole) / height;
    const before = (2 * left) / height;
    const after = before + shift;
    const rest = whole - area;
    return [
      `나중에 왼쪽 넓이가 ${square(area)}이면 삼각형 $\\mathrm{APQ}$의 넓이는 $${area}-${left}=${gain}\\,\\mathrm{cm}^2$이다. 삼각형의 넓이를 두 배 하면 밑변의 길이와 높이의 곱이다. 밑변 ${segment("PQ")}의 길이가 ${cm(shift)}이므로 높이는 $${gain}\\times2\\div${shift}=${gain * 2}\\div${shift}=${height}\\,\\mathrm{cm}$이다.`,
      `이 높이에 맞추면 원래 밑변의 길이는 $${whole}\\times2\\div${height}=${2 * whole}\\div${height}=${base}\\,\\mathrm{cm}$이다. 왼쪽 끝에서 점 $\\mathrm{P}$까지의 거리는 $${left}\\times2\\div${height}=${2 * left}\\div${height}=${before}\\,\\mathrm{cm}$이고 점 $\\mathrm{Q}$까지는 $${before}+${shift}=${after}\\,\\mathrm{cm}$이다.`,
      `$0<${before}<${after}<${base}$이므로 두 점을 모두 밑변 위에 놓을 수 있다. 처음 왼쪽 넓이는 $${before}\\times${height}\\div2=${before * height}\\div2=${left}\\,\\mathrm{cm}^2$이고 전체 넓이는 $${base}\\times${height}\\div2=${base * height}\\div2=${whole}\\,\\mathrm{cm}^2$이다. 나중에 왼쪽은 $${after}\\times${height}\\div2=${after * height}\\div2=${area}\\,\\mathrm{cm}^2$, 오른쪽은 $${whole}-${area}=${rest}\\,\\mathrm{cm}^2$이므로 차는 $${Math.max(area, rest)}-${Math.min(area, rest)}=${gap}\\,\\mathrm{cm}^2$로 맞는다.`,
    ];
  });
  const answer = targets
    .map((area) => cm(((area - left) * 2) / shift))
    .join(" 또는 ");
  const pq = segment("PQ");
  return {
    parameters: { whole, left, shift, gap },
    branch: targets.length === 1 ? "must-overtake" : "either-side",
    content: `넓이가 ${square(whole)}인 삼각형의 밑변을 가로로 놓고 맞은편 꼭짓점을 $\\mathrm{A}$라 하였다. 밑변 위의 점 $\\mathrm{P}$에서 ${segment("AP")}를 그어 나누었더니 왼쪽 삼각형의 넓이가 ${square(left)}였다.\n\n점 $\\mathrm{P}$에서 오른쪽으로 ${cm(shift)} 떨어진 밑변 위의 점을 $\\mathrm{Q}$라 하였다. 처음 선을 지우고 ${segment("AQ")}를 그어 나눈 두 삼각형의 넓이의 차가 ${square(gap)}이다. 원래 밑변에 대한 높이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `나눈 두 삼각형의 밑변은 원래 밑변 위에 있고 맞은편 꼭짓점은 모두 $\\mathrm{A}$이다. 꼭짓점에서 밑변을 포함하는 직선까지 수직으로 잰 거리가 같으므로 두 삼각형의 높이는 원래 삼각형의 높이와 같다.`,
      `선분 ${segment("AP")} 대신 ${segment("AQ")}를 그으면 왼쪽에 삼각형 $\\mathrm{APQ}$가 더해진다. 이 삼각형 역시 높이가 같고 밑변 ${pq}의 길이는 ${cm(shift)}이다. 따라서 왼쪽 넓이가 얼마나 늘었는지 알면 높이를 구할 수 있다.`,
      `나중에 두 넓이의 합은 ${square(whole)}이고 차는 ${square(gap)}이다. 합에서 차를 빼면 작은 넓이의 두 배가 남는다. 작은 넓이는 $(${whole}-${gap})\\div2=${whole - gap}\\div2=${small}\\,\\mathrm{cm}^2$이고 큰 넓이는 $${small}+${gap}=${large}\\,\\mathrm{cm}^2$이다.`,
      targets.length === 1
        ? `왼쪽 넓이는 처음의 ${square(left)}보다 커졌다. $${small}<${left}<${large}$이므로 ${square(small)}가 될 수 없고 ${square(large)}만 남는다.`
        : `$${left}<${small}<${large}$이므로 두 넓이 모두 처음 왼쪽 넓이보다 크다. 어느 쪽이 왼쪽 넓이인지는 정해지지 않았으므로 두 경우를 모두 살핀다.`,
      ...proof,
      `나중에 왼쪽에 올 수 있는 넓이를 모두 살폈고 각각 높이가 하나로 정해진다. 따라서 구하는 높이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${pq}를 밑변으로 한 삼각형의 높이가 원래 높이와 같고 그 넓이가 왼쪽에서 늘어난 넓이와 같음을 설명한다.`,
        `밑변이 ${cm(shift)}인 삼각형 $\\mathrm{APQ}$가 새로 더해진 부분임을 표시한다.`,
        `점 $\\mathrm{A}$에서 원래 밑변을 늘인 직선에 수선을 긋고 처음과 나중의 왼쪽 넓이에서 같은 높이를 사용한다.`,
        `선분 ${segment("AP")}가 밑변과 수직이라는 조건이 없는데도 그 길이를 높이로 쓴다.`,
      ),
      mark(
        `나중의 두 넓이 ${square(small)}와 ${square(large)}를 구하고 ${square(left)}보다 큰 경우만 왼쪽에 놓는다.`,
        `합과 차에서 두 넓이를 찾았으나 왼쪽이 어떻게 변하는지 설명하지 않는다.`,
        `합 ${square(whole)}에 차 ${square(gap)}를 더한 뒤 반으로 나누어 큰 넓이부터 구한다.`,
        `두 넓이의 차 ${square(gap)}를 왼쪽에서 늘어난 넓이로 본다.`,
      ),
      mark(
        `늘어난 넓이를 두 배 한 뒤 $${shift}$로 나누어 ${answer}를 찾고 점의 위치와 넓이의 차를 확인한다.`,
        `늘어난 넓이 ${square(large - left)}에서 높이 하나를 계산했으나 가능한 배치를 확인하지 않는다.`,
        `각 높이에서 왼쪽과 오른쪽 삼각형의 밑변을 따로 구하고 왼쪽 밑변이 ${cm(shift)} 늘고 오른쪽 밑변은 그만큼 줄었는지 확인한다.`,
        `넓이를 두 배 하지 않고 바로 $${shift}$로 나눈다.`,
      ),
    ],
  };
}

export const triangle = fifth({
  id: "reasoning-g5-bridge-triangle",
  section: "1-6-4 평행사변형과 삼각형의 넓이",
  title: "삼각형을 두 번 나눈 기록",
  geometryPoints: "APQ",
  difficulty: "심화중",
  insight:
    "나중에 어느 쪽이 넓은지를 단정할 수 없다. 왼쪽에 더해진 부분만 떼어 보면 원래 삼각형과 같은 높이를 구할 수 있다.",
  cases: cuts.map(make),
  solve(content, figure) {
    const [total, initial, step, difference] = read(
      content,
      /^넓이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$인 삼각형의 밑변을 가로로 놓고 맞은편 꼭짓점을 \$\\mathrm\{A\}\$라 하였다\. 밑변 위의 점 \$\\mathrm\{P\}\$에서 \$\\overline\{\\mathrm\{AP\}\}\$를 그어 나누었더니 왼쪽 삼각형의 넓이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$였다\.\n\n점 \$\\mathrm\{P\}\$에서 오른쪽으로 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ 떨어진 밑변 위의 점을 \$\\mathrm\{Q\}\$라 하였다\. 처음 선을 지우고 \$\\overline\{\\mathrm\{AQ\}\}\$를 그어 나눈 두 삼각형의 넓이의 차가 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$이다\. 원래 밑변에 대한 높이로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    // Twice each final area is an integer since the total and difference are integers.
    const heights: number[] = [];
    for (let left2 = 1; left2 < 2 * total; left2++) {
      const right2 = 2 * total - left2;
      if (Math.abs(left2 - right2) !== 2 * difference || left2 <= 2 * initial)
        continue;
      heights.push((left2 - 2 * initial) / step);
    }
    return requireList(heights).map(cm).join(" 또는 ");
  },
});
