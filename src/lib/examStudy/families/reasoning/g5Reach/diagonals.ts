import type { ReasoningCase } from "../types";
import { fifth, mark, pairs, read } from "../g5Depth/common";
import { area, diamond, length, scaled, section, segment } from "./areas";

type Test = [
  sum: number,
  first: number,
  firstGap: number,
  direction: "가로" | "세로",
  second: number,
  secondGap: number,
];
const tests: Test[] = [
  [17, 2, 5, "가로", 3, 9],
  [25, 3, 6, "세로", 6, 15],
  [19, 5, 5, "가로", 9, 9],
  [23, 4, 6, "세로", 5, 15],
  [21, 10, 5, "가로", 6, 9],
  [29, 1, 6, "세로", 6, 15],
  [23, 4, 6, "가로", 10, 15],
  [31, 1, 9, "세로", 3, 21],
  [25, 9, 9, "가로", 2, 5],
  [33, 2, 7, "세로", 9, 18],
  [27, 1, 6, "가로", 6, 21],
  [35, 6, 9, "세로", 7, 35],
];

const ac = segment("AC"),
  bd = segment("BD");
const dimensions = (x: string | number, y: string | number) =>
  `가로 ${length(x)}, 세로 ${length(y)}`;
const difference = (a: number, b: number) =>
  area(`${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(a - b)}`);

function make([
  sum,
  first,
  firstGap,
  direction,
  second,
  secondGap,
]: Test): ReasoningCase {
  const commonSum = sum - first;
  const gap = (firstGap * 2) / first;
  const short = (commonSum - gap) / 2;
  const long = short + gap;
  const horizontal = direction === "가로";
  const options = [
    [short, long],
    [long, short],
  ].map(([u, y]) => {
    const x = u + first;
    const before = (x * y) / 2,
      one = (u * (y + first)) / 2;
    const width = horizontal ? x - second : x + second,
      height = sum - width;
    const two = (width * height) / 2;
    const changed = length(`${x}${horizontal ? "-" : "+"}${second}=${width}`);
    const other = length(`${y}${horizontal ? "+" : "-"}${second}=${height}`);
    const fits = Math.abs(two - before) === secondGap;
    return {
      x,
      y,
      before,
      one,
      two,
      fits,
      proof: [
        `겹친 직사각형의 가로가 ${length(u)}, 세로가 ${length(y)}이면 처음 가로 대각선은 ${length(`${u}+${first}=${x}`)}이다. 처음 넓이는 ${diamond(x, y)}이고 첫째 그림은 세로가 ${length(`${y}+${first}=${y + first}`)}이므로 넓이는 ${diamond(u, y + first)}이다. 차는 ${difference(before, one)}로 맞는다.`,
        `이때 둘째 그림의 가로는 ${changed}, 세로는 ${other}이다. 넓이는 ${diamond(width, height)}이고 처음과의 차가 ${difference(before, two)}이므로 ${fits ? "둘째 기록에도 맞는다." : `주어진 ${area(secondGap)}와 달라 제외한다.`}`,
      ],
    };
  });
  const possible = options.filter((row) => row.fits);
  if (possible.length !== 1 || options.some(({ x, y }) => Math.min(x, y) <= 0))
    throw Error("두 그림의 넓이 차 확인");
  const { x, y, one, two, before } = possible[0];
  const answer = dimensions(x, y);
  return {
    parameters: { sum, first, firstGap, direction, second, secondGap },
    branch: horizontal ? "shorten-same-axis" : "shorten-other-axis",
    content: `처음 마름모의 가로 대각선 ${ac}와 세로 대각선 ${bd}의 길이의 합은 ${length(sum)}이다. 처음 마름모를 기준으로 대각선 하나를 줄이고 다른 하나를 그만큼 늘려 새 마름모를 두 개 그렸다.\n\n첫째 그림은 가로 대각선을 ${length(first)} 줄였고 처음과 넓이의 차가 ${area(firstGap)}이다. 둘째 그림은 ${direction} 대각선을 ${length(second)} 줄였고 처음과 넓이의 차가 ${area(secondGap)}이다. ${ac}와 ${bd}의 길이를 각각 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `마름모의 넓이는 두 대각선의 길이를 곱하여 반으로 나눈 값이다. 따라서 대각선의 길이를 가로와 세로로 하는 직사각형을 그리면 넓이가 두 배가 된다. 첫째 그림과 처음 그림의 직사각형은 넓이의 차가 ${area(`${firstGap}\\times2=${2 * firstGap}`)}이다.`,
      `두 직사각형의 왼쪽 아래 꼭짓점을 맞추어 포갠다. 첫째 그림에서는 가로가 ${length(first)} 줄고 세로가 ${length(first)} 늘었다. 따라서 겹친 직사각형의 가로는 줄어든 뒤의 가로이고 세로는 처음 세로이다.`,
      `처음 것에만 있는 오른쪽 띠는 폭이 ${length(first)}이고 다른 변이 겹친 부분의 세로이다. 첫째 그림에만 있는 위쪽 띠는 폭이 ${length(first)}이고 다른 변이 겹친 부분의 가로이다. 겹친 부분을 똑같이 덜어 내므로 두 띠의 넓이 차도 ${area(2 * firstGap)}이다.`,
      `두 띠의 폭을 나란히 맞추면 남는 부분의 폭도 ${length(first)}이다. 그러므로 겹친 직사각형의 가로와 세로의 차는 ${length(`${2 * firstGap}\\div${first}=${gap}`)}이다. 가로만 처음보다 ${length(first)} 짧으므로 두 길이의 합은 ${length(`${sum}-${first}=${commonSum}`)}이다.`,
      `합에서 차를 빼면 짧은 변 두 개의 길이만 남는다. 짧은 변은 ${length(`(${commonSum}-${gap})\\div2=${commonSum - gap}\\div2=${short}`)}이고 긴 변은 ${length(`${short}+${gap}=${long}`)}이다. 어느 띠가 더 넓은지는 주어지지 않아 가로와 세로를 바꾼 두 경우가 있다.`,
      ...options.flatMap((row) => row.proof),
      `남은 경우는 두 길이의 합이 ${length(`${x}+${y}=${sum}`)}이다. 처음 넓이 ${area(before)}와 비교하면 첫째 넓이 ${area(one)}는 ${area(firstGap)} ${one > before ? "크고" : "작고"} 둘째 넓이 ${area(two)}는 ${area(secondGap)} ${two > before ? "크다" : "작다"}.`,
      `세 그림 모두 두 대각선의 길이가 $0$보다 크다. 각 그림에서 가로와 세로 대각선을 서로의 한가운데에서 직각으로 만나게 그어 네 끝을 차례로 잇는다. 어느 대각선을 따라 접어도 양쪽 변이 겹치므로 네 변의 길이가 같아 마름모가 된다. 따라서 처음의 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `넓이를 두 배로 바꾸어 공통 부분을 제외한 폭 ${length(first)}인 두 띠의 넓이 차가 ${area(2 * firstGap)}임을 설명한다.`,
        `처음과 첫째 그림을 두 직사각형으로 바꾸고 넓이의 차를 두 배 했다.`,
        `처음 직사각형 오른쪽의 띠를 잘라 가로로 눕힌 뒤 첫째 그림의 위쪽 띠에 포개어 길이가 다른 부분만 비교한다.`,
        `잘라 낸 띠의 넓이 전체가 ${area(firstGap)}라고 여겨 새로 더한 띠를 빠뜨린다.`,
      ),
      mark(
        `겹친 부분의 두 길이의 합 ${length(commonSum)}와 차 ${length(gap)}에서 가능한 두 배치가 ${pairs(
          [
            [short, long],
            [long, short],
          ],
        )}임을 보이고 처음의 가로 길이를 구한다.`,
        `겹친 직사각형의 가로와 세로의 합이 ${length(commonSum)}임을 설명했다.`,
        `합 ${length(commonSum)}에 차 ${length(gap)}를 더하여 긴 변 두 개의 길이를 먼저 구한다.`,
        `첫째 그림에서 반드시 넓이가 작아진다고 생각해 가로와 세로를 한 방향으로만 배치한다.`,
      ),
      mark(
        `두 배치를 둘째 그림의 ${direction} 대각선 변화에 적용하여 차가 ${area(secondGap)}인 ${answer}만 남기고 세 마름모의 조건을 확인한다.`,
        `한 가지 배치에서 ${direction} 대각선을 ${length(second)} 줄여 두 번째 넓이를 계산했다.`,
        `둘째 그림의 차로 먼저 두 길이의 후보를 구하고 첫째 그림에서 넓이 차 ${area(firstGap)}를 확인한다.`,
        `처음 그림으로 돌아가지 않고 첫째 그림의 ${direction} 대각선에서 다시 ${length(second)}를 뺀다.`,
      ),
    ],
  };
}

export const diagonals = fifth({
  id: "reasoning-g5-reach-diagonals",
  title: "세 장의 마름모 그림",
  section,
  geometryPoints: "ABCD",
  insight:
    "넓이 차를 같은 폭의 두 띠가 남기는 차로 바꾸어 겹친 부분의 두 길이를 복원한다. 어느 쪽이 넓어진 것인지 알 수 없어 두 배치를 모두 원래대로 되돌린 뒤 다른 그림과 비교한다.",
  cases: tests.map(make),
  solve(content, figure) {
    const [total, a, da, axis, b, db] = read(
      content,
      /^처음 마름모의 가로 대각선 \$\\overline\{\\mathrm\{AC\}\}\$와 세로 대각선 \$\\overline\{\\mathrm\{BD\}\}\$의 길이의 합은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\. 처음 마름모를 기준으로 대각선 하나를 줄이고 다른 하나를 그만큼 늘려 새 마름모를 두 개 그렸다\.\n\n첫째 그림은 가로 대각선을 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ 줄였고 처음과 넓이의 차가 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$이다\. 둘째 그림은 (가로|세로) 대각선을 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ 줄였고 처음과 넓이의 차가 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$이다\. \$\\overline\{\\mathrm\{AC\}\}\$와 \$\\overline\{\\mathrm\{BD\}\}\$의 길이를 각각 구하고 그 이유를 설명하시오\.$/,
      figure,
    );
    // A whole-number first shift a and area difference force 2*a*x
    // to be integral: the difference of diagonal products is a*(2*x-total-a).
    // Do not assume a natural-number diagonal when trying every possible pair.
    const scale = 2 * Number(a),
      whole = Number(total) * scale;
    const solutions: number[][] = [];
    for (let x = 1; x < whole; x++) {
      const y = whole - x;
      const firstWidth = x - Number(a) * scale;
      const secondWidth =
        axis === "가로" ? x - Number(b) * scale : x + Number(b) * scale;
      if (firstWidth <= 0 || secondWidth <= 0 || secondWidth >= whole) continue;
      const original = x * y;
      const changed = [firstWidth, secondWidth].map((w) =>
        Math.abs(w * (whole - w) - original),
      );
      if (
        changed[0] === 2 * Number(da) * scale * scale &&
        changed[1] === 2 * Number(db) * scale * scale
      )
        solutions.push([x, y]);
    }
    if (solutions.length !== 1) throw Error("처음 대각선을 정할 수 없습니다.");
    return dimensions(
      scaled(solutions[0][0], scale),
      scaled(solutions[0][1], scale),
    );
  },
});
