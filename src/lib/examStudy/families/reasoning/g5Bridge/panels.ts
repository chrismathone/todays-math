import type { ReasoningCase } from "../types";
import { fifth, mark, read } from "../g5Depth/common";
import { cm, firstCommon } from "./common";

type Panel = [upper: number, lower: number, gap: number, margins: boolean];

const layouts: Panel[] = [
  [3, 5, 1, false],
  [4, 5, 2, false],
  [3, 5, 3, false],
  [5, 9, 1, false],
  [5, 11, 3, false],
  [7, 9, 3, false],
  [2, 3, 2, true],
  [4, 5, 1, true],
  [3, 5, 2, true],
  [7, 11, 1, true],
  [5, 7, 3, true],
  [8, 13, 2, true],
];

function make([upper, lower, gap, margins]: Panel): ReasoningCase {
  const up = upper + gap;
  const down = lower + gap;
  const { first, proof } = firstCommon(up, down);
  const width = first + (margins ? gap : -gap);
  const top = first / up;
  const bottom = first / down;
  const edge = margins
    ? "판의 왼쪽 끝과 오른쪽 끝에도 같은 간격을 둔다"
    : "첫 그림의 왼쪽 끝과 마지막 그림의 오른쪽 끝을 각각 판의 양 끝에 맞춘다";
  const answer = `판의 가로 ${cm(width)}, 윗줄 $${top}$장, 아랫줄 $${bottom}$장`;
  const check = (side: string, tile: number, count: number) => {
    const spaces = count + (margins ? 1 : -1);
    return `${side}은 빈 곳이 $${count}${margins ? "+" : "-"}1=${spaces}$(군데)이므로 실제 가로는 $${tile}\\times${count}+${gap}\\times${spaces}=${tile * count}+${gap * spaces}=${width}\\,\\mathrm{cm}$이다.`;
  };
  return {
    parameters: { upper, lower, gap, margins },
    branch: margins ? "take-off-one-space" : "complete-one-space",
    content: `전시판에 그림을 위아래 두 줄로 붙인다. 윗줄 그림의 가로는 모두 ${cm(upper)}, 아랫줄 그림의 가로는 모두 ${cm(lower)}이다. 두 줄 모두 이웃한 그림 사이는 ${cm(gap)}씩 띄우고 ${edge}.\n\n이렇게 꾸밀 수 있는 가장 짧은 전시판의 가로와 각 줄에 붙인 그림 수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `그림 한 장과 바로 오른쪽의 빈 곳 한 군데를 묶으면 같은 줄에서는 묶음마다 길이가 같다. ${margins ? "맨 왼쪽의 빈 곳은 어느 그림에도 짝지어지지 않는다." : "각 줄의 마지막 그림에만 짝이 되는 빈 곳이 없다."}`,
      margins
        ? `각 줄에서 왼쪽의 빈 곳 ${cm(gap)}를 빼면 맨 마지막 그림까지 한 장에 한 군데씩 빈 곳이 딸린다. 두 줄에서 같은 길이를 뺐으므로 남은 길이도 같다.`
        : `각 줄의 오른쪽 끝에 ${cm(gap)}만큼 빈 곳을 덧붙이면 맨 마지막 그림에도 빈 곳이 딸린다. 두 줄에 같은 길이를 더했으므로 늘어난 길이도 같다.`,
      `윗줄 한 묶음의 길이는 $${upper}+${gap}=${up}\\,\\mathrm{cm}$이고 아랫줄 한 묶음의 길이는 $${lower}+${gap}=${down}\\,\\mathrm{cm}$이다. 두 줄 모두 묶음이 온전히 들어가야 하므로 조정한 길이를 $\\mathrm{cm}$ 단위로 나타낸 수는 $${up}$과 $${down}$의 공배수이다.`,
      `${proof} 따라서 최소공배수는 $${first}$이다. 어느 판이든 똑같이 ${cm(gap)}를 ${margins ? "뺐으므로" : "더했으므로"} 조정한 길이가 가장 짧을 때 원래 판도 가장 짧다.`,
      `원래 판의 가로는 $${first}${margins ? "+" : "-"}${gap}=${width}\\,\\mathrm{cm}$이다. 한 묶음마다 그림이 한 장씩 있으므로 윗줄에는 $${first}\\div${up}=${top}$(장), 아랫줄에는 $${first}\\div${down}=${bottom}$(장)이 들어간다.`,
      check("윗줄", upper, top),
      check("아랫줄", lower, bottom),
      `두 줄 모두 처음에 정한 간격과 양 끝의 조건에 맞으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `그림과 빈 곳을 짝지어 ${margins ? "왼쪽에서" : "오른쪽에"} ${cm(gap)}를 ${margins ? "빼야" : "더해야"} 하는 까닭을 설명한다.`,
        `그림 사이의 빈 곳이 그림 수보다 하나 적다는 점을 찾지만 양 끝을 어떻게 처리할지 밝히지 않는다.`,
        `그림 한 장으로 시작한 두 줄의 길이를 각각 ${cm(upper + (margins ? 2 * gap : 0))}, ${cm(lower + (margins ? 2 * gap : 0))}로 구하고 한 장을 늘릴 때 더하는 길이를 찾는다.`,
        `그림이 $${top}$장인 윗줄에 빈 곳도 $${top}$군데라고 센다.`,
      ),
      mark(
        `$${up}$과 $${down}$의 최소공배수가 $${first}$인 근거와 함께 가로 ${cm(width)}와 두 줄의 장수를 확인한다.`,
        `바꾼 길이 ${cm(first)}를 찾지만 원래 판의 가로나 두 줄의 장수 중 일부를 빠뜨린다.`,
        `윗줄은 ${cm(up)}씩, 아랫줄은 ${cm(down)}씩 늘리며 실제 길이를 적고 처음 같아질 때까지의 장수를 센다.`,
        `${cm(first)}를 그대로 판의 가로로 답하여 한쪽 끝의 ${cm(gap)}를 반영하지 않는다.`,
      ),
    ],
  };
}

export const panels = fifth({
  id: "reasoning-g5-bridge-panels",
  section: "1-2-5 공배수와 최소공배수",
  title: "두 줄로 꾸민 전시판",
  difficulty: "심화중",
  insight:
    "양 끝에 남기는 공간에 따라 그림과 빈 곳의 개수가 달라진다. 양쪽 줄을 같은 만큼 조정하여 묶음의 길이를 비교한 뒤 원래 길이로 되돌린다.",
  cases: layouts.map(make),
  solve(content, figure) {
    const [a, b, g, ends] = read(
      content,
      /^전시판에 그림을 위아래 두 줄로 붙인다\. 윗줄 그림의 가로는 모두 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 아랫줄 그림의 가로는 모두 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\. 두 줄 모두 이웃한 그림 사이는 \$([1-9])\\,\\mathrm\{cm\}\$씩 띄우고 (판의 왼쪽 끝과 오른쪽 끝에도 같은 간격을 둔다|첫 그림의 왼쪽 끝과 마지막 그림의 오른쪽 끝을 각각 판의 양 끝에 맞춘다)\.\n\n이렇게 꾸밀 수 있는 가장 짧은 전시판의 가로와 각 줄에 붙인 그림 수를 구하고 그 이유를 설명하시오\.$/,
      figure,
    );
    const edge = ends.startsWith("판의") ? 2 * Number(g) : 0;
    // Add just one picture to the shorter row, retaining its original end spaces.
    let x = Number(a) + edge,
      y = Number(b) + edge,
      top = 1,
      bottom = 1;
    while (x !== y) {
      if (x < y) {
        x += Number(a) + Number(g);
        top++;
      } else {
        y += Number(b) + Number(g);
        bottom++;
      }
    }
    return `판의 가로 ${cm(x)}, 윗줄 $${top}$장, 아랫줄 $${bottom}$장`;
  },
});
