import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { expand, product, proper, reduce, type Part } from "./common";

type Board = [
  redWidth: Part,
  redHeight: Part,
  blueWidth: Part,
  blueHeight: Part,
];
const boards: Board[] = [
  [
    [2, 3],
    [3, 5],
    [4, 9],
    [9, 10],
  ],
  [
    [4, 9],
    [2, 5],
    [2, 9],
    [7, 10],
  ],
  [
    [3, 4],
    [9, 10],
    [5, 6],
    [3, 10],
  ],
  [
    [2, 9],
    [7, 10],
    [7, 9],
    [2, 5],
  ],
  [
    [5, 7],
    [3, 5],
    [4, 7],
    [7, 10],
  ],
  [
    [4, 5],
    [2, 7],
    [3, 10],
    [3, 7],
  ],
  [
    [3, 8],
    [6, 7],
    [3, 4],
    [4, 7],
  ],
  [
    [3, 10],
    [2, 3],
    [3, 5],
    [5, 9],
  ],
  [
    [7, 10],
    [5, 8],
    [2, 5],
    [7, 8],
  ],
  [
    [5, 6],
    [2, 9],
    [3, 4],
    [7, 9],
  ],
  [
    [2, 3],
    [6, 7],
    [8, 9],
    [2, 7],
  ],
  [
    [3, 10],
    [7, 8],
    [3, 5],
    [3, 8],
  ],
];
const area = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{m}^{2}$`;
const length = (q: Part) => `$${fraction(...q)}\\,\\mathrm{m}$`;
const pattern = String.raw`\$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{m\}\$`;

function bounds(direction: string, red: Part, blue: Part) {
  const scale = lcm(red[1], blue[1]);
  const x = red[0] * (scale / red[1]),
    y = blue[0] * (scale / blue[1]);
  const f = (v: number) => fraction(v, scale);
  const sum = x + y,
    least = Math.max(0, sum - scale),
    most = Math.min(x, y);
  const proof = least
    ? `$${f(sum)}>1$이므로 양쪽 끝으로 벌려도 $${f(sum)}-1=${f(sum)}-${f(scale)}=\\frac{${sum}-${scale}}{${scale}}=${f(least)}$미터만큼은 꼭 겹친다.`
    : `$${f(sum)}${sum === scale ? "=" : "<"}1$이므로 양쪽 끝으로 벌리면 ${sum === scale ? "끝만 맞닿아" : "사이에 틈이 남아"} 겹치는 길이가 $0$미터가 된다.`;
  return {
    scale,
    x,
    y,
    least,
    most,
    text: `${direction} 길이는 빨간 색지가 $${expand(red, scale)}$미터, 파란 색지가 $${expand(blue, scale)}$미터이다. 합은 $${f(x)}+${f(y)}=\\frac{${x}+${y}}{${scale}}=${f(sum)}$미터이다. ${proof} 반대로 한쪽 끝을 맞추면 짧은 쪽 전체인 $${f(most)}$미터가 겹치고, 이보다 더 많이 겹칠 수는 없다.`,
  };
}
function make([
  redWidth,
  redHeight,
  blueWidth,
  blueHeight,
]: Board): ReasoningCase {
  const widths = bounds("가로", redWidth, blueWidth),
    heights = bounds("세로", redHeight, blueHeight);
  const w = widths.scale,
    h = heights.scale,
    base = w * h;
  const red = widths.x * heights.x,
    blue = widths.y * heights.y;
  const small = widths.least * heights.least,
    large = widths.most * heights.most;
  const total = red + blue;
  const f = (v: number) => fraction(v, base);
  const blank = (v: number) => base - (total - v);
  const gap = (overlap: number) => {
    const covered = total - overlap;
    return `색지가 덮은 넓이는 $${f(total)}-${f(overlap)}=\\frac{${total}-${overlap}}{${base}}=${f(covered)}$제곱미터이다. 빈 넓이는 $1-${f(covered)}=${f(base)}-${f(covered)}=\\frac{${base}-${covered}}{${base}}=${reduce(blank(overlap), base)}$제곱미터이다.`;
  };
  const verify = (v: number) =>
    `$${f(total - v)}+${f(blank(v))}=\\frac{${total - v}+${blank(v)}}{${base}}=${f(base)}=1$`;
  const minimum = area(blank(small), base),
    maximum = area(blank(large), base);
  const answer = `가장 작을 때는 서로 마주 보는 두 꼭짓점에 한 장씩 맞추어 ${minimum}, 가장 클 때는 같은 꼭짓점에 두 장을 맞추어 ${maximum}`;
  const least =
    small === 0
      ? `${widths.least === 0 ? "가로" : "세로"}로 겹치는 길이가 $0$미터이므로 겹치는 넓이는 $0=${f(0)}$제곱미터이다.`
      : `겹치는 길이가 가로와 세로에서 모두 가장 짧아지므로 겹치는 넓이도 $${product([widths.least, w], [heights.least, h])}$제곱미터로 가장 작다.`;
  return {
    parameters: { redWidth, redHeight, blueWidth, blueHeight },
    branch: small ? "overlap-required" : "can-separate",
    content: `한 변의 길이가 $1\\,\\mathrm{m}$인 정사각형 게시판 안에 직사각형 색지 두 장을 자르지 않고 붙인다. 가로와 세로의 길이는 차례로 빨간 색지가 ${length(redWidth)}, ${length(redHeight)}이고 파란 색지가 ${length(blueWidth)}, ${length(blueHeight)}이다. 색지의 가로를 게시판의 아랫변과 나란히 붙이며 두 장을 겹쳐도 된다.\n\n색지가 덮지 않은 부분의 넓이가 가장 작을 때와 가장 클 때의 넓이를 각각 구하시오. 어떻게 붙이면 되는지와 그 이유도 설명하시오.`,
    answer,
    steps: [
      "빨간 색지와 파란 색지의 넓이를 더하면 겹친 부분은 두 번 세게 된다. 한 번 센 만큼을 빼야 실제로 덮인 넓이가 된다. 따라서 겹친 넓이가 작을수록 빈 넓이는 작고, 겹친 넓이가 클수록 빈 넓이도 크다.",
      "가로로 겹치는 길이와 세로로 겹치는 길이를 곱하면 겹치는 넓이가 된다. 어느 방향에서나 두 길이의 합에서 겹치는 길이를 빼면 게시판의 한 변보다 길 수 없다.",
      widths.text,
      heights.text,
      `게시판의 넓이는 $1\\times1=1$제곱미터이다. 가로와 세로를 앞에서 맞춘 분모로 나타내면 빨간 색지의 넓이는 $${product([widths.x, w], [heights.x, h])}$제곱미터이고 파란 색지의 넓이는 $${product([widths.y, w], [heights.y, h])}$제곱미터이다.`,
      `두 넓이의 합은 $${f(red)}+${f(blue)}=\\frac{${red}+${blue}}{${base}}=${f(total)}$제곱미터이다. 빨간 색지를 왼쪽 위에, 파란 색지를 오른쪽 아래에 꼭 맞추면 가로와 세로로 동시에 가장 멀리 벌어진다. ${least}`,
      gap(small),
      `두 장을 모두 왼쪽 위에 맞추면 가로로도 세로로도 짧은 쪽만큼 모두 겹친다. 이때 겹치는 넓이는 $${product([widths.most, w], [heights.most, h])}$제곱미터이다. 어느 쪽도 더 길게 겹칠 수 없으므로 이것이 가장 큰 넓이이다.`,
      gap(large),
      `두 방법 모두 게시판 밖으로 나가지 않고 주어진 방향을 지킨다. 덮인 넓이와 빈 넓이의 합도 차례로 ${verify(small)}, ${verify(large)}로 게시판의 넓이와 같다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가로로 겹치는 길이의 양 끝값 $${fraction(widths.least, w)}$미터와 $${fraction(widths.most, w)}$미터, 세로의 양 끝값 $${fraction(heights.least, h)}$미터와 $${fraction(heights.most, h)}$미터를 구하고 두 방향에서 함께 만들 수 있음을 보인다.`,
        `짧은 쪽을 골라 가장 많이 겹치는 넓이 ${area(large, base)}만 구한다.`,
        `게시판을 가로 $${w}$칸, 세로 $${h}$칸으로 나눈 뒤 양쪽으로 벌려도 공통으로 차지하는 길이와 한쪽으로 모을 때의 길이를 각각 칸 수로 설명한다.`,
        small
          ? `가로 길이의 합이 $${fraction(widths.x + widths.y, w)}$미터이고 세로 길이의 합이 $${fraction(heights.x + heights.y, h)}$미터인데도 두 색지가 전혀 겹치지 않게 붙일 수 있다고 본다.`
          : `${widths.least === 0 ? `가로 길이의 합이 $${fraction(widths.x + widths.y, w)}$미터` : `세로 길이의 합이 $${fraction(heights.x + heights.y, h)}$미터`}여서 겹치지 않게 붙일 수 있는데도 항상 ${area(large, base)}만큼 겹친다고 본다.`,
      ),
      mark(
        `두 넓이의 합 ${area(total, base)}에서 겹치는 넓이를 한 번 빼고 남은 부분을 구하여 가장 작은 넓이 ${minimum}와 가장 큰 넓이 ${maximum}를 찾는다.`,
        `색지의 넓이 ${area(red, base)}, ${area(blue, base)}를 모두 구하지만 두 번 센 부분을 처리하지 못한다.`,
        `빨간 색지 밖의 넓이 ${area(base - red, base)}에서 파란 색지만 덮은 넓이 ${area(blue - small, base)} 또는 ${area(blue - large, base)}를 뺀다.`,
        `두 장이 ${area(large, base)}만큼 겹칠 때도 두 넓이의 합 ${area(total, base)}을 그대로 덮인 넓이로 쓴다.`,
      ),
    ],
  };
}
export const sheets = fifth({
  id: "reasoning-g5-parts-sheets",
  section: "2-2-3 진분수의 곱셈",
  title: "게시판 위의 두 색지",
  insight:
    "두 색지가 가로와 세로에서 각각 얼마나 겹칠 수 있는지 먼저 따진다. 두 길이의 곱이 겹친 넓이이며 두 방향의 한계를 한꺼번에 이루는 배치를 제시해야 한다.",
  cases: boards.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^한 변의 길이가 \$1\\,\\mathrm\{m\}\$인 정사각형 게시판 안에 직사각형 색지 두 장을 자르지 않고 붙인다\. 가로와 세로의 길이는 차례로 빨간 색지가 ${pattern}, ${pattern}이고 파란 색지가 ${pattern}, ${pattern}이다\. 색지의 가로를 게시판의 아랫변과 나란히 붙이며 두 장을 겹쳐도 된다\.\n\n색지가 덮지 않은 부분의 넓이가 가장 작을 때와 가장 클 때의 넓이를 각각 구하시오\. 어떻게 붙이면 되는지와 그 이유도 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const [[a, b], [c, d], [e, f], [g, h]] = [0, 2, 4, 6].map((i) =>
      proper(data[i], data[i + 1]),
    );
    // Slide the second sheet to either end along each direction. Count blank
    // strips between successive horizontal edges instead of computing overlap.
    const width = b * f,
      height = d * h;
    const redW = a * f,
      redH = c * h,
      blueW = e * b,
      blueH = g * d;
    const totals: number[] = [];
    for (const above of [false, true])
      for (const right of [false, true]) {
        const start = above ? height - blueH : 0,
          end = start + blueH;
        const cuts = [0, height, redH, start, end].sort((x, y) => x - y);
        let total = 0;
        for (let i = 1; i < cuts.length; i++) {
          const low = cuts[i - 1],
            high = cuts[i];
          const first = low < redH ? redW : 0;
          const second = low >= start && low < end ? blueW : 0;
          const unused = right
            ? Math.max(0, width - first - second)
            : width - Math.max(first, second);
          total += unused * (high - low);
        }
        totals.push(total);
      }
    return `가장 작을 때는 서로 마주 보는 두 꼭짓점에 한 장씩 맞추어 ${area(Math.min(...totals), width * height)}, 가장 클 때는 같은 꼭짓점에 두 장을 맞추어 ${area(Math.max(...totals), width * height)}`;
  },
});
