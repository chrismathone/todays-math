import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  reviewedGeometryBankId,
  widths as widthsAuthor,
  sameArea as sameAreaAuthor,
  projection as projectionAuthor,
  crossing as crossingAuthor,
  rod as rodAuthor,
  outsideFoot as outsideFootAuthor,
} from "@/lib/examStudy/families/reasoning/stock/reviewed07";
import type { reviewDraft } from "./reviewDraft";

const widths = {
  author: widthsAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(widthsAuthor.id)),
  cues: [
    [/두 직사각형|직사각형 두/, /대각선/],
    [/가로 길이.*합|가로.*더/, /공통 높이|높이/],
    [/두 대각선/, /제곱.*차/],
  ],
  shape: {
    givens: "같은 높이인 두 직사각형의 가로 합과 두 대각선",
    unknown: "각 가로 길이와 공통 높이",
    reasoning:
      "두 대각선의 제곱에서 공통 높이 항을 제거해 가로 길이의 차를 찾는다.",
  },
  distinction:
    "기존의 직사각형 내부 한 점에서 꼭짓점까지 거리를 복원하는 문항과 달리, 두 직사각형의 길이 합과 대각선 차를 결합한다.",
} satisfies ReturnType<typeof reviewDraft>;

const sameArea = {
  author: sameAreaAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(sameAreaAuthor.id)),
  cues: [
    [/이등변삼각형/, /밑변/],
    [/넓이가 같/, /높이/],
    [/옆변|같은 두 변/, /비교|같은지/],
  ],
  shape: {
    givens: "서로 다른 밑변과 같은 넓이, 첫 삼각형의 옆변",
    unknown: "둘째 높이와 둘째 옆변 및 길이 같음 판정",
    reasoning:
      "밑변을 이등분해 첫 높이를 구한 뒤 공통 넓이로 둘째 높이를 복원한다.",
  },
  distinction:
    "기존 문항은 한 이등변삼각형에서 밑변과 옆변으로 높이만 찾는다. 여기서는 넓이를 중간 조건으로 연결해 둘째 옆변을 비교한다.",
} satisfies ReturnType<typeof reviewDraft>;

const projection = {
  author: projectionAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(projectionAuthor.id)),
  cues: [
    [/빗변/, /높이|수선/],
    [/나머지 조각/, /두 직각변/],
    [/세 직각삼각형|정리/, /길이/],
  ],
  shape: {
    givens: "빗변 위 높이와 수선의 발이 만드는 한 조각",
    unknown: "다른 빗변 조각 및 원래 두 직각변",
    reasoning:
      "두 작은 삼각형에서 구한 직각변 제곱의 합을 큰 빗변 제곱에 대입해 다른 조각을 찾는다.",
  },
  distinction:
    "기존 응용은 두 직각변을 주고 높이를 구한다. 이 문형은 알려진 높이를 두 작은 삼각형과 큰 삼각형의 제곱식에 동시에 사용한다.",
} satisfies ReturnType<typeof reviewDraft>;

const crossing = {
  author: crossingAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(crossingAuthor.id)),
  cues: [
    [/직선|곧은 울타리/, /통로|건널/],
    [/두 경로|각 경로/, /거리/],
    [/수선의 발/, /어느|비교/],
  ],
  shape: {
    givens: "경계를 사이에 둔 두 점과 경계를 건널 수 있는 두 수선의 발",
    unknown: "허용된 두 최단 경로 거리와 더 짧은 쪽",
    reasoning:
      "정해진 경유점이 있어 전체 직선 거리를 사용할 수 없으므로 각 경유점에서 직각삼각형을 따로 구성한다.",
  },
  distinction:
    "기존 겉면 최단 경로는 면 전개 중 자유롭게 모서리를 지날 수 있다. 여기서는 경계 위 불연속적인 통로 두 곳만 사용한다.",
} satisfies ReturnType<typeof reviewDraft>;

const rod = {
  author: rodAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(rodAuthor.id)),
  cues: [
    [/직육면체|상자/, /막대/],
    [/윗면|뚜껑/, /양의 정수|최소/],
    [/평행/, /길이|높이/],
  ],
  shape: {
    givens: "직육면체의 밑면 두 변과 막대 길이, 침범할 수 없는 윗공간 두께",
    unknown: "막대를 넣기 위한 상자의 최소 정수 높이",
    reasoning:
      "쓸 수 있는 내부 높이를 구별하고 평면 대각선과 공간 대각선을 차례로 적용한다.",
  },
  distinction:
    "기존 문항은 겉면 위에서 가장 짧은 경로를 구한다. 이 문형은 내부 직선의 최대 길이와 막대를 넣을 수 있는 공간을 구한다.",
} satisfies ReturnType<typeof reviewDraft>;

const outsideFoot = {
  author: outsideFootAuthor,
  anchors: conceptsOfStrategy(reviewedGeometryBankId(outsideFootAuthor.id)),
  cues: [
    [/수선의 발/, /직선/],
    [/선분.*밖|연장/, /거리/],
    [/두 끝점|길이/, /제곱/],
  ],
  shape: {
    givens: "고정한 선분 두 끝점까지의 거리와 선분 길이",
    unknown: "수선의 발이 선분 안인지 어느 쪽 연장인지 및 높이",
    reasoning:
      "끝점까지 거리 제곱에서 높이 제곱을 없애고, 내부 배치라면 가능한 차의 상한을 적용한다.",
  },
  distinction:
    "기존 직사각형 문항에서는 점이 내부라고 미리 주어진다. 여기서는 수선의 발 위치가 미지이며 가능한 배치를 식으로 걸러낸다.",
} satisfies ReturnType<typeof reviewDraft>;

export const nearPythagoras = [
  widths,
  sameArea,
  projection,
  crossing,
  rod,
  outsideFoot,
] as const;
