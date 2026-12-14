import {
  histogramScale as histogramScaleAuthor,
  polygonAudit as polygonAuditAuthor,
  combinedShare as combinedShareAuthor,
  topThree as topThreeAuthor,
  membership as membershipAuthor,
  refill as refillAuthor,
  chordSeparation as chordSeparationAuthor,
  arcSides as arcSidesAuthor,
  cyclicAngle as cyclicAngleAuthor,
} from "@/lib/examStudy/families/reasoning/stock/reviewed05";

const histogramScale = {
  author: histogramScaleAuthor,
  anchors: ["m1-08-04-c1", "m1-08-04-c2"],
  cues: [
    [/히스토그램/, /눈금|세로축/],
    [/한 칸/, /두 반|가 반|나 반/],
    [/가운데/, /높|비교/],
  ],
  shape: {
    givens:
      "같은 계급과 서로 다른 세로 눈금을 사용한 두 히스토그램의 높이와 총인원",
    unknown: "두 세로축 단위와 가운데 계급의 실제 도수 비교",
    reasoning:
      "전체 높이로 각 눈금의 단위를 복원한 뒤 막대의 육안 높이와 실제 도수를 따로 판정한다.",
  },
  distinction:
    "02의 넓이 문형은 가로 계급의 폭을 찾아 막대 넓이를 해석한다. 여기서는 세로 눈금이 서로 달라 가로 폭이 같아도 막대 높이만으로 도수의 대소를 판단할 수 없다.",
} as const;

const polygonAudit = {
  author: polygonAuditAuthor,
  anchors: ["m1-08-05-c1", "m1-08-05-c2", "m1-08-05-c4"],
  cues: [
    [/도수분포다각형/, /계급값/],
    [/잘못/, /전체 도수/],
    [/같은 만큼|한 직선/, /한 곳|한 개/],
  ],
  shape: {
    givens:
      "같은 간격의 네 계급값과 한 점만 틀린 네 도수, 네 점이 한 직선 위에 있어야 함",
    unknown: "잘못된 계급의 도수, 정정 후 전체 도수",
    reasoning:
      "세 점이 등간격 변화를 만족하는지 검토하여 한 점만 정정하고 가로축 위의 끝점과 실계급을 구별한다.",
  },
  distinction:
    "02의 끝점 문형은 닫힌 도형의 넓이로 빠진 끝을 복원한다. 이 문형에서는 실제 네 계급의 점 가운데 하나가 틀려 연결 규칙으로 그 계급을 가려낸다.",
} as const;

const combinedShare = {
  author: combinedShareAuthor,
  anchors: ["m1-08-06-c1", "m1-08-06-c4", "m1-08-06-c7"],
  cues: [
    [/상대도수/, /합치|합친/],
    [/오전|오후/, /더 크|더 큰/],
    [/두 반|두 학교/, /구성|인원수|전체/],
  ],
  shape: {
    givens: "오전·오후 성공 도수와 총인원이 다른 두 반의 자료",
    unknown: "모둠별 상대도수의 대소와 전체에서의 대소가 같은지",
    reasoning:
      "모둠별 비율을 비교하고 분자·분모를 따로 합쳐 왜 비교가 뒤집히는지 설명한다.",
  },
  distinction:
    "02의 심화상은 합친 상대도수의 비교 조건을 주고 오전반 인원 범위를 역산한다. 여기서는 두 모둠 모두에서 성립한 상대도수의 대소가 합친 뒤 뒤집히는 이유를 판정한다.",
} as const;

const topThree = {
  author: topThreeAuthor,
  anchors: ["m2-02-04-c1", "m2-02-04-c3"],
  cues: [
    [/평균/, /점수/],
    [/가장 낮|상위/, /이상/, /미만/],
    [/모든 정수|가능한 점수|값을 모두/, /두 조건/],
  ],
  shape: {
    givens:
      "세 점수와 전체 평균 하한, 최저 점수를 빼고 다시 계산한 평균의 엄격한 상한",
    unknown: "빠진 정수 점수의 전 범위",
    reasoning:
      "첫 부등식으로 미지수가 최저 점수가 아님을 확정하고, 배제할 고정값이 정해진 뒤 두 번째 부등식을 세운다.",
  },
  distinction:
    "02의 평균 문형은 연속된 값 중 하나를 지운 기록에서 빠진 수를 복원한다. 이 문형은 첫 평균 조건이 둘째 평균에서 제거할 값을 결정한다.",
} as const;

const membership = {
  author: membershipAuthor,
  anchors: ["m2-02-05-c3", "m2-02-05-c4", "m2-02-05-c5"],
  cues: [
    [/이용권/, /포함/],
    [/예산/, /더 (?:싼|저렴)/],
    [/기본|다섯|5/, /횟수/],
  ],
  shape: {
    givens:
      "정액권에 무료 포함 횟수가 있고 한도 후 추가요금, 낱회 요금, 예산 상한이 주어짐",
    unknown: "예산 안에서 정액권이 낱회권보다 싼 모든 정수 횟수",
    reasoning:
      "포함 횟수 안팎의 비용식을 나누고 더 싼 조건과 예산 조건을 함께 적용한다.",
  },
  distinction:
    "02의 요금 문형은 같은 횟수 전 범위에 하나의 요금식을 적용한다. 이 문형에서는 포함 횟수 경계에서 이용권의 요금식 자체가 바뀐다.",
} as const;

const refill = {
  author: refillAuthor,
  anchors: ["m2-02-07-c1", "m2-02-07-c2", "m2-02-07-c5"],
  cues: [
    [/소금물/, /덜어|빼고/, /같은 양|같은 무게/],
    [/이상/, /미만/, /모두 구/],
    [/농도/, /건너|단위/],
  ],
  shape: {
    givens:
      "묽은 용액 일부를 덜고 같은 질량의 더 진한 용액으로 채우며 목표 농도는 반열린 구간임",
    unknown: "가능한 교체 질량을 정해진 눈금 단위로 모두 제시",
    reasoning:
      "총 질량은 고정이고 소금의 순증이 두 농도의 차에 비례한다는 관계에서 두 경계를 구한다.",
  },
  distinction:
    "02의 심화하는 물만 더해 전체 질량이 늘어나는 문제다. 여기서는 같은 양을 교체하여 전체 질량이 일정하고, 소금의 순증과 엄격한 상한을 고려한다.",
} as const;

const chordSeparation = {
  author: chordSeparationAuthor,
  anchors: ["m3-06-01-c2", "m3-06-01-c5", "m3-06-01-c7"],
  cues: [
    [/평행/, /두 현|첫째 현/],
    [/거리/, /모두 구/],
    [/중심/, /같은 쪽|사이/],
  ],
  shape: {
    givens:
      "같은 원의 두 평행한 현의 길이와 반지름, 나중에 받은 두 현 사이 실제 거리",
    unknown: "두 현 사이 거리 후보와 실제 거리에서 중심 위치",
    reasoning:
      "두 수직거리의 합과 차를 실제 배치별로 구하고 관측값으로 중심이 사이에 있는지 판단한다.",
  },
  distinction:
    "02의 한 현 문형은 거리와 반현의 합에서 한 길이를 구한다. 이 문형은 어느 쪽에 놓이는지에 따라 한 원의 두 평행한 현 사이 간격이 달라진다.",
} as const;

const arcSides = {
  author: arcSidesAuthor,
  anchors: ["m3-06-03-c2", "m3-06-03-c3", "m3-06-03-c4", "m3-06-03-c5"],
  cues: [
    [/원주각/, /짧은 호/, /긴 호/],
    [/둘레/, /길이/],
    [/같은 호|호 위/, /어느/],
  ],
  shape: {
    givens: "같은 두 끝점을 서로 다른 세 관찰점에서 본 원주각의 기록과 원둘레",
    unknown: "각 관찰점이 놓인 호와 두 호의 실제 길이",
    reasoning:
      "원주각이 바라보는 호와 꼭짓점이 놓인 호가 서로 다름을 이용하고 호의 비를 둘레에 적용한다.",
  },
  distinction:
    "02의 응용은 한 원주각을 주고 같은 호의 다른 위치나 두 배 길이인 호를 본 각을 구한다. 이 문형은 두 크기의 관측 기록으로 관찰자들의 호를 분류하고 두 호의 길이까지 복원한다.",
} as const;

const cyclicAngle = {
  author: cyclicAngleAuthor,
  anchors: ["m3-06-04-c1", "m3-06-04-c2"],
  cues: [
    [/내접/, /대각선|ㄱㄷ/],
    [/두 배/, /내각/],
    [/두 삼각형|나뉘/, /구하/],
  ],
  shape: {
    givens:
      "내접사각형의 마주 보는 두 내각 비와 대각선이 한 꼭짓점에서 나눈 두 각",
    unknown: "마주 보는 두 내각 및 다른 꼭짓점에서 대각선이 나눈 두 각",
    reasoning:
      "마주 보는 내각의 합으로 두 각을 먼저 구하고 대각선 양쪽의 삼각형 내각 합을 따로 적용한다.",
  },
  distinction:
    "02의 두 원 문형은 접선으로 전달되는 각과 평행을 판단한다. 여기서는 한 내접사각형에서 대각선을 공유하는 두 삼각형을 나누어 각을 복원한다.",
} as const;

export const groupedThinLessonTasks = [
  histogramScale,
  polygonAudit,
  combinedShare,
  topThree,
  membership,
  refill,
  chordSeparation,
  arcSides,
  cyclicAngle,
] as const;
