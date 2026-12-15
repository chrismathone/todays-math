import * as chords from "@/lib/examStudy/families/reasoning/stock/m3DecemberSeventhChords";
import * as tangents from "@/lib/examStudy/families/reasoning/stock/m3DecemberSeventhTangents";

export const seventhSubjects = [
  [
    chords.equalOppositeAreas,
    "J30601",
    [/두 현|교점/, /두 삼각형/, /넓이가 같/],
    [/현|CD/, /평행한 두 변/],
    [/교점/, /넓이가 같/],
  ],
  [
    chords.midpointOfThreeChords,
    "J30601",
    [/서로 다른 네 점|공통인 점/, /중점/],
    [/반지름/, /AC/],
    [/MN/, /NP/, /MP/, /AM/],
  ],
  [
    chords.foldedDiscChords,
    "J30601",
    [/접힌 자국|접으면/, /원 둘레/, /중심/],
    [/교차|만나|교점/, /내부|원 안|둘레/],
    [/옮겨|대칭/, /세 경우|각각/],
  ],
  [
    tangents.sameSideTangentCircles,
    "J30602",
    [/두 원/, /같은 쪽/, /서로.*접/],
    [/반지름/, /어느 비|분할/],
    [/수선의 발|투영/, /나누는지|분할/],
  ],
  [
    tangents.twoDiscsInCap,
    "J30602",
    [/큰 원/, /직선/, /같은 크기/],
    [/가장 큰|최대/, /정수|자연수/, /반지름/],
    [/안쪽에서 접|내접/, /내부.*겹치지|서로 겹치지/],
  ],
  [
    tangents.sharedTangentReports,
    "J30602",
    [/두 점|두 관측점/, /접선의 길이/],
    [/접할 수|직선.*접/, /접점.*두 점 사이|접점.*위치/],
    [/거리 기록/, /기록 자체|배치.*가능/],
  ],
] as const;
