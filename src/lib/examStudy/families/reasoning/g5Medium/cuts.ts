import type { ReasoningCase } from "../types";
import { fifth, mark, read } from "../g5Depth/common";
const cm = (n: number) => `$${n}\\,\\mathrm{cm}$`;
const solution = (height: number, l: number, r: number) =>
  `자른 선 한 개의 길이 ${cm(height)}, 왼쪽 조각의 둘레 ${cm(l)}, 오른쪽 조각의 둘레 ${cm(r)}`;
const cases = [
  [8, 9, 5, 2],
  [10, 7, 6, 4],
  [9, 8, 6, 3],
  [12, 11, 7, 2],
  [15, 10, 7, 2],
  [11, 8, 9, 3],
  [14, 11, 8, 2],
  [18, 12, 10, 6],
  [16, 13, 5, 3],
  [17, 12, 6, 5],
  [10, 14, 6, 2],
  [9, 5, 4, 3],
  [12, 9, 4, 3],
  [14, 10, 6, 4],
  [15, 8, 9, 2],
  [13, 7, 8, 5],
];
function make([h, m, r, v]: number[], i: number): ReasoningCase {
  const times = i % 2 === 0;
  const l = times ? r * v : r + v,
    w = l + m + r;
  const outside = 2 * (h + w),
    total = outside + 4 * h,
    mid = 2 * (m + h),
    left = 2 * (l + h),
    right = 2 * (r + h);
  const comparison = times
    ? `가로의 $${v}$배이다`
    : `가로보다 ${cm(v)} 더 길다`;
  return {
    parameters: { h, m, r, v, times },
    branch: times ? "배 관계" : "차이",
    content: `둘레가 ${cm(outside)}인 직사각형 색종이에 위쪽 변에서 아래쪽 변까지 세로로 곧은 선 두 개를 그었다. 두 선을 따라 잘랐더니 왼쪽, 가운데, 오른쪽에 직사각형이 하나씩 생겼다.\n\n세 조각의 둘레의 합은 ${cm(total)}이고 가운데 조각의 둘레는 ${cm(mid)}이다. 왼쪽 조각의 가로는 오른쪽 조각의 ${comparison}. 자른 선 한 개의 길이, 왼쪽 조각의 둘레, 오른쪽 조각의 둘레를 각각 구하고 그 과정을 설명하세요.`,
    answer: solution(h, left, right),
    steps: [
      `원래 색종이의 바깥쪽 변은 잘라도 길이의 합이 달라지지 않는다. 자른 선 하나가 그 왼쪽 조각과 오른쪽 조각에 각각 한 번씩 새로 생기므로, 두 선을 따라 자르면 세로 길이의 $2\\times2=4$배만큼 둘레의 합이 늘어난다.`,
      `늘어난 길이는 $${total}-${outside}=${4 * h}$이므로 세로는 $${4 * h}\\div4=${h}$이다. 따라서 자른 선 한 개의 길이는 ${cm(h)}이다.`,
      `직사각형의 둘레를 $2$로 나누면 가로와 세로의 합이 된다. 원래 색종이의 가로는 $${outside}\\div2-${h}=${w}$이고 가운데 조각의 가로는 $${mid}\\div2-${h}=${m}$이므로 양쪽 조각의 가로의 합은 $${w}-${m}=${l + r}$이다.`,
      times
        ? `오른쪽 조각의 가로를 한 몫으로 보면 왼쪽은 $${v}$몫이므로 양쪽을 합하면 $${v}+1=${v + 1}$몫이다. 오른쪽 가로는 $${l + r}\\div${v + 1}=${r}$, 왼쪽 가로는 $${r}\\times${v}=${l}$이다.`
        : `왼쪽이 더 긴 만큼을 합에서 빼면 오른쪽 가로의 두 배가 남는다. 오른쪽 가로는 $(${l + r}-${v})\\div2=${r}$, 왼쪽 가로는 $${r}+${v}=${l}$이다.`,
      `왼쪽 조각의 둘레는 $(${l}+${h})\\times2=${left}$이므로 ${cm(left)}이고 오른쪽 조각의 둘레는 $(${r}+${h})\\times2=${right}$이므로 ${cm(right)}이다.`,
      `세 조각의 둘레를 더하면 $${left}+${mid}+${right}=${total}$이다. 다시 붙였을 때 가로는 $${l}+${m}+${r}=${w}$이므로 전체 둘레도 $(${w}+${h})\\times2=${outside}$로 처음과 같다.`,
    ],
    methods: [
      mark(
        `자른 두 선이 각각 두 번씩 더해진 것을 설명하여 세로를 ${cm(h)}로 구한다.`,
        "둘레가 늘어난 양을 구했으나 자른 면이 각각 두 조각에 생김을 설명하지 못했다.",
        "조각을 다시 붙인다고 생각하여 없어진 변 네 개의 길이를 구한다.",
        "두 선을 그었으므로 늘어난 길이를 $2$로만 나눈다.",
      ),
      mark(
        `양쪽 가로의 합 ${cm(l + r)}와 ${times ? "배 관계" : "길이의 차"}를 이용하여 가로를 ${cm(l)}, ${cm(r)}로 나누고 세로를 반영하여 두 둘레를 구한다.`,
        "양쪽 조각의 가로의 합을 구했으나 두 가로를 나누거나 둘레로 바꾸지 못했다.",
        "양쪽 둘레의 합에서 공통으로 들어 있는 세로 네 변을 덜어 낸 뒤 가로의 관계를 적용한다.",
        "가로끼리의 관계가 두 둘레에도 그대로 성립한다고 여긴다.",
      ),
    ],
  };
}
export const cuts = fifth({
  id: "reasoning-g5-cut-perimeters",
  difficulty: "심화중",
  section: "1-6-1 정다각형과 사각형의 둘레",
  title: "두 번 자른 색종이의 둘레 되찾기",
  insight:
    "자른 곳에서 늘어나는 변의 수를 세고, 공통인 세로를 빼낸 뒤 남은 두 가로에만 길이 조건을 적용한다.",
  cases: cases.map(make),
  solve(text, figure) {
    const [a, b, c, ratio, delta] = read(
      text,
      /^둘레가 \$(\d+)\\,\\mathrm\{cm\}\$인 직사각형 색종이에 위쪽 변에서 아래쪽 변까지 세로로 곧은 선 두 개를 그었다\. 두 선을 따라 잘랐더니 왼쪽, 가운데, 오른쪽에 직사각형이 하나씩 생겼다\.\n\n세 조각의 둘레의 합은 \$(\d+)\\,\\mathrm\{cm\}\$이고 가운데 조각의 둘레는 \$(\d+)\\,\\mathrm\{cm\}\$이다\. 왼쪽 조각의 가로는 오른쪽 조각의 (?:가로의 \$(\d+)\$배이다|가로보다 \$(\d+)\\,\\mathrm\{cm\}\$ 더 길다)\. 자른 선 한 개의 길이, 왼쪽 조각의 둘레, 오른쪽 조각의 둘레를 각각 구하고 그 과정을 설명하세요\.$/,
      figure,
    );
    if (!(
      +a > 0 &&
      +a < 300 &&
      +b > +a &&
      +b < 3 * +a &&
      +c > 0 &&
      +c < +a &&
      +(ratio || delta) > 0
    ))
      throw Error("길이 조건");
    // Compare the outside to the centre piece first. Heights cancel, so
    // no assumption about integer centimetres is needed to recover the widths.
    const ends = (+a - +c) / 2;
    const r = ratio ? ends / (+ratio + 1) : (ends - +delta) / 2,
      l = ends - r;
    const h = (+b - +c - 2 * l - 2 * r) / 4,
      m = +c / 2 - h;
    if (
      Math.min(h, m, l, r) <= 0 ||
      2 * (h + l + m + r) !== +a ||
      2 * (h + l) + 2 * (h + r) + +c !== +b
    )
      throw Error("자른 색종이 조건 불일치");
    return solution(h, 2 * (h + l), 2 * (h + r));
  },
});
