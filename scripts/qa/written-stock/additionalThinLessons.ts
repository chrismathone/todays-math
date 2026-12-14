import {
  changedDivision as changedDivisionAuthor,
  commonPerpendicular as commonPerpendicularAuthor,
  splitTriangleArea as splitTriangleAreaAuthor,
  dieAndBags as dieAndBagsAuthor,
  tangentRadius as tangentRadiusAuthor,
  restoredSpread as restoredSpreadAuthor,
} from "@/lib/examStudy/families/reasoning/stock/reviewed04";

const changedDivision = {
  author: changedDivisionAuthor,
  anchors: ["m1-02-05-c1", "m1-02-05-c4"],
  cues: [
    [/나누는 수/, /두 배/, /순서|서로 바꿔/],
    [/원래 몫/, /어느 기록/],
    [/미만|보다 작/, /기록/],
  ],
  shape: {
    givens:
      "한 계산에서는 나누는 수를 두 배로 했고 다른 계산에서는 두 수의 순서를 바꿨으며 원래 나누는 수에 범위가 있다",
    unknown: "원래 몫, 나누는 수, 각 기록에 해당하는 바꿈",
    reasoning:
      "각 기록에 두 배 조건을 가정해 원래 몫을 복구하고 나누는 수의 상한으로 유일한 배정을 고른다.",
  },
  distinction:
    "02의 역수 문형은 나누는 수와 그 역수에 같은 피제수를 적용한다. 이 문형은 두 기록의 이름이 지워져 두 가정을 모두 복원하고 범위 조건을 적용해야 한다.",
} as const;

const commonPerpendicular = {
  author: commonPerpendicularAuthor,
  anchors: ["m1-05-03-c2", "m1-05-03-c4", "m1-05-03-c6"],
  cues: [
    [/직육면체/, /수직/],
    [/평행/, /꼬인 위치/],
    [/같은 직선/, /한 평면|같은 평면/],
  ],
  shape: {
    givens:
      "바닥과 천장 꼭짓점의 대응이 정해지고, 동일한 모서리를 만나는 후보 직선이 주어짐",
    unknown:
      "수직인 후보 전부, 기준선과 평행·꼬인 위치의 분류, 공통 수직선에 대한 명제의 참·거짓",
    reasoning:
      "공통 수직 여부와 공면 여부를 따로 검토하고 꼭짓점 세 개가 만드는 평면으로 반례를 설명한다.",
  },
  distinction:
    "02의 층별 문형은 방향에 따라 두 층의 직선 쌍 수를 센다. 여기서는 공통 수직선이 있어도 두 직선이 다른 평면에 놓일 수 있음을 모서리로 증명한다.",
} as const;

const splitTriangleArea = {
  author: splitTriangleAreaAuthor,
  anchors: ["m2-05-09-c1", "m2-05-09-c3", "m2-05-09-c4"],
  cues: [
    [/평행선|두 직선/, /삼각형/, /넓이/],
    [/두 직선 사이|평행선 사이/, /길이/],
    [/꼭짓점.*서로 바꾸|두 꼭짓점.*바꾸/, /거리|높이/],
  ],
  shape: {
    givens:
      "평행선 한쪽의 나뉜 밑변 전체와 반대쪽 두 꼭짓점으로 만든 삼각형들의 넓이",
    unknown: "평행선 사이 거리, 각 밑변의 길이, 꼭짓점을 서로 바꿨을 때 넓이",
    reasoning:
      "높이가 같으므로 넓이를 합쳐 높이를 역산하고, 어느 꼭짓점이 어느 밑변과 짝이 되어도 넓이를 보존하는지 판단한다.",
  },
  distinction:
    "02의 심화하는 사다리꼴 두 대각선이 만드는 조각을 비교한다. 이 문제는 한 직선 위의 밑변을 나눈 점과 두 개의 넓이로 평행선 사이 거리를 되찾는다.",
} as const;

const dieAndBags = {
  author: dieAndBagsAuthor,
  anchors: ["m2-09-04-c1", "m2-09-04-c2", "m2-09-04-c3"],
  cues: [
    [/주사위/, /주머니/],
    [/빨간.*확률/, /k/],
    [/파란.*확률/, /어느 쪽|비교/],
  ],
  shape: {
    givens: "주사위 결과의 경계에 따라 고르는 두 주머니와 전체 빨간색 확률",
    unknown: "선택 경계와 두 주머니에서 각각 파란 공을 뽑을 확률",
    reasoning:
      "서로 겹치지 않는 두 경로의 확률을 곱해 더하고 빨간색 확률로 경계를 복원해 파란색 경로를 비교한다.",
  },
  distinction:
    "02는 정해진 규칙에서 한 사람만 성공할 확률이나 복원 여부에 따른 확률을 계산한다. 이 문제에서는 구한 전체 확률을 조건으로 삼아 알려지지 않은 선택 규칙을 복원한다.",
} as const;

const tangentRadius = {
  author: tangentRadiusAuthor,
  anchors: ["m3-06-02-c2", "m3-06-02-c3", "m3-06-02-c6"],
  cues: [
    [/접선/, /원 밖|원 바깥/],
    [/반지름/, /접점.*길이/],
    [/두 접점|접점 사이/, /중심|수직/],
  ],
  shape: {
    givens:
      "같은 외부 점에서 그은 접선의 길이와 외부 점에서 중심 방향으로 잰 원까지의 거리",
    unknown: "반지름과 두 접점 사이 거리",
    reasoning:
      "접선과 반지름의 직각으로 반지름을 역산하고 대칭과 두 가지 넓이 표현으로 접점 사이 거리를 구한다.",
  },
  distinction:
    "02의 접선 길이 문형은 반지름을 주고 두 접선의 길이 합을 구한다. 이 문형은 반지름을 구할 값으로 두고 접선의 길이와 접점 사이 길이를 구별한다.",
} as const;

const restoredSpread = {
  author: restoredSpreadAuthor,
  anchors: ["m3-07-01-c4", "m3-07-01-c6", "m3-07-01-c8"],
  cues: [
    [/평균/, /분산/, /지운|지워|남은/],
    [/두 점수|두 값/, /구하/],
    [/복원|기록/, /맞는지|옳은지|만족하는지/],
  ],
  shape: {
    givens:
      "기록 일부가 지워진 다섯 수의 평균과 분산, 남은 세 수와 경쟁하는 복원안",
    unknown: "누락 점수 두 개, 복원안이 평균과 분산 중 무엇을 만족하는지",
    reasoning:
      "평균에서 편차의 합을 복원해 두 누락 편차가 서로 반대임을 얻고 분산으로 크기를 정한다.",
  },
  distinction:
    "02의 심화하는 평균과 같은 두 값을 더했을 때 분산을 비교한다. 이 문제에서는 평균이 같은 복원안을 분산으로 걸러 누락된 원래 값 두 개를 찾아야 한다.",
} as const;

export const additionalThinLessonTasks = [
  changedDivision,
  commonPerpendicular,
  splitTriangleArea,
  dieAndBags,
  tangentRadius,
  restoredSpread,
] as const;
