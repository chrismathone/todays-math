import {
  equationChoice as equationChoiceAuthor,
  linearTrace as linearTraceAuthor,
  scaleConflict as scaleConflictAuthor,
  groupedBounds as groupedBoundsAuthor,
  pairedExtrema as pairedExtremaAuthor,
  relativeOrder as relativeOrderAuthor,
} from "@/lib/examStudy/families/reasoning/stock/reviewed03";

const equationChoice = {
  author: equationChoiceAuthor,
  anchors: ["m2-03-04-c1", "m2-03-04-c5"],
  cues: [
    [/연립방정식/, /계수/],
    [/두 사람/, /잘못/],
    [/서로 다른 계수/, /어느 계수/],
  ],
  shape: {
    givens:
      "완전한 원래 식 두 개, 다른 위치의 계수를 바꿔 얻은 해 두 쌍, 음이 아닌 정수 조건",
    unknown: "각 사람이 바꿔 적은 계수의 위치와 값, 원래 해",
    reasoning:
      "기록한 해를 대입해 가능한 변경을 찾고 정수 조건과 서로 다른 위치 조건으로 거른다.",
  },
  distinction:
    "02의 두 사람 오기 문형은 두 식에서 원래 계수와 가능한 원래 연립방정식을 역으로 찾는다. 이 문형은 원래 두 식을 주고 두 사람 모두 같은 식을 바꿨다는 조건에서 각 오기의 위치와 값을 판별한다.",
} as const;

const linearTrace = {
  author: linearTraceAuthor,
  anchors: ["m2-03-04-c1", "m2-03-04-c4"],
  cues: [
    [/연립방정식/, /기록|적혀|남은 식/],
    [/보존|원래 해/, /지워진 식|없어진 식/],
    [/어느 (?:기록|방법)|기록만/, /두 배|세 배|몇 배/],
  ],
  shape: {
    givens:
      "첫 식, 두 식을 결합해서 남긴 식, 첫 식의 배수만 남기는 두 번째 방법",
    unknown: "원래 해를 복구할 수 있는 방법, 지워진 식, 원래 해",
    reasoning:
      "결합을 되돌릴 수 있는지 판단하고, 같은 식의 배수를 남기면 정보가 사라짐을 보인다.",
  },
  distinction:
    "02의 이 차시 문형은 해를 먼저 주거나 매개변수·오기 조건으로 원래 계수를 복원한다. 이 문형은 원래 식을 되살릴 수 있는 연산과 독립인 식을 잃는 연산을 비교한다.",
} as const;

const scaleConflict = {
  author: scaleConflictAuthor,
  anchors: ["m1-04-04-c2", "m1-04-04-c3", "m1-04-04-c4"],
  cues: [[/정비례/, /기록/], [/오차|잘못 읽|눈금이 밀린/], [/두 기록/, /원점/]],
  shape: {
    givens: "정비례하는 실제 두 값에 같은 수를 더한 센서 기록 두 개",
    unknown: "실제 정비례식, 공통 오차, 기록 직선과 실제 그래프가 같은지 여부",
    reasoning:
      "차에서 공통 오차가 상쇄됨을 이용하고 두 직선의 원점 통과 여부를 비교한다.",
  },
  distinction:
    "02의 오기 문형은 한 좌표만 틀려서 정확한 두 점을 고른다. 여기서는 두 기록이 모두 같은 만큼 이동했으므로 어느 기록도 그대로 정비례식에 대입할 수 없고 두 값의 차와 원점을 이용한다.",
} as const;

const groupedBounds = {
  author: groupedBoundsAuthor,
  anchors: ["m1-08-03-c1", "m1-08-03-c3", "m1-08-03-c6"],
  cues: [
    [/두 도수분포표|두 표|둘째 표/, /이상/, /미만/],
    [/최솟값|가장 적|최소/, /최댓값|가장 많|최대/],
    [/두 표|첫 표|첫째 표/, /구간의 도수|인원수|학생 수/],
  ],
  shape: {
    givens: "경계가 다른 두 집계, 한쪽에는 계급 전체 도수만 주어짐",
    unknown:
      "두 계급에 걸친 새 구간의 인원수 양 끝과 값이 하나로 정해지지 않는 이유",
    reasoning:
      "두 집계의 차로 정확히 알 수 있는 부분을 구하고, 남은 계급을 극단으로 배치한다.",
  },
  distinction:
    "02의 두 도수분포표 문형은 일부 구간의 인원수를 추가로 주어 도수를 하나로 확정한다. 여기서는 주어진 정보로 확정할 수 있는 부분과 배치에 따라 달라지는 부분을 나누고 양 끝을 실현한다.",
} as const;

const pairedExtrema = {
  author: pairedExtremaAuthor,
  anchors: ["m3-04-03-c1", "m3-04-03-c3", "m3-04-03-c6"],
  cues: [
    [/이차함수/, /두 구간|각 구간/],
    [/최댓값.*같/, /최솟값/],
    [/대칭축/, /서로 떨어|각 구간/],
  ],
  shape: {
    givens:
      "대칭축을 사이에 둔 서로 떨어진 두 구간, 아래로 열린 이차함수, 두 최댓값의 일치",
    unknown: "대칭축, 공통 최댓값, 각 구간 최솟값의 일치 여부",
    reasoning:
      "최댓값을 주는 안쪽 끝점 두 개의 대칭으로 축을 찾고 바깥쪽 끝점을 따로 확인한다.",
  },
  distinction:
    "02의 제한 범위 문형은 구간 하나를 움직여 극값의 차를 맞추거나 정수배 입력의 최솟값을 비교한다. 여기서는 고정된 두 연속 구간의 최댓값이 같다는 조건으로 대칭축을 복원한다.",
} as const;

const relativeOrder = {
  author: relativeOrderAuthor,
  anchors: ["m3-07-02-c1", "m3-07-02-c3", "m3-07-02-c4"],
  cues: [
    [/산점도/, /서로 바꾸|잘못 옮|옮겨 적/],
    [/상관관계|양의 상관|음의 상관/],
    [/같은 수|같은 점수|평균/, /짝|순서|묶음/],
  ],
  shape: {
    givens: "관측값은 유지한 채 짝만 바뀐 두 점수 묶음과 묶음 안 순서",
    unknown: "원래 순서쌍, 복원 전후 산점도의 상관 방향과 수학 점수 평균 변화",
    reasoning:
      "짝을 되돌린 뒤 두 묶음의 점 배열과 각 수학 점수의 합을 각각 비교한다.",
  },
  distinction:
    "02의 점수 변형 문형은 모든 세로 좌표를 같은 양만큼 옮겨 상관 방향을 보존한다. 여기서는 세로 값 자체를 보존하고 가로 값과의 짝을 바꿔 방향이 달라지지만 평균은 그대로다.",
} as const;

export const thinLessonTasks = [
  equationChoice,
  linearTrace,
  scaleConflict,
  groupedBounds,
  pairedExtrema,
  relativeOrder,
] as const;
