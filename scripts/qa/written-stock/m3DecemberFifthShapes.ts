import * as trig from "@/lib/examStudy/families/reasoning/stock/m3DecemberFifthTrig";
import * as circles from "@/lib/examStudy/families/reasoning/stock/m3DecemberFifthCircles";
import * as graphs from "@/lib/examStudy/families/reasoning/stock/m3DecemberFifthGraphs";

export const fifthSubjects = [
  [
    trig.perpendicularBeams,
    "J30501",
    [/탄젠트/, /사인/, /수선의 발/],
    [/수직인지/, /\\overline\{\\mathrm\{HK\}\}/],
    [/반대쪽/, /같은 수직 단면/],
  ],
  [
    trig.missingProjection,
    "J30501",
    [/빗변/, /직각변/, /길이 차/],
    [/탄젠트/, /사인/],
    [/두 배/, /영/],
  ],
  [
    trig.fifteenFromArea,
    "J30502",
    [/30/, /45/, /수직선/],
    [/\\sin/, /넓이/],
    [/두 가지 밑변/],
  ],
  [
    circles.chordCircles,
    "J30603",
    [/공통인 현/, /두 원/],
    [/반지름/, /중심 사이 거리/],
    [/서로 반대쪽/, /\\angle.*\\angle/],
  ],
  [
    circles.equalAreaObservers,
    "J30603",
    [/원 위의 점/, /넓이/],
    [/개수/, /\\angle/],
    [/삼각형/, /반지름/],
  ],
  [
    graphs.wrongReading,
    "J30402",
    [/이차함수/, /함숫값/, /기록/],
    [/틀린 입력/, /올바른 함숫값/],
    [/한 칸/, /다른 칸|다른 경우/],
  ],
  [
    graphs.vertexLocus,
    "J30402",
    [/이차함수/, /실수.*b/],
    [/꼭짓점 전체/, /그래프의 식/],
    [/모든 점/, /높이가.*0/],
  ],
  [
    trig.obtuseAreaDiagonal,
    "J30503",
    [/평행사변형/, /150/],
    [/대각선/, /제곱의 차/],
    [/넓이가 같은지/, /30/],
  ],
] as const;
