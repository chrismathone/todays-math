import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { applicationSection } from "../m2Bridge/common";
import { readGivens } from "../m2Phase2Written/readGivens";
import { roman, segment } from "../m2Plane/common";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";

const [AB, AD, AI, CD, EF, EH] = ["AB", "AD", "AI", "CD", "EF", "EH"].map(
  segment,
);
const ABCD = roman("ABCD");
const EFGH = roman("EFGH");

function prompt(
  width: number,
  height: number,
  maskWidth: number,
  maskHeight: number,
  gap: number,
  speed: number,
) {
  return `그림은 직사각형 $${ABCD}$ 모양의 벽이다. 벽의 안쪽에 있는 직사각형 $${EFGH}$는 칠하지 않는 창이다. 길이의 단위는 센티미터이다. 선분 $${AB}$, $${AD}$, $${EF}$, $${EH}$, $${AI}$의 길이는 차례로 $${width}$, $${height}$, $${maskWidth}$, $${maskHeight}$, $${gap}$이다. 창의 가로변과 벽의 가로변은 서로 평행하고, 점 $${roman("I")}$의 높이는 창의 아랫변과 같다. 아래에서 칠하면 변 $${AB}$부터 위로, 위에서 칠하면 변 $${CD}$부터 아래로 칠한다. 두 방법 모두 벽의 가로 전체를 따라 칠하는 경계가 수평을 유지하며 매초 $${speed}$ 센티미터씩 움직인다. 경계가 창을 지나갈 때도 속력은 같다. 처음에는 벽을 전혀 칠하지 않았다. 각 방법으로 칠할 수 있는 전체 넓이의 절반을 칠하는 데 걸리는 시간을 구하고 어느 방법이 더 빠른지 판단하시오.`;
}

function figure(
  width: number,
  height: number,
  maskWidth: number,
  maskHeight: number,
  gap: number,
) {
  const left = (width - maskWidth) / 2;
  const right = left + maskWidth;
  const top = height - gap - maskHeight;
  const bottom = height - gap;
  return diagram(
    {
      A: [0, height],
      B: [width, height],
      C: [width, 0],
      D: [0, 0],
      E: [left, bottom],
      F: [right, bottom],
      G: [right, top],
      H: [left, top],
      I: [0, bottom],
    },
    {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      EF: ["E", "F"],
      FG: ["F", "G"],
      GH: ["G", "H"],
      HE: ["H", "E"],
      IE: { points: ["I", "E"], dash: "5 4" },
    },
    {
      A: "SW",
      B: "SE",
      C: "NE",
      D: "NW",
      E: "SE",
      F: "SE",
      G: "NE",
      H: "NW",
      I: "W",
    },
    {},
  );
}

const result = (up: number, down: number) =>
  `아래에서 칠하면 $${up}$초, 위에서 칠하면 $${down}$초 걸린다. ${up === down ? "두 방법에 걸리는 시간은 같다." : up < down ? "아래에서 칠하는 방법이 더 빠르다." : "위에서 칠하는 방법이 더 빠르다."}`;

function make(
  width: number,
  height: number,
  maskWidth: number,
  maskHeight: number,
  gap: number,
  speed: number,
) {
  const activeWidth = width - maskWidth;
  const windowTop = gap + maskHeight;
  const total = width * height - maskWidth * maskHeight;
  const half = total / 2;
  const lower = width * gap;
  const upper = lower + activeWidth * maskHeight;
  const below = half < lower;
  const above = half > upper;
  const cut = below
    ? half / width
    : above
      ? windowTop + (half - upper) / width
      : gap + (half - lower) / activeWidth;
  const up = cut / speed;
  const down = (height - cut) / speed;
  const answer = result(up, down);
  const equation = below
    ? `${width}h=${half}`
    : above
      ? `${upper}+${width}(h-${windowTop})=${half}`
      : `${lower}+${activeWidth}(h-${gap})=${half}`;
  return {
    parameters: { width, height, maskWidth, maskHeight, gap, speed },
    branch: below
      ? "절반 높이가 창보다 낮음"
      : above
        ? "절반 높이가 창보다 높음"
        : "절반 높이가 창의 높이 범위 안에 있음",
    content: prompt(width, height, maskWidth, maskHeight, gap, speed),
    figureSpec: figure(width, height, maskWidth, maskHeight, gap),
    ...response(
      answer,
      "칠하는 높이에 따라 새로 칠하는 띠에서 창이 차지하는 폭이 달라진다.",
      mark(
        `칠할 수 있는 전체 넓이는 바깥 직사각형 넓이에서 창 넓이를 뺀 $${width}\\times${height}-${maskWidth}\\times${maskHeight}=${total}$ 제곱센티미터이다. 절반은 $${half}$ 제곱센티미터이다. 아래에서 칠한 높이를 $h$ 센티미터라 한다. 경계가 창의 아래에 있을 때 칠한 띠의 가로 길이는 $${width}$ 센티미터이고, 창의 높이 범위 안에서는 창의 가로를 뺀 $${activeWidth}$ 센티미터이다. 경계가 창의 위로 올라가면 띠의 가로 길이는 다시 $${width}$ 센티미터이다.`,
        "창을 빼서 칠할 수 있는 전체 넓이나 창과 나란한 높이에서 새로 칠하는 띠의 길이를 구했다.",
        "창의 양쪽으로 나뉘는 띠를 각각 계산해 합해도 된다.",
        "창의 높이를 지나는 동안 벽의 가로 전체를 칠한다고 보았다.",
      ),
      mark(
        `창의 아랫변 높이 $h=${gap}$에서는 $${lower}$ 제곱센티미터를 칠했고, 윗변 높이 $h=${windowTop}$에서는 $${upper}$ 제곱센티미터를 칠했다. 각 구간에서 넓이는 $h$에 대한 일차함수이고, 칠할 띠의 길이가 양수라 전체에서 계속 증가한다. 절반인 $${half}$를 두 경계의 넓이와 비교하면 경계는 ${below ? "창보다 낮은 곳" : above ? "창보다 높은 곳" : "창의 아랫변부터 윗변까지의 높이 범위"}에 있다. 그 구간에서 $${equation}$을 풀면 $h=${cut}$이다. 이 높이는 해당 구간에 속하며, 식에 넣으면 칠한 넓이가 $${half}$ 제곱센티미터이다.`,
        "창의 아래나 위 경계까지 칠한 넓이 중 하나를 구했다.",
        "창의 높이 범위에서 잘려 나가는 창 면적을 전체 직사각형의 해당 부분에서 빼도 된다.",
        "경계의 높이를 구하고 그 높이가 사용한 식이 성립하는 구간에 속하는지 확인하지 않았다.",
      ),
      "넓이가 절반인 경계 하나가 정해지면 위에서 칠하는 데 필요한 거리도 정해진다.",
      mark(
        `같은 수평 경계에 대해 아래쪽과 위쪽의 칠할 수 있는 넓이를 더하면 전체 넓이이다. 아래쪽 넓이가 정확히 절반인 $h=${cut}$에서 위쪽 넓이도 절반이다. 아래에서 칠하는 경계는 $${cut}$ 센티미터, 위에서 칠하는 경계는 $${height}-${cut}=${height - cut}$ 센티미터 움직인다. 두 이동 거리를 같은 속력 $${speed}$로 나누면 각각 $${up}$초와 $${down}$초이다. 두 거리는 모두 양수이고 벽의 높이보다 짧으므로 실제로 벽 안에서 절반을 칠한다. ${answer}`,
        "같은 경계에서 위쪽도 절반이거나, 위에서 움직인 거리가 전체 높이와 아래쪽 높이의 차임을 보였다.",
        "위쪽에서 출발한 높이를 따로 놓고 넓이식을 세워 절반이 되는 높이를 구해도 된다.",
        "위와 아래의 절반 넓이가 같으므로 두 이동 거리도 같다고 판단했다.",
      ),
    ),
  };
}

function unequalPrompt(
  width: number,
  height: number,
  maskWidth: number,
  maskHeight: number,
  gap: number,
  up: number,
  down: number,
) {
  return prompt(width, height, maskWidth, maskHeight, gap, up).replace(
    `두 방법 모두 벽의 가로 전체를 따라 칠하는 경계가 수평을 유지하며 매초 $${up}$ 센티미터씩 움직인다.`,
    `벽의 가로 전체를 따라 칠하는 경계가 수평을 유지하며, 아래에서 칠할 때는 매초 $${up}$ 센티미터, 위에서 칠할 때는 매초 $${down}$ 센티미터씩 움직인다.`,
  );
}

function makeUnequal(
  width: number,
  height: number,
  maskWidth: number,
  maskHeight: number,
  gap: number,
  upSpeed: number,
  downSpeed: number,
) {
  const source = make(width, height, maskWidth, maskHeight, gap, 1);
  const half = (width * height - maskWidth * maskHeight) / 2;
  const lower = width * gap;
  const upper = lower + (width - maskWidth) * maskHeight;
  const cut =
    half <= lower
      ? half / width
      : half >= upper
        ? gap + maskHeight + (half - upper) / width
        : gap + (half - lower) / (width - maskWidth);
  const up = cut / upSpeed,
    down = (height - cut) / downSpeed;
  const compare = `같은 수평 경계의 양쪽 넓이가 각각 절반이다. 아래쪽에서의 이동 거리는 $${cut}$ 센티미터이고, 위쪽에서의 이동 거리는 $${height}-${cut}=${height - cut}$ 센티미터이다. 이번에는 두 속력이 다르므로 각각 $${upSpeed}$와 $${downSpeed}$로 나누어야 한다. 아래쪽은 $${up}$초, 위쪽은 $${down}$초이다.`;
  return {
    ...source,
    parameters: {
      width,
      height,
      maskWidth,
      maskHeight,
      gap,
      upSpeed,
      downSpeed,
    },
    branch:
      "같은 절반 경계까지 서로 다른 속력으로 움직여 걸린 시간을 따로 비교",
    content: unequalPrompt(
      width,
      height,
      maskWidth,
      maskHeight,
      gap,
      upSpeed,
      downSpeed,
    ),
    ...response(
      result(up, down),
      source.steps[0],
      source.methods[0],
      source.methods[1],
      mark(
        compare,
        "양쪽 이동 거리 중 하나를 해당 속력으로 나누어 시간을 구했다.",
        "위아래를 각각 출발점으로 놓고 걸린 시간마다 칠한 넓이를 계산했다.",
        "거리만 비교하고 속력이 서로 다름을 반영하지 않았다.",
      ),
      result(up, down),
    ),
  };
}

export const maskedWall = illustrated({
  id: "reasoning-m2-lower-masked-wall",
  grade: "중2",
  section: applicationSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "창이 있는 벽을 위와 아래에서 반씩 칠하기",
  insight:
    "칠하는 띠의 가로 길이가 창의 아래와 위에서 바뀐다. 절반 넓이의 수평 경계 하나를 구해 양쪽 방법에서 필요한 이동 거리를 비교한다.",
  geometryPoints: "ABCDEFGHI",
  prerequisites: ["m2-04-03-c2", "m2-04-03-c4"],
  cases: [
    make(16, 14, 8, 8, 2, 2),
    make(18, 11, 6, 3, 7, 1),
    make(20, 12, 10, 4, 1, 1),
    make(16, 16, 8, 8, 4, 2),
    make(20, 13, 10, 6, 5, 1),
    make(24, 16, 12, 8, 2, 2),
    make(20, 15, 10, 8, 3, 1),
    make(24, 14, 8, 8, 5, 2),
    makeUnequal(16, 14, 8, 8, 2, 2, 4),
    makeUnequal(20, 12, 10, 4, 1, 2, 1),
    makeUnequal(24, 16, 12, 8, 2, 3, 2),
    makeUnequal(24, 14, 8, 8, 5, 2, 1),
  ],
  inspect(content) {
    if (content.includes("아래에서 칠할 때는 매초")) {
      const [width, height, maskWidth, maskHeight, gap, upSpeed, downSpeed] =
        readGivens(content, unequalPrompt);
      const half = (width * height - maskWidth * maskHeight) / 2;
      const area = (cut: number) =>
        width * cut - maskWidth * Math.min(Math.max(0, cut - gap), maskHeight);
      const cut = Array.from(
        { length: 4 * height - 1 },
        (_, i) => (i + 1) / 4,
      ).find((h) => area(h) === half);
      requireCondition(
        cut !== undefined &&
          upSpeed !== downSpeed &&
          upSpeed > 0 &&
          downSpeed > 0,
      );
      const up = cut / upSpeed,
        down = (height - cut) / downSpeed;
      return {
        figure: figure(width, height, maskWidth, maskHeight, gap),
        ...proof(
          result(up, down),
          `$${width}\\times${height}-${maskWidth}\\times${maskHeight}=${2 * half}$`,
          `$h=${cut}$`,
          [`$${upSpeed}$`, `$${downSpeed}$`, `$${up}$초`, `$${down}$초`],
        ),
      };
    }
    const [width, height, maskWidth, maskHeight, gap, speed] = readGivens(
      content,
      prompt,
    );
    requireCondition(
      maskWidth > 0 &&
        maskWidth < width &&
        maskHeight > 0 &&
        gap > 0 &&
        gap + maskHeight < height &&
        speed > 0,
    );
    const half = (width * height - maskWidth * maskHeight) / 2;
    const heightAtHalf = (firstGap: number) => {
      let remaining = half;
      let climbed = 0;
      for (const [span, breadth] of [
        [firstGap, width],
        [maskHeight, width - maskWidth],
        [height - firstGap - maskHeight, width],
      ]) {
        if (remaining <= span * breadth) return climbed + remaining / breadth;
        remaining -= span * breadth;
        climbed += span;
      }
      throw Error("칠할 수 있는 넓이를 확인하세요.");
    };
    const up = heightAtHalf(gap) / speed;
    const down = heightAtHalf(height - gap - maskHeight) / speed;
    requireCondition(
      up > 0 && down > 0 && up * speed + down * speed === height,
    );
    return {
      figure: figure(width, height, maskWidth, maskHeight, gap),
      ...proof(
        result(up, down),
        `$${width}\\times${height}-${maskWidth}\\times${maskHeight}=${2 * half}$`,
        `$h=${up * speed}$`,
        [`$${up}$초`, `$${down}$초`],
      ),
    };
  },
});
