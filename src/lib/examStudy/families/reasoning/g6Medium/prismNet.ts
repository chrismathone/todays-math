import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Net = [
  first: number,
  middle: number,
  perimeter: number,
  occupied: "위" | "아래",
  edge: "AC" | "BC",
  rank: "긴" | "짧은",
];
const faces = ["가", "나", "다"];
const cm = (n: number | string) => unitNum(n, "cm");
const side = (label: string) => `\\overline{\\mathrm{${label}}}`;
const segment = (label: string) => `$${side(label)}$`;
const measured = (label: string, width: number) =>
  cm(`${side(label)}=${width}`);

function net([
  first,
  middle,
  perimeter,
  occupied,
  edge,
  rank,
]: Net): ReasoningCase {
  const last = perimeter - first - middle;
  const widths = [first, middle, last];
  const known = rank === "긴" ? Math.max(...widths) : Math.min(...widths);
  const neighbour = widths.indexOf(known);
  const onLeft = edge === "AC";
  const attach = (neighbour + (onLeft ? 1 : 2)) % 3;
  const opposite = (neighbour + (onLeft ? 2 : 1)) % 3;
  const seam = Math.abs(attach - neighbour) === 2;
  const target = occupied === "위" ? "아랫변" : "윗변";
  const other = onLeft ? "BC" : "AC";
  const end = onLeft ? "왼쪽" : "오른쪽";
  const ab = widths[attach],
    ac = widths[(attach + 2) % 3],
    bc = widths[(attach + 1) % 3];
  const answer = `직사각형 ${faces[attach]}의 ${target}, ${measured("AB", ab)}, ${measured("AC", ac)}, ${measured("BC", bc)}`;
  return {
    parameters: { first, middle, perimeter, occupied, edge, rank },
    branch: seam
      ? "띠를 접을 때 양 끝에서 만나는 변 이용"
      : "띠에서 나란한 두 옆면이 만나는 변 이용",
    content: `삼각기둥의 전개도를 만들려고 세로 길이가 같은 직사각형 가, 나, 다를 왼쪽부터 이 순서로 세로 변끼리 이어 띠를 만들었다. 가의 가로는 ${cm(first)}, 나의 가로는 ${cm(middle)}이고 한 밑면의 둘레는 ${cm(perimeter)}이다. 한 밑면은 띠의 ${occupied}쪽에 알맞게 붙였다.\n\n다른 밑면인 삼각형 $\\mathrm{ABC}$를 띠 바깥쪽에 붙인다. 점 $\\mathrm{A}$를 왼쪽, 점 $\\mathrm{B}$를 오른쪽에 두고 ${segment("AB")}를 직사각형 하나의 가로 변에 꼭 맞춘다. 삼각형에서 가장 ${rank} 변은 ${segment(edge)}이다. 어느 직사각형의 윗변 또는 아랫변에 붙여야 하는지 정하시오. 삼각형의 세 변의 길이를 구하고, 그 자리만 가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `세 직사각형을 접으면 삼각기둥의 옆면이 된다. ${occupied}쪽에는 이미 한 밑면이 있으므로 이쪽에 또 붙이면 두 밑면이 겹치고 반대쪽은 열린다. 따라서 남은 밑면은 직사각형의 ${target}에 붙여야 한다.`,
      `밑면의 세 변은 각각 옆면의 가로 변과 맞닿는다. 세 가로 길이의 합이 밑면의 둘레이므로 가와 나의 가로를 합한 ${cm(`${first}+${middle}=${first + middle}`)}를 빼면 다의 가로는 ${cm(`${perimeter}-${first + middle}=${last}`)}이다.`,
      `세 길이 ${cm(first)}, ${cm(middle)}, ${cm(last)} 중 가장 ${rank} 것은 ${cm(known)}이다. 따라서 ${measured(edge, known)}이고 이 변은 접었을 때 직사각형 ${faces[neighbour]}의 가로 변과 맞닿는다.`,
      `띠를 접으면 가의 왼쪽 끝과 다의 오른쪽 끝도 만난다. 붙일 변의 왼쪽 끝이 점 $\\mathrm{A}$이므로 ${segment("AC")}는 왼쪽 이웃과 맞닿고, 오른쪽 끝이 점 $\\mathrm{B}$이므로 ${segment("BC")}는 오른쪽 이웃과 맞닿는다.`,
      `${end} 이웃이 ${faces[neighbour]}인 직사각형은 ${faces[attach]}뿐이다. ${seam ? `펼쳤을 때 떨어져 있던 가와 다가 맞닿는 자리이다.` : `이 두 직사각형은 펼친 띠에서도 나란히 붙어 있다.`} 다른 곳에 붙이면 ${segment(edge)}의 길이와 이웃한 직사각형의 가로 길이가 달라 겹치거나 틈이 생긴다.`,
      `따라서 붙일 변은 ${measured("AB", ab)}이고 남은 ${segment(other)}는 직사각형 ${faces[opposite]}와 맞닿아 길이가 ${cm(widths[opposite])}이다. 세 변이 각각 옆면과 맞고 둘레도 ${cm(`${ab}+${ac}+${bc}=${perimeter}`)}이다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 밑면이 반대쪽에 있어야 하는 이유를 밝히고 둘레에서 다의 가로 길이 ${cm(last)}를 구한다.`,
        `맞은편인 ${target}에 붙여야 함을 설명한다.`,
        `한 밑면이 닫히는 쪽을 제외하고, 다른 쪽의 세 가로 변을 한 바퀴 따라가면 합이 ${cm(perimeter)}임을 이용한다.`,
        `이미 한 밑면이 있는 ${occupied}쪽에 나머지 밑면도 붙인다.`,
      ),
      mark(
        `${segment(edge)}의 길이는 ${cm(known)}이므로 붙일 자리의 ${end} 이웃이 ${faces[neighbour]}임을 밝히고 직사각형 ${faces[attach]}를 고른다.`,
        `가장 ${rank} 변 ${segment(edge)}와 맞닿을 옆면이 ${faces[neighbour]}임을 찾는다.`,
        `직사각형 가, 나, 다에 붙여 보았을 때 점 $\\mathrm{${edge[0]}}$에서 만날 이웃의 길이를 각각 적어 ${cm(known)}가 되는 경우를 고른다.`,
        `${segment(edge)}와 ${segment("AB")}를 혼동하여 ${faces[neighbour]}에 직접 붙인다.`,
      ),
      mark(
        `${segment("AB")}와 ${segment(other)}의 길이를 대응하는 옆면에서 찾고 양 끝의 이웃과 둘레를 검산한다.`,
        `붙이는 변의 길이 ${cm(ab)}를 맞게 쓰지만 다른 끝에서 만나는 옆면을 확인하지 않는다.`,
        `합동인 두 삼각형 밑면을 겹쳐 보아 대응하는 세 변과 각 옆면의 가로 길이가 일치함을 보인다.`,
        `점 $\\mathrm{A}$와 점 $\\mathrm{B}$의 위치를 바꾸어 ${segment("AC")}와 ${segment("BC")}의 길이를 뒤바꾼다.`,
      ),
    ],
  };
}

const strips: Net[] = [
  [3, 4, 12, "위", "AC", "긴"],
  [6, 5, 15, "위", "BC", "긴"],
  [6, 7, 17, "위", "AC", "짧은"],
  [5, 6, 19, "위", "BC", "짧은"],
  [7, 5, 21, "아래", "AC", "긴"],
  [8, 6, 21, "아래", "BC", "긴"],
  [8, 9, 23, "아래", "AC", "짧은"],
  [7, 10, 25, "아래", "BC", "짧은"],
  [7, 4, 19, "위", "BC", "짧은"],
  [5, 7, 18, "아래", "AC", "긴"],
  [9, 6, 26, "아래", "BC", "긴"],
  [8, 7, 24, "아래", "AC", "짧은"],
  [9, 12, 29, "아래", "BC", "짧은"],
  [9, 5, 22, "위", "AC", "긴"],
  [7, 11, 27, "위", "BC", "긴"],
  [8, 13, 31, "위", "AC", "짧은"],
];

export const prismNetFamily = sixth({
  id: "reasoning-g6-prism-net",
  section: "1-2-3 각기둥의 전개도",
  title: "세 옆면에 꼭 맞게 삼각형 붙이기",
  geometryPoints: "ABC",
  insight:
    "띠의 양 끝이 접으면 이웃한다는 점과 밑면이 닫힐 방향을 함께 고려하고, 한 꼭짓점에서 맞닿는 두 변의 길이를 이용해 붙일 자리를 결정한다.",
  cases: strips.map(net),
  solve(content, figure) {
    const [a, b, p, placed, rank, edge] = readPrompt(
      content,
      /^삼각기둥의 전개도를 만들려고 세로 길이가 같은 직사각형 가, 나, 다를 왼쪽부터 이 순서로 세로 변끼리 이어 띠를 만들었다\. 가의 가로는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 나의 가로는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이고 한 밑면의 둘레는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\. 한 밑면은 띠의 (위|아래)쪽에 알맞게 붙였다\.\n\n다른 밑면인 삼각형 \$\\mathrm\{ABC\}\$를 띠 바깥쪽에 붙인다\. 점 \$\\mathrm\{A\}\$를 왼쪽, 점 \$\\mathrm\{B\}\$를 오른쪽에 두고 \$\\overline\{\\mathrm\{AB\}\}\$를 직사각형 하나의 가로 변에 꼭 맞춘다\. 삼각형에서 가장 (긴|짧은) 변은 \$\\overline\{\\mathrm\{(AC|BC)\}\}\$이다\. 어느 직사각형의 윗변 또는 아랫변에 붙여야 하는지 정하시오\. 삼각형의 세 변의 길이를 구하고, 그 자리만 가능한 이유를 설명하시오\.$/,
      figure,
    );
    // Test each of the six horizontal attachment sites. Walk around the
    // folded rim from A through B and C, comparing the labelled side.
    const answers: string[] = [];
    for (let third = 1; third < Number(p); third++) {
      const widths = [Number(a), Number(b), third];
      if (
        widths.reduce((sum, w) => sum + w) !== Number(p) ||
        2 * Math.max(...widths) >= Number(p)
      )
        continue;
      for (const top of [true, false]) {
        if (top === (placed === "위")) continue;
        for (const face of faces) {
          const [ab, bc, ca] = widths;
          const length = edge === "AC" ? ca : bc;
          if (widths.every((w) => (rank === "긴" ? w <= length : w >= length)))
            answers.push(
              `직사각형 ${face}의 ${top ? "윗변" : "아랫변"}, ${measured("AB", ab)}, ${measured("AC", ca)}, ${measured("BC", bc)}`,
            );
          widths.push(widths.shift()!);
        }
      }
    }
    if (answers.length !== 1)
      throw Error("밑면을 붙일 곳이 하나로 정해지지 않습니다.");
    return answers[0];
  },
});
