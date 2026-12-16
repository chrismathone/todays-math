import * as trig from "@/lib/examStudy/families/reasoning/stock/m3DecemberFourthTrig";
import * as circles from "@/lib/examStudy/families/reasoning/stock/m3DecemberFourthCircles";

export const fourthSubjects = [
  [
    trig.areaScales,
    "J30501",
    [/넓이가 같은/, /직각삼각형/, /탄젠트|\\tan/],
    [/빗변/, /비/],
    [/어느 쪽|더 긴/],
  ],
  [
    trig.unequalResize,
    "J30501",
    [/두 직각변|맞은편 직각변/, /탄젠트/, /넓이/],
    [/배율/],
    [/같은 비율|같은 배율/, /배/],
  ],
  [
    trig.sinCosProduct,
    "J30501",
    [/직각삼각형/, /빗변/, /둘레/],
    [/\\sin t\\cos t/],
    [/어느 예각|예각을 바꾸/],
  ],
  [
    trig.slopeMix,
    "J30502",
    [/두 구간/, /30/, /60/],
    [/수평 거리.*비/],
    [/45/, /같게|같은/],
  ],
  [
    trig.steppedProjection,
    "J30502",
    [/반직선/, /수선의 발/, /30/],
    [/\\overline\{\\mathrm\{OR\}\}/, /\\overline\{\\mathrm\{OS\}\}/],
    [/60/, /수평 반직선/],
  ],
  [
    trig.endpointScore,
    "J30502",
    [/\\sin/, /\\cos/, /90/],
    [/각을 찾|각을 구/],
    [/계산/, /맞바꾸|같은 식|항상/],
  ],
  [
    circles.observerCensus,
    "J30603",
    [/같은 간격|등분/, /둔각/],
    [/현.*몇 개인지|현.*개수/, /원주각.*크기/],
    [/표시점|관찰/, /끝점/],
  ],
  [
    circles.rayOrder,
    "J30603",
    [/원 위/, /\\angle/],
    [/호.*내부|순서/],
    [/원둘레/, /조각|나뉜/],
  ],
  [
    circles.passesObserver,
    "J30603",
    [/시계 방향/, /원둘레/, /길이.*s/],
    [/범위/],
    [/원주각|\\angle/, /끝|포함/],
  ],
  [
    trig.aircraftSameHeight,
    "J30503",
    [/상승/, /하강/],
    [/시간/, /수평 거리/],
    [/높이.*같/, /반대/],
  ],
] as const;
