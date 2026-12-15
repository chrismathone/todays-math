import * as extrema from "@/lib/examStudy/families/reasoning/stock/m3DecemberThirdExtrema";
import * as trig from "@/lib/examStudy/families/reasoning/stock/m3DecemberThirdTrig";
import * as circles from "@/lib/examStudy/families/reasoning/stock/m3DecemberThirdCircles";

export const thirdSubjects = [
  [
    extrema.cappedBonus,
    "J30403",
    [/점수/, /보너스/],
    [/최댓값|최대/],
    [/한도|넘으면|구간/],
  ],
  [
    extrema.weightedScores,
    "J30403",
    [/두 과제|두 점수|두 이차함수/, /점수/],
    [/w|가중/, /최댓값|최대/],
    [/곱하고|가중/, /가장 컸/],
  ],
  [
    extrema.targetInterval,
    "J30403",
    [/함수/, /목표.*높이/],
    [/합의 최솟값/, /범위/],
    [/거리/, /두 목표/],
  ],
  [
    extrema.balancedCorrection,
    "J30403",
    [/오차/, /보정/],
    [/절댓값/, /작게/],
    [/같은 실수|일정/, /빼서|모든 입력/],
  ],
  [
    trig.linkedRatios,
    "J30501",
    [/직각삼각형/, /\\sin/, /\\cos/],
    [/빗변.*합|빗변.*더/],
    [/맞은편/, /두 개|둘째|두 빗변/],
  ],
  [
    trig.quarterInequality,
    "J30502",
    [/사분원/, /수선/],
    [/곱/, /가장 클|최댓값/],
    [/가로 반지름/, /수선의 발/],
  ],
  [
    trig.brokenSupports,
    "J30503",
    [/수직/, /두 벽|지지대/],
    [/교차점|교점/, /높이/],
    [/탄젠트|\\tan/, /바닥/],
  ],
  [
    circles.midpointExtrema,
    "J30601",
    [/현/, /중점/],
    [/최솟값/, /최댓값/],
    [/내부/, /움직/],
  ],
  [
    circles.incircleArea,
    "J30602",
    [/내접원/, /수직/],
    [/반지름/, /더 큰/],
    [/중점/, /같은.*방향/],
  ],
  [
    circles.twoBisectors,
    "J30603",
    [/원 위/, /이등분선/],
    [/각.*크기|\\angle.*크기/],
    [/각각 원과|다시 만나/, /호/],
  ],
] as const;
