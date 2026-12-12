import type { ReasoningCase } from "../types";
import { fifth, mark, pairs, read, requireList } from "../g5Depth/common";
import { area, diamond, length, scaled, section, segment } from "./areas";

const papers = [
  [9, 11, 4, 24],
  [6, 12, 4, 42],
  [9, 15, 8, 72],
  [10, 14, 8, 96],
  [10, 14, 6, 63],
  [8, 14, 6, 80],
  [11, 14, 10, 90],
  [9, 15, 6, 72],
  [12, 16, 7, 63],
  [7, 13, 5, 60],
  [13, 17, 12, 126],
  [14, 21, 10, 175],
];

const pq = segment("PQ"),
  rs = segment("RS");

function make([upper, lower, known, rest]: number[]): ReasoningCase {
  const sum = upper + lower;
  const full = (sum * known) / 2;
  const cut = full - rest;
  const width = (2 * cut) / known;
  const h = (2 * rest) / (sum - known);
  const options =
    cut > 0
      ? [
          [known, width],
          [h, known],
        ]
      : [[h, known]];
  if (
    !options.every(
      ([y, x]) =>
        x > 0 && x < upper && Number.isInteger(y) && Number.isInteger(x),
    )
  )
    throw Error("종이 안에 마름모를 그릴 수 있는지 확인합니다.");
  const answer = pairs(options);
  const testVertical = `${pq}의 길이가 ${length(known)}이면 종이 전체의 넓이는 ${diamond(sum, known)}이다.`;
  const whenVertical =
    cut > 0
      ? `마름모의 넓이는 ${area(`${full}-${rest}=${cut}`)}이다. 두 대각선의 길이를 곱한 값은 이 넓이의 두 배이므로 ${rs}의 길이는 ${length(`${cut}\\times2\\div${known}=${2 * cut}\\div${known}=${width}`)}이다.`
      : cut === 0
        ? `남은 넓이도 ${area(rest)}이므로 마름모 넓이가 ${area(`${full}-${rest}=0`)}가 된다. 넓이가 없는 마름모는 만들 수 없어 이 경우는 제외한다.`
        : `종이 전체가 오리고 남은 부분의 넓이 ${area(rest)}보다 작으므로 이 경우는 불가능하다.`;
  return {
    parameters: { upper, lower, known, rest },
    branch:
      cut > 0
        ? "both-directions"
        : cut === 0
          ? "zero-area"
          : "smaller-than-remainder",
    content: `윗변이 ${length(upper)}, 아랫변이 ${length(lower)}인 사다리꼴 종이가 있다. 윗변과 아랫변을 잇는 ${pq}는 두 변에 수직이다. ${pq}와 ${rs}를 대각선으로 하는 마름모를 종이 안에서 오려 냈더니 남은 넓이가 ${area(rest)}이다.\n\n마름모의 두 대각선 중 하나의 길이는 ${length(known)}이다. ${pq}와 ${rs}의 길이를 이 순서로 짝지어 $\\mathrm{cm}$ 단위로 가능한 경우를 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `${pq}는 평행한 두 밑변을 수직으로 이으므로 사다리꼴의 높이인 동시에 마름모의 한 대각선이다. 밑변 길이의 합은 ${length(`${upper}+${lower}=${sum}`)}이다. 어느 대각선의 길이가 ${length(known)}인지 정해지지 않았으므로 나누어 살핀다.`,
      testVertical + " " + whenVertical,
      `이번에는 ${rs}의 길이가 ${length(known)}인 경우이다. 넓이를 각각 두 배 하면 종이 전체는 가로 ${length(sum)}, 마름모는 가로 ${length(known)}인 직사각형으로 나타낼 수 있다. 둘 다 세로는 ${pq}의 길이와 같다.`,
      `따라서 남은 넓이의 두 배는 가로가 ${length(`${sum}-${known}=${sum - known}`)}이고 세로가 ${pq}의 길이인 직사각형의 넓이이다. 이 넓이는 ${area(`${rest}\\times2=${2 * rest}`)}이므로 ${pq}의 길이는 ${length(`${2 * rest}\\div${sum - known}=${h}`)}이다.`,
      `두 밑변의 가운데가 위아래로 나란히 놓이게 사다리꼴을 그리고 그 두 점을 이은 선분을 ${pq}로 정한다. ${pq}의 한가운데에 ${rs}의 한가운데를 맞추어 두 선분을 수직으로 그린다. ${rs}의 길이는 ${cut > 0 ? `${length(width)} 또는 ` : ""}${length(known)}로 짧은 밑변 ${length(upper)}보다 작다. 윗변의 양 끝에서 아랫변까지 수직으로 선을 그으면 폭이 ${length(upper)}인 직사각형이 생기므로 그 안에 두 선분이 모두 들어간다.`,
      `두 선분의 끝을 차례로 이으면 어느 대각선을 따라 접어도 양쪽 변이 겹쳐 네 변의 길이가 같다. 따라서 실제로 마름모가 된다.`,
      ...options.map(
        ([y, x]) =>
          `높이가 ${length(y)}, 가로 대각선이 ${length(x)}이면 종이의 넓이는 ${diamond(sum, y)}, 오린 넓이는 ${diamond(y, x)}이다. 남은 넓이는 ${area(`${(sum * y) / 2}-${(y * x) / 2}=${rest}`)}로 맞는다.`,
      ),
      `두 방향을 모두 살폈으므로 가능한 길이의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${pq}가 높이임을 설명하고 그 길이가 ${length(known)}일 때 ${cut > 0 ? `전체 넓이 ${area(full)}에서 가로 대각선의 길이 ${length(width)}를 구한다.` : `전체 넓이 ${area(full)}가 남은 넓이보다 크지 않아 불가능함을 보인다.`}`,
        `${pq}가 ${length(known)}인 경우 사다리꼴의 넓이 ${area(full)}를 구했다.`,
        `사다리꼴 두 장을 맞붙인 넓이 ${area(2 * full)}와 남은 부분 두 장의 넓이 ${area(2 * rest)}를 먼저 비교한다.`,
        `주어진 ${length(known)}가 반드시 사다리꼴의 높이라고 정한다.`,
      ),
      mark(
        `${rs}가 ${length(known)}일 때 두 배 한 넓이의 차를 높이가 같은 직사각형으로 나타내어 ${length(h)}를 구한다.`,
        `두 배 한 넓이의 차가 ${area(2 * rest)}이고 두 직사각형의 세로가 같다는 점을 찾았다.`,
        `높이가 ${length(1)}이면 남는 부분의 두 배가 ${area(sum - known)}임을 계산하고 몇 배가 되어야 ${area(2 * rest)}인지 구한다.`,
        `두 넓이를 모두 두 배로 바꾸고도 차를 ${area(rest)}로 놓는다.`,
      ),
      mark(
        `가로 대각선이 ${length(upper)}보다 짧아 안에 들어감을 보이고 가능한 짝 ${answer}에서 남는 넓이를 확인한다.`,
        `두 대각선의 길이로 마름모 넓이를 구해 ${area(rest)}가 남는 경우를 하나 보였다.`,
        `종이 한가운데에 폭이 ${length(upper)}인 직사각형을 따로 그리고 각 대각선의 절반씩을 가운데에서 재어 끝점을 찍는다.`,
        `마름모의 한 변을 대각선으로 잘못 보고 안에 들어가는지를 판단한다.`,
      ),
    ],
  };
}

export const window = fifth({
  id: "reasoning-g5-reach-window",
  section,
  title: "종이에 낸 마름모 창",
  geometryPoints: "PQRS",
  difficulty: "심화중",
  insight:
    "한 대각선이 사다리꼴의 높이이기도 하다. 길이가 주어진 방향에 따라 전체 넓이에서 거꾸로 구하거나 같은 높이인 두 직사각형의 넓이 차를 이용한다.",
  cases: papers.map(make),
  solve(content, figure) {
    const [u, l, rest, k] = read(
      content,
      /^윗변이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 아랫변이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 사다리꼴 종이가 있다\. 윗변과 아랫변을 잇는 \$\\overline\{\\mathrm\{PQ\}\}\$는 두 변에 수직이다\. \$\\overline\{\\mathrm\{PQ\}\}\$와 \$\\overline\{\\mathrm\{RS\}\}\$를 대각선으로 하는 마름모를 종이 안에서 오려 냈더니 남은 넓이가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^2\$이다\.\n\n마름모의 두 대각선 중 하나의 길이는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\. \$\\overline\{\\mathrm\{PQ\}\}\$와 \$\\overline\{\\mathrm\{RS\}\}\$의 길이를 이 순서로 짝지어 \$\\mathrm\{cm\}\$ 단위로 가능한 경우를 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const found = new Set<string>();
    // The available horizontal span at half height is half the sum of bases.
    // For fixed height h the other length has denominator dividing h.
    // For fixed width w it divides u + l - w. Test both on exact grids.
    for (const vertical of [true, false]) {
      const scale = vertical ? k : u + l - k;
      if (scale <= 0 || (!vertical && k * 2 > u + l)) continue;
      const limit = vertical
        ? ((u + l) * scale) / 2
        : (4 * rest * scale) / (u + l);
      for (let n = 1; n <= limit; n++) {
        const height = vertical ? k * scale : n;
        const width = vertical ? n : k * scale;
        const paper = (u + l) * height * scale;
        const removed = height * width;
        if (paper !== removed + 2 * rest * scale * scale) continue;
        const values = [height, width].map((value) => scaled(value, scale));
        found.add(`$(${values.join(", ")})$`);
      }
    }
    return requireList([...found]).join(", ");
  },
});
