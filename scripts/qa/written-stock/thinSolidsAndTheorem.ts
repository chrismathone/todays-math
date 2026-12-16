import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  reviewedGeometryBankId,
  commonHypotenuse as commonHypotenuseAuthor,
  fixedSum as fixedSumAuthor,
  correction as correctionAuthor,
  cubeJoin as cubeJoinAuthor,
  rotationHole as rotationHoleAuthor,
  cutArea as cutAreaAuthor,
} from "@/lib/examStudy/families/reasoning/stock/reviewed07";
import type { reviewDraft } from "./reviewDraft";

const commonHypotenuse = {
  author: commonHypotenuseAuthor,
  anchors: conceptsOfStrategy(
    reviewedGeometryBankId(commonHypotenuseAuthor.id),
  ),
  cues: [
    [/직각삼각형/, /빗변/],
    [/같은|같다/, /직각변/],
    [/늘|길다|더 길/, /제곱|이유/],
  ],
  shape: {
    givens:
      "같은 빗변을 갖는 두 직각삼각형, 첫 직각변과 두 번째 한 직각변의 증가량",
    unknown: "공통 빗변, 두 번째 남은 직각변, 직각변이 모두 늘어나는지",
    reasoning:
      "피타고라스의 고정된 제곱 합에서 늘어난 길이의 제곱만큼 다른 제곱은 줄어야 한다.",
  },
  distinction:
    "기존의 한 직각삼각형에서 자연수 변을 복원하는 문항과 달리 공통 빗변에 따른 제곱 합 보존과 두 변의 변화를 비교한다.",
} satisfies ReturnType<typeof reviewDraft>;

const fixedSum = {
  author: fixedSumAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(fixedSumAuthor.id)),
  cues: [
    [/가장 긴 변/, /짧은 두 변|나머지 두 변/],
    [/합/, /자연수/],
    [/예각삼각형/, /둔각삼각형/],
  ],
  shape: {
    givens: "최장 변 길이와 나머지 두 자연수 길이의 합",
    unknown: "가능한 쌍 전부와 쌍별 예각·직각·둔각 분류",
    reasoning:
      "최장 변과 순서 조건으로 후보를 제한한 뒤 짧은 변 각각이 바뀔 때 제곱 합을 비교한다.",
  },
  distinction:
    "기존 심화상은 두 변을 고정하고 한 변이 최장인지 바뀌는 문제다. 여기서는 최장 변을 고정하고 나머지 두 변이 함께 변한다.",
} satisfies ReturnType<typeof reviewDraft>;

const correction = {
  author: correctionAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(correctionAuthor.id)),
  cues: [
    [/정사각형/, /넓이/],
    [/하나|한 곳/, /크게/],
    [/직각삼각형/, /고쳐|가능/],
  ],
  shape: {
    givens:
      "직각삼각형의 세 변 위 정사각형 넓이 중 하나만 일정량 크게 옮긴 기록",
    unknown: "오기 위치와 정정 후 세 변",
    reasoning:
      "각 넓이의 수정이 피타고라스의 불일치를 키우는지 줄이는지 비교한다.",
  },
  distinction:
    "기존 넓이 증명 문항은 주어진 직각변으로 관계를 보인다. 여기서는 규칙을 역으로 써 한 데이터 오기의 위치를 판별한다.",
} satisfies ReturnType<typeof reviewDraft>;

const cubeJoin = {
  author: cubeJoinAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(cubeJoinAuthor.id)),
  cues: [
    [/정육면체/, /한 면|면 전체/],
    [/면의 수|면, 모서리/, /꼭짓점/],
    [/한 줄|ㄱ자/, /같은 평면/],
  ],
  shape: {
    givens:
      "합동 정육면체 세 개의 직선 배치와 꺾인 배치, 이어진 공면 조각을 한 면으로 취급",
    unknown: "두 다면체의 면·모서리·꼭짓점 수",
    reasoning:
      "겉보기 작은 면 개수 대신 평면 밑면의 꺾인 경계를 세어 각기둥의 개수 관계를 적용한다.",
  },
  distinction:
    "기존 각기둥과 각뿔 붙이기와 달리 큐브를 배치한 뒤 공면 조각을 합쳐 실제 외곽 변 수를 비교한다.",
} satisfies ReturnType<typeof reviewDraft>;

const rotationHole = {
  author: rotationHoleAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(rotationHoleAuthor.id)),
  cues: [
    [/직사각형/, /돌리|돌린|회전/],
    [/평행/, /중앙|한가운데/],
    [/구멍/, /단면/],
  ],
  shape: {
    givens: "같은 직사각형과 두 축의 위치, 직사각형 밖과 가운데",
    unknown: "수직 단면의 구멍 유무와 반지름 및 축을 포함한 단면의 갈라짐",
    reasoning:
      "축까지의 거리 중 가장 작고 큰 값을 각 경우의 회전으로 추적한다.",
  },
  distinction:
    "기존 문항은 이미 입체에 홈이 있거나 한 변을 축으로 돌린다. 이 문형은 같은 평면도형에서 축 위치를 바꾸어 구멍의 생성 원인을 판별한다.",
} satisfies ReturnType<typeof reviewDraft>;

const cutArea = {
  author: cutAreaAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(cutAreaAuthor.id)),
  cues: [
    [/직육면체/, /절반|같은 부피|부피를 같/],
    [/겉넓이/, /가장 많이|최대/],
    [/평행/, /자를|자르|잘라/],
  ],
  shape: {
    givens:
      "직육면체의 세 변 길이와 서로 부피가 같은 두 조각을 만드는 평행 절단",
    unknown: "겉넓이 증가를 최대화하는 절단 방향과 증가량, 각 부피",
    reasoning:
      "전체 부피는 같으나 새로 바깥으로 드러난 절단면 두 장의 넓이가 방향에 따라 달라짐을 비교한다.",
  },
  distinction:
    "기존 구멍 문항은 제거한 부피와 새 벽의 면적을 구한다. 이 문형은 두 조각을 모두 남기고 평행 절단 방향만 바꾸어 전체 겉넓이를 비교한다.",
} satisfies ReturnType<typeof reviewDraft>;

export const thinSolidsAndTheorem = [
  commonHypotenuse,
  fixedSum,
  correction,
  cubeJoin,
  rotationHole,
  cutArea,
] as const;
