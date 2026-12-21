import { angle, point, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { readGivens } from "../m2Phase2Written/readGivens";

const d = (n: number) => `${n}^\\circ`;
const [BAC, ADP, AEQ, ABX, ACY, ABC, ACB] = [
  "BAC",
  "ADP",
  "AEQ",
  "ABX",
  "ACY",
  "ABC",
  "ACB",
].map(angle);

function print(sum: number, difference: number) {
  return `그림에서 점 ${point("D")}와 점 ${point("E")}는 각각 삼각형 $\\mathrm{ABC}$의 변 $${segment("AB")}$와 변 $${segment("AC")}$의 양 끝점 사이에 있다. 직선 위의 점은 각각 ${"PDEQ".split("").map(point).join(", ")} 순서와 ${"XBCY".split("").map(point).join(", ")} 순서이다. 작은 삼각형에서 $${ADP}$와 $${AEQ}$의 합은 $${d(sum)}$이다. 큰 삼각형에서 $${ABX}$는 $${ACY}$보다 $${d(difference)}$ 크다. $${BAC}$, $${ABX}$, $${ACY}$의 크기를 각각 구하고 작은 삼각형의 각을 어떻게 이용했는지 설명하시오.`;
}

type XY = [number, number];
function along(from: XY, to: XY, t: number): XY {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

function figure(b: number, c: number) {
  const slopeB = Math.tan(((180 - b) * Math.PI) / 180);
  const slopeC = Math.tan(((180 - c) * Math.PI) / 180);
  const run = (48 * slopeC) / (slopeB + slopeC);
  const A: XY = [12 + run, 64 - slopeB * run];
  const B: XY = [12, 64];
  const C: XY = [60, 64];
  const D = along(A, B, 0.46);
  const E = along(A, C, 0.63);
  return diagram(
    {
      A,
      B,
      C,
      D,
      E,
      P: along(D, E, -0.29),
      Q: along(D, E, 1.31),
      X: [2, 64],
      Y: [70, 64],
    },
    {
      AB: ["A", "B"],
      AC: ["A", "C"],
      DE: ["D", "E"],
      BC: ["B", "C"],
      PD: { points: ["P", "D"], dash: "4 3" },
      EQ: { points: ["E", "Q"], dash: "4 3" },
      XB: { points: ["X", "B"], dash: "4 3" },
      CY: { points: ["C", "Y"], dash: "4 3" },
    },
    {
      A: "N",
      B: "S",
      C: "S",
      D: "NW",
      E: "NE",
      P: "W",
      Q: "E",
      X: "SW",
      Y: "SE",
    },
    {},
  );
}

function conclusion(apex: number, b: number, c: number) {
  return `$${BAC}=${d(apex)}$, $${ABX}=${d(b)}$, $${ACY}=${d(c)}$이다.`;
}

function make(sum: number, difference: number) {
  const apex = sum - 180;
  const b = (sum + difference) / 2;
  const c = sum - b;
  const answer = conclusion(apex, b, c);
  return {
    parameters: { sum, difference },
    branch: "공통 꼭짓점으로 외각의 합 옮기기",
    content: print(sum, difference),
    figureSpec: figure(b, c),
    ...response(
      answer,
      "작은 삼각형과 큰 삼각형에서 꼭짓점의 두 변은 같은 두 반직선 위에 있다.",
      mark(
        `$${ADP}$와 $${AEQ}$는 삼각형 $\\mathrm{ADE}$의 두 외각이다. 각 외각은 그 꼭짓점에 이웃하지 않은 두 내각의 합이므로, 두 외각을 더하면 삼각형의 세 내각에 꼭짓점 ${point("A")}의 내각을 한 번 더 더한 값이 된다. 이 꼭짓점의 각은 두 삼각형에서 같으므로 $${BAC}=${d(sum)}-180^\\circ=${d(apex)}$이다.`,
        "두 외각을 다른 두 내각의 합으로 바꾸거나 두 삼각형이 공유하는 각을 밝혔다.",
        "두 외각을 평각에서 이웃한 내각을 뺀 값으로 쓰고 남은 내각을 구해도 된다.",
        "작은 삼각형의 두 외각의 합이 언제나 평각이라고 보았다.",
      ),
      mark(
        `큰 삼각형에서도 $${ABX}$는 $${BAC}$와 $${ACB}$의 합이고, $${ACY}$는 $${BAC}$와 $${ABC}$의 합이다. 따라서 두 외각의 합은 작은 삼각형에서와 같이 $180^\\circ+${d(apex)}=${d(sum)}$이다.`,
        "큰 삼각형의 외각 한 개를 바르게 내각의 합으로 나타냈다.",
        "공통 꼭짓점의 외각이 같으므로 두 외각의 합도 같음을 이용해도 된다.",
        "그림에서 두 밑변이 평행하다고 가정하여 각을 옮겼다.",
      ),
      mark(
        `$${ABX}$에서 $${d(difference)}$를 덜어 내면 $${ACY}$와 같아진다. 두 외각의 합에서도 차를 빼면 작은 각 두 개의 합이므로 $${ACY}=(${d(sum)}-${d(difference)})\\div2=${d(c)}$이다. 여기에 차를 다시 더하면 $${ABX}=${d(b)}$이다.`,
        "합과 차를 이용해 두 외각 가운데 하나를 바르게 구했다.",
        "두 각의 평균에 차의 절반을 각각 더하고 빼도 된다.",
        "합과 차에서 구한 큰 각을 작은 각 자리에 놓았다.",
      ),
      "두 밑변의 방향이 달라도 공통 꼭짓점의 각과 세 내각의 합은 바뀌지 않는다.",
    ),
  };
}

const innerEnd = `$${BAC}$, $${ABX}$, $${ACY}$의 크기를 각각 구하고 작은 삼각형의 내각과 큰 삼각형의 외각을 어떻게 연결했는지 설명하시오.`;
const innerPrint = (smallBaseSum: number, b: number) =>
  `그림에서 점 ${point("D")}와 점 ${point("E")}는 각각 삼각형 $\\mathrm{ABC}$의 변 $${segment("AB")}$와 변 $${segment("AC")}$의 양 끝점 사이에 있다. 직선 위의 점은 각각 ${"PDEQ".split("").map(point).join(", ")} 순서와 ${"XBCY".split("").map(point).join(", ")} 순서이다. 작은 삼각형 $\\mathrm{ADE}$에서 꼭짓점 ${point("D")}와 ${point("E")}에서의 내각을 더하면 $${d(smallBaseSum)}$이다. 큰 삼각형의 외각 $${ABX}$는 $${d(b)}$이다. ${innerEnd}`;

function makeFromInner(apex: number, b: number) {
  const smallBaseSum = 180 - apex;
  const c = 180 + apex - b;
  const crown = `작은 삼각형에서 두 밑각의 합을 평각에서 빼면 공통 꼭짓점 ${point("A")}의 각은 $${d(180)}-${d(smallBaseSum)}=${d(apex)}$이다. 따라서 $${BAC}=${d(apex)}$이다.`;
  const adjacent = `직선 위에 ${point("X")}, ${point("B")}, ${point("C")}가 차례로 놓여 있으므로 $${ABC}$는 $${ABX}$와 평각을 이룬다. 따라서 $${ABC}=${d(180)}-${d(b)}=${d(180 - b)}$이다.`;
  const other = `큰 삼각형의 $${ACB}$는 남은 내각이므로 $${d(180)}-${d(apex)}-${d(180 - b)}=${d(180 - c)}$이다. 이를 다시 평각에서 빼면 $${ACY}=${d(180)}-${d(180 - c)}=${d(c)}$이다.`;
  const answer = conclusion(apex, b, c);
  return {
    parameters: { smallBaseSum, b, innerFirst: true },
    branch: "작은 내각의 합으로 공통 각을 찾고 큰 외각을 내각으로 바꾸어 계산",
    content: innerPrint(smallBaseSum, b),
    figureSpec: figure(b, c),
    ...response(
      answer,
      "작은 삼각형과 큰 삼각형에 공통으로 들어 있는 각을 먼저 정한다.",
      mark(
        crown,
        "작은 삼각형의 내각의 합으로 공통인 각을 계산했다.",
        "큰 삼각형과 작은 삼각형의 공통인 각이 어떤 반직선으로 이루어지는지 설명했다.",
        "작은 삼각형의 두 밑각의 합을 공통 각의 크기로 썼다.",
      ),
      mark(
        adjacent,
        "큰 삼각형에서 외각과 이웃한 내각의 합이 평각임을 밝혔다.",
        "두 반직선이 서로 반대 방향임을 이용해 이웃한 내각의 크기를 구했다.",
        "외각을 같은 꼭짓점의 내각과 크기가 같은 것으로 보았다.",
      ),
      mark(
        other,
        "남은 큰 삼각형의 내각을 바르게 구하거나 이를 기준으로 마지막 외각을 구했다.",
        "마지막 외각은 이웃하지 않는 두 내각의 합임을 이용해 바로 구했다.",
        "평각에서 빼지 않고 남은 내각을 외각으로 답했다.",
      ),
      answer,
    ),
  };
}

export const sharedApexTurns = illustrated({
  id: "reasoning-m1-lower-shared-apex-turns",
  grade: "중1",
  section: "삼각형의 내각과 외각",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "공통 꼭짓점으로 두 외각의 합 옮기기",
  insight:
    "두 외각을 내각으로 바꾸어 공통 꼭짓점의 각을 복원한다. 다른 밑변을 가진 삼각형에서도 그 각이 두 외각의 합을 결정한다.",
  geometryPoints: "ABCDEPQXY",
  prerequisites: ["m1-06-01-c5", "m1-06-01-c6"],
  cases: [
    make(232, 14),
    make(246, 26),
    make(218, 20),
    make(252, 18),
    make(224, 12),
    make(242, 34),
    make(258, 28),
    make(236, 32),
    ...[
      [38, 124],
      [42, 117],
      [46, 133],
      [50, 126],
      [47, 139],
      [54, 128],
      [61, 145],
      [65, 139],
    ].map(([apex, b]) => makeFromInner(apex, b)),
  ],
  inspect(content) {
    if (content.endsWith(innerEnd)) {
      const [smallBaseSum, b] = readGivens(content, innerPrint);
      const apex = 180 - smallBaseSum;
      const c = apex + (180 - b);
      return {
        figure: figure(b, c),
        ...proof(
          conclusion(apex, b, c),
          [`$${BAC}=${d(apex)}$`],
          [`$${ABC}=${d(180)}-${d(b)}=${d(180 - b)}$`],
          [`$${ACY}=${d(180)}-${d(180 - c)}=${d(c)}$`],
        ),
      };
    }
    const [sum, difference] = readGivens(content, print);
    const c = (sum - difference) / 2;
    const b = c + difference;
    const apex = 360 - (180 - b) - (180 - c) - 180;
    return {
      figure: figure(b, c),
      ...proof(
        conclusion(apex, b, c),
        [`$${BAC}=${d(sum)}-180^\\circ=${d(apex)}$`, "두 삼각형"],
        [`$180^\\circ+${d(apex)}=${d(sum)}$`, `$${ABX}$`, `$${ACY}$`],
        [
          `$${ACY}=(${d(sum)}-${d(difference)})\\div2=${d(c)}$`,
          `$${ABX}=${d(b)}$`,
        ],
      ),
    };
  },
});
