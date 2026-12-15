import * as medium from "@/lib/examStudy/families/reasoning/stock/m3DecemberEleventhMediumAngles";
import * as high from "@/lib/examStudy/families/reasoning/stock/m3DecemberEleventhHighAngles";

export const eleventhSubjects = [
  [
    medium.circlesOnTwoLegDiameters,
    "J30603",
    [/삼각형/, /90/, /지름으로 하는 원.*지름으로 하는 원/],
    [/제외하고 만나는 점/, /거리/],
    [/두 원/, /AB/, /AC/],
  ],
  [
    medium.exteriorBisectorOnCircle,
    "J30603",
    [/내각의 이등분선/, /외각의 이등분선/, /다시 만나는 점/],
    [/호.*어디에/, /EBA/],
    [/외각/, /원과 다시 만나는 점/, /세 꼭짓점/],
  ],
  [
    medium.reflectedViewpointsAcrossChord,
    "J30603",
    [/현/, /긴 호 내부/, /짧은 호 내부/],
    [/내부와 외부/, /중심 사이 거리/],
    [/대칭이동한 점/, /대칭이동한 원/],
  ],
  [
    medium.angleThresholdOnRay,
    "J30603",
    [/반직선/, /30/, /점.*움직/],
    [/둔각/, /직각/, /예각/, /범위/],
    [/빠짐없이/, /AP/],
  ],
  [
    high.maximalTriangleAreasByViewingAngle,
    "J30603",
    [/한 원|원 위/, /현/, /45/, /135/],
    [/넓이의 최댓값/, /놓이는 곳/],
    [/삼각형/, /경우 각각/],
  ],
  [
    high.angleLociAndTwoPerpendiculars,
    "J30603",
    [/두 점|선분/, /중점/, /지나는 수직선.*지나는 수직선/],
    [/개수/, /30/, /150/],
    [/각 수직선/, /길이는/, /순서로/],
  ],
  [
    high.cyclicPentagonRecordInterval,
    "J30603",
    [/다섯 점/, /오각형/, /내각/],
    [/실수.*범위/, /겹치게 되는 꼭짓점/],
    [/기록/, /105\+t/, /95-t/],
  ],
  [
    high.pairedObserversForThreeChords,
    "J30603",
    [/원둘레/, /표시점/, /현 세 개/],
    [/최소 몇 점/, /조합의 수/],
    [/세 현 각각/, /예각/, /둔각/],
  ],
] as const;
