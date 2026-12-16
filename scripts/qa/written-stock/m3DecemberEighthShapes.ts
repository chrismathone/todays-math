import * as chords from "@/lib/examStudy/families/reasoning/stock/m3DecemberEighthChords";
import * as tangents from "@/lib/examStudy/families/reasoning/stock/m3DecemberEighthTangents";

export const eighthSubjects = [
  [
    chords.chordsFromDiameterEnds,
    "J30601",
    [/지름/, /두 현/, /AB.*CD/],
    [/MN/, /가능한 길이/, /교차/],
    [/중점/, /현 자체|선분.*교차/],
  ],
  [
    chords.integerInscribedRectangles,
    "J30601",
    [/직사각형/, /네 꼭짓점/, /원 위|내접/],
    [/변 길이 조합/, /가장 큰|최댓값/, /둘레/],
    [/양의 정수/, /가로와 세로만 바꾼|같은 것으로/],
  ],
  [
    chords.crossingLinesCenterCount,
    "J30601",
    [/두 직선/, /예각/, /현/],
    [/서로 다른 원|원의 개수/, /현 자체/, /몇 개/],
    [/첫째 직선/, /둘째 직선/, /교차/],
  ],
  [
    tangents.oppositeBaseTangencies,
    "J30602",
    [/이등변삼각형/, /반지름.*반지름/, /밑변에 접|밑변.*접점/],
    [/BC|밑변.*길이/, /넓이/],
    [/반대쪽/, /연장한 두 옆변|옆변.*연장/],
  ],
  [
    tangents.perpendicularObservationTangents,
    "J30602",
    [/한 원의 밖|두 외부점/, /한 직선/, /접선.*수직/],
    [/반지름/, /선분.*놓이는지/],
    [/OA.*OB/, /각각 위에|접선분/],
  ],
  [
    tangents.tangentRatioTwoCircles,
    "J30602",
    [/중심/, /반지름.*반지름/, /두 원.*바깥/],
    [/점의 개수|몇 개/, /어느 쪽|위치/],
    [/접선의 길이.*접선의 길이/, /배|길이의 비/],
  ],
] as const;
