import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { criteria, segment } from "../m2Plane/common";
import { point } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const tex = String.raw;
const [P, Q] = [..."PQ"].map(point);
const [AB, DC, AD, BC, AP, PB, DQ, QC, PQ] = [
  "AB",
  "DC",
  "AD",
  "BC",
  "AP",
  "PB",
  "DQ",
  "QC",
  "PQ",
].map(segment);
const [ABCD, APQD, PBCQ] = ["ABCD", "APQD", "PBCQ"].map(point);
const cm = (n: number) => tex`${n}\,\mathrm{cm}`;

function prompt(total: number, difference: number) {
  return `평행사변형 $${ABCD}$에서 변 $${AB}$의 길이는 $${total}$ 센티미터이다. 변 $${AB}$의 내부에 점 $${P}$를, 변 $${DC}$의 내부에 점 $${Q}$를 잡고 선분 $${PQ}$를 긋는다. 사각형 $${APQD}$와 $${PBCQ}$가 둘 다 평행사변형이고 두 둘레의 차가 $${difference}$ 센티미터가 되도록 하려 한다. 가능한 $${AP}$의 길이를 모두 구하고, 각 길이에서 $${Q}$의 위치와 두 사각형이 조건을 만족하는 이유를 쓰시오.`;
}

function answerFor(first: number, second: number) {
  return `$${AP}$와 $${DQ}$가 둘 다 $${cm(first)}$이거나 둘 다 $${cm(second)}$이다.`;
}

function make(small: number, large: number) {
  const total = small + large;
  const difference = 2 * (large - small);
  const answer = answerFor(small, large);
  return {
    parameters: { total, difference },
    branch: "둘레 차를 만족하는 두 절단 위치",
    content: prompt(total, difference),
    ...response(
      answer,
      `원래 평행사변형에서 $${AB}$와 $${DC}$가 평행하므로 두 부분의 위아래 변도 각각 평행하다.`,
      mark(
        `두 부분이 평행사변형이라면 대변의 길이가 같으므로 $${AP}=${DQ}$이고 $${PB}=${QC}$이다. 거꾸로 $${AP}=${DQ}$가 되게 잡으면 $${AB}=${DC}$에서 같은 길이를 빼어 $${PB}=${QC}$도 얻는다. 두 부분에서 각각 길이가 같은 그 대변 한 쌍이 평행하므로, 두 부분은 모두 평행사변형이다.`,
        "두 부분이 평행사변형이기 위해 같은 길이여야 하는 대변 한 쌍을 바르게 골랐다.",
        "둘 중 한 사각형에 먼저 한 쌍의 대변 조건을 적용한 뒤, 나머지 부분에도 같은 조건을 따로 확인할 수 있다.",
        "각 부분에 평행한 대변이 한 쌍 있다는 이유만으로 평행사변형이라고 판단했다.",
      ),
      mark(
        tex`두 부분의 둘레에는 공통변 $${PQ}$가 각각 한 번 들어가고, 원래 평행사변형의 대변 $${AD}$와 $${BC}$의 길이도 같다. 이 길이들은 둘레를 뺄 때 서로 지워진다. 나머지는 각 부분의 같은 대변을 두 번씩 더한 길이이므로 두 둘레의 차는 $${AP}$와 $${PB}$ 중 긴 쪽에서 짧은 쪽을 뺀 길이의 두 배이다. 따라서 긴 쪽과 짧은 쪽의 차는 $${cm(difference / 2)}$이다.`,
        "공통변과 길이가 같은 바깥쪽 두 변이 둘레의 차에 영향을 주지 않음을 밝혔다.",
        "각 부분의 둘레를 한 쌍의 이웃한 변 길이 합의 두 배로 나타내어 비교해도 된다.",
        "둘레의 차를 두 밑변 길이의 차로 그대로 썼다.",
      ),
      mark(
        tex`긴 쪽과 짧은 쪽의 합은 $${cm(total)}$이므로 짧은 쪽은 $(${total}-${difference / 2})\div 2=${small}$ 센티미터, 긴 쪽은 $${total}-${small}=${large}$ 센티미터이다. $${AP}$는 두 길이 중 어느 쪽이어도 둘레의 차가 $2(${large}-${small})=${difference}$ 센티미터이다. 각 경우에 $${DQ}$를 $${AP}$와 같은 길이로 잡으면 앞에서 확인한 조건에 따라 두 부분이 평행사변형이다. 길이의 합과 큰 쪽에서 작은 쪽을 뺀 값이 정해져 다른 경우는 없다.`,
        "합과 차를 이용해 두 밑변 길이를 맞게 구했다.",
        "어느 부분의 둘레가 큰지를 두 경우로 나누고 각 경우에 일차방정식을 풀어도 된다.",
        "왼쪽 부분의 둘레가 더 크다고 가정하여 한 가지 배치만 제시했다.",
      ),
      `두 길이 모두 변 $${DC}$의 길이 $${cm(total)}$보다 짧고 양수이다. 따라서 각 경우에 점 $${Q}$는 $${DC}$의 내부에서 끝점 $${point("D")}$에서 잰 거리 $${DQ}$로 하나씩 정해진다.`,
    ),
  };
}

const ratioEnd = tex`왼쪽 사각형 $${APQD}$의 둘레가 오른쪽 사각형 $${PBCQ}$의 둘레의 두 배일 때, $${AP}$의 길이와 $${Q}$의 위치를 구하고 다른 위치가 불가능함을 설명하시오.`;
const ratioPrompt = (total: number, side: number) =>
  tex`평행사변형 $${ABCD}$에서 $${AB}$의 길이는 $${total}$ 센티미터이고 $${AD}$의 길이는 $${side}$ 센티미터이다. 변 $${AB}$의 내부에 점 $${P}$를, 변 $${DC}$의 내부에 점 $${Q}$를 잡고 연결하여 두 조각을 각각 평행사변형으로 만든다. ${ratioEnd}`;
const ratioAnswer = (left: number) =>
  tex`$${AP}=${cm(left)}$이고, $${Q}$는 $${DQ}=${cm(left)}$인 점이다.`;

function makeRatio(right: number, side: number) {
  const left = 2 * right + side;
  const total = left + right;
  const placement = tex`왼쪽 부분이 평행사변형이면 대변의 길이가 같으므로 $${AP}=${DQ}$이다. 반대로 두 선분은 이미 평행하므로 길이까지 같으면 왼쪽은 평행사변형이다. 남은 두 선분 $${PB}$와 $${QC}$도 평행하고 길이가 같아 오른쪽 부분도 평행사변형이다.`;
  const ratio = tex`두 조각의 공통변 $${PQ}$는 원래 옆변과 길이가 모두 $${cm(side)}$이다. 오른쪽 밑변을 $u$ 센티미터라 하면 왼쪽 밑변은 $${total}-u$ 센티미터이다. 둘레 조건으로 $2(${total}-u+${side})=2\times2(u+${side})$이다.`;
  const solve = tex`공통 인수 $2$를 나누고 정리하면 $3u=${total}-${side}=${3 * right}$이므로 $u=${right}$이다. 따라서 왼쪽 밑변은 $${total}-${right}=${left}$ 센티미터이다. 이는 전체 길이보다 작고 양수이므로 실제로 내부에 점을 잡을 수 있다.`;
  const answer = ratioAnswer(left);
  return {
    parameters: { total, side, perimeterRatio: 2 },
    branch: "둘레 비에서 공통 옆변의 기여가 남아 절단 위치 하나로 결정",
    content: ratioPrompt(total, side),
    ...response(
      answer,
      "절단선의 위와 아래 끝이 서로 대응하는 위치에 있어야 두 조각의 대변이 둘씩 평행하다.",
      mark(
        placement,
        "두 평행사변형을 만들려면 절단선 두 끝이 대응하는 위치여야 한다고 밝혔다.",
        "절단선이 원래 옆변과 평행이어야 함을 이용해서 대응 위치를 찾았다.",
        "끝점 중 하나만 정하면 두 조각이 언제나 평행사변형이라고 보았다.",
      ),
      mark(
        ratio,
        "한 조각의 둘레를 밑변과 옆변으로 나타내었거나 두 배인 둘레 조건을 올바르게 썼다.",
        "둘레 대신 이웃한 두 변의 길이 합을 사용하고 그 합이 두 배라고 썼다.",
        "공통 옆변을 양쪽에서 없앤 채 밑변 길이만 두 배로 놓았다.",
      ),
      mark(
        solve,
        "한쪽 밑변을 올바르게 구하고 한 점의 위치를 정했다.",
        "가능한 한쪽 밑변을 식으로 구하고 두 둘레가 실제로 두 배임을 확인했다.",
        "둘레가 큰 쪽이 고정되어 있는데도 위치를 서로 바꾸어 두 값을 답으로 썼다.",
      ),
      answer,
    ),
  };
}

function checkRatio(content: string) {
  const [total, side] = readGivens(content, ratioPrompt);
  const found = range(1, total - 1).filter(
    (left) => left + side === 2 * (total - left + side),
  );
  requireCondition(found.length === 1 && side > 0);
  return { total, side, left: found[0] };
}

export const parallelogramSplitPerimeters = written({
  id: "reasoning-m2-lower-parallelogram-split-perimeters",
  grade: "중2",
  section: criteria,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDPQ",
  prerequisites: ["m2-05-05-c4", "m2-05-05-c5"],
  title: "둘레 차가 정해진 두 평행사변형으로 나누기",
  insight:
    "한 쌍의 대변 조건을 두 부분에 적용하고, 둘레 차에서 공통선과 원래 대변을 지워 두 가능한 절단 위치를 정한다.",
  cases: [
    ...range(0, 7).flatMap((i) => [
      make(3 + i, 8 + 2 * i),
      make(6 + i, 9 + 2 * i),
    ]),
    ...range(0, 7).flatMap((i) => [
      makeRatio(4 + i, 3 + i),
      makeRatio(5 + i, 7 + i),
    ]),
  ],
  inspect(content) {
    if (content.endsWith(ratioEnd)) {
      const { total, side, left } = checkRatio(content);
      const right = total - left;
      return {
        answer: ratioAnswer(left),
        methods: [
          [tex`${AP}=${DQ}`, tex`${PB}`],
          [tex`2(${total}-u+${side})=2\times2(u+${side})`],
          [`$u=${right}$`, `${total}-${right}=${left}`],
        ],
      };
    }
    const [total, difference] = readGivens(content, prompt);
    // On horizontal opposite sides of a skew parallelogram, equal shifts
    // from A and D make both side edges translate by the same vector (3, 4).
    // Measure both perimeters in that concrete realization.
    const options = range(1, total - 1).filter((x) => {
      const leftPerimeter = x + 5 + x + 5;
      const rightLength = total - x;
      const rightPerimeter = rightLength + 5 + rightLength + 5;
      return Math.abs(leftPerimeter - rightPerimeter) === difference;
    });
    requireCondition(options.length === 2);
    const [first, second] = options;
    return {
      answer: answerFor(first, second),
      methods: [
        [`${AP}=${DQ}`, `${PB}=${QC}`, "대변 한 쌍이 평행"],
        [`$${PQ}$`, `$${AD}$와 $${BC}$`, cm(second - first)],
        [
          tex`(${total}-${second - first})\div 2=${first}`,
          `${total}-${first}=${second}`,
          `2(${second}-${first})=${difference}`,
        ],
      ],
    };
  },
});
