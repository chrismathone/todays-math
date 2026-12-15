import * as chords from "@/lib/examStudy/families/reasoning/stock/m3DecemberTenthChords";
import * as tangents from "@/lib/examStudy/families/reasoning/stock/m3DecemberTenthTangents";

export const tenthSubjects = [
  [
    chords.circumcentersAtThreeHeights,
    "J30601",
    [/세 점.*지나는 원|외접원/, /중점/, /수직/],
    [/중심/, /변 위/, /반지름이 가장 작은|최소 반지름/],
    [/HP|높이/, /경우 각각|세 경우/],
  ],
  [
    chords.disjointRegularPolygons,
    "J30601",
    [/원둘레/, /표시점/, /정삼각형/, /정오각형/],
    [/최소 개수|최소한/, /정오각형의 개수/],
    [/꼭짓점.*겹/, /먼저 고정|하나를 고정/],
  ],
  [
    chords.archRiseRatio,
    "J30601",
    [/두 현/, /중점/, /짧은 호/],
    [/호의 높이/, /반지름/],
    [/수직/, /높이.*배/],
  ],
  [
    tangents.twoCommonTangentIntersections,
    "J30602",
    [/두 원/, /같은 쪽/, /반대쪽/, /공통접선/],
    [/두 중심 사이의 거리/, /네 점.*순서/],
    [/교점.*교점/, /EI/],
  ],
  [
    tangents.tangentReadingsBetweenRails,
    "J30602",
    [/두 평행선|위아래/, /아래쪽 직선.*접/, /두 점/],
    [/반지름/, /접점의 위치/, /있는지/],
    [/접선 길이의 제곱/, /기록.*두 가지/],
  ],
  [
    tangents.parallelSecondTangents,
    "J30602",
    [/접선 위에/, /나머지 접선/, /서로 평행/],
    [/AQ/, /같은 쪽인지 반대쪽인지/],
    [/PB/, /QC/, /나머지 접선/],
  ],
] as const;
