import { angle } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { written } from "../foundations/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const d = (n: number) => `${n}^\\circ`;
const [AOB, AOT, TOB, COT, TOD] = ["AOB", "AOT", "TOB", "COT", "TOD"].map(
  angle,
);

function print(sum: number, reading: number) {
  return `두 직선 $\\overleftrightarrow{\\mathrm{AC}}$와 $\\overleftrightarrow{\\mathrm{BD}}$가 점 $\\mathrm{O}$에서 만난다. 반직선 $\\overrightarrow{\\mathrm{OT}}$는 예각 $${AOB}$의 두 변 사이에 있고 두 변과 겹치지 않는다. $${COT}$와 $${TOD}$를 각각 평각 이하인 쪽으로 재어 더한 값은 $${d(sum)}$이다. $${AOB}$의 크기를 구하시오. 이 합을 정확히 적은 기록에 $${COT}$가 $${d(reading)}$라고도 적혀 있다. 이 값까지 맞을 수 있는지 판단하고, 맞을 수 있다면 $${TOB}$의 크기도 구하시오. 판단의 이유를 설명하시오.`;
}

function conclusion(opening: number, other: number, possible: boolean) {
  const fixed = `$${AOB}=${d(opening)}$이다.`;
  return possible
    ? `${fixed} 기록이 맞을 수 있고 $${TOB}=${d(other)}$이다.`
    : `${fixed} 두 값을 모두 맞게 잴 수 없다.`;
}

function make(sum: number, reading: number) {
  const opening = 360 - sum;
  const first = 180 - reading;
  const other = opening - first;
  const possible = first > 0 && other > 0;
  const answer = conclusion(opening, other, possible);
  return {
    parameters: { sum, reading },
    branch: possible ? "기록 가능" : "기록 불가",
    content: print(sum, reading),
    ...response(
      answer,
      "반직선의 위치가 달라져도 두 쌍이 각각 이루는 평각의 크기는 그대로이다.",
      mark(
        `$${AOT}$와 $${COT}$는 반대 방향인 두 반직선 $\\overrightarrow{\\mathrm{OA}}$와 $\\overrightarrow{\\mathrm{OC}}$ 사이의 평각을 이룬다. 마찬가지로 $${TOB}$와 $${TOD}$도 평각을 이루므로 네 각의 합은 $360^\\circ$이다.`,
        "서로 보충하는 두 쌍 중 한 쌍을 정확히 밝혔다.",
        "두 직선에 대하여 공통 반직선과 이루는 이웃한 각을 각각 짝지어도 된다.",
        "두 기록을 맞꼭지각으로 보아 크기가 같다고 했다.",
      ),
      mark(
        `$${AOT}$와 $${TOB}$는 합쳐서 $${AOB}$가 된다. 두 평각에서 기록한 합을 빼면 $${AOB}=360^\\circ-${d(sum)}=${d(opening)}$이다.`,
        "안쪽의 두 각이 이루는 각 또는 두 평각에서 빼는 이유를 밝혔다.",
        "반직선의 위치와 관계없이 안쪽 각과 바깥쪽 각을 하나의 합으로 정리해도 된다.",
        "기록의 합을 평각 하나에서 뺐다.",
      ),
      mark(
        `기록대로라면 $${AOT}=180^\\circ-${d(reading)}=${d(first)}$이다. ${possible ? `이 값은 $0^\\circ$보다 크고 $${d(opening)}$보다 작으므로 반직선이 실제로 두 변 사이에 놓일 수 있다. 남은 각은 $${TOB}=${d(opening)}-${d(first)}=${d(other)}$이다.` : `이 값은 $${d(opening)}$ 이상이다. 반직선이 두 변 사이에 있으려면 이 각이 전체보다 작아야 하므로 기록은 맞을 수 없다.`}`,
        "한 각의 기록을 평각에서 빼어 안쪽 각을 구했다.",
        "안쪽에서 지켜야 할 범위를 바깥쪽 각의 범위로 바꾸어 비교해도 된다.",
        "계산값이 반직선의 위치 조건을 만족하는지 확인하지 않았다.",
      ),
      "안쪽 각의 범위에는 양 끝의 각이 들어가지 않는다. 끝의 값은 반직선이 각의 한 변에 겹치는 경우에만 나온다.",
    ),
  };
}

export const oppositeAngleLog = written({
  id: "reasoning-m1-lower-opposite-angle-log",
  grade: "중1",
  section: "각",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 평각으로 각 기록의 가능성 판정",
  insight:
    "두 바깥 각의 합으로 안쪽 범위를 복원하고, 개별 기록과 짝인 각이 그 범위에 놓일 수 있는지 판단한다.",
  geometryPoints: "ABCDOT",
  prerequisites: ["m1-05-01-c8"],
  cases: [
    make(304, 149),
    make(312, 132),
    make(297, 146),
    make(318, 130),
    make(322, 157),
    make(286, 104),
    make(291, 153),
    make(329, 148),
  ],
  inspect(content) {
    const [sum, reading] = readGivens(content, (s, r) => print(s, r));
    const opening = 360 - sum;
    const possible = 180 - opening < reading && reading < 180;
    return proof(
      conclusion(opening, 180 - (sum - reading), possible),
      ["$360^\\circ$", `$${AOT}$`, `$${TOD}$`],
      `$${AOB}=360^\\circ-${d(sum)}=${d(opening)}$`,
      [
        `$${AOT}=180^\\circ-${d(reading)}=${d(180 - reading)}$`,
        possible ? "두 변 사이" : "전체보다 작아야",
      ],
    );
  },
});
