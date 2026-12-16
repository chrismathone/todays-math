import * as chords from "@/lib/examStudy/families/reasoning/stock/m3DecemberNinthChords";
import * as tangents from "@/lib/examStudy/families/reasoning/stock/m3DecemberNinthTangents";

export const ninthSubjects = [
  [
    chords.matchingFixedLengthChords,
    "J30601",
    [/원둘레/, /표시점/, /같은 길이/],
    [/가장 많이|최대/, /방법의 수|가지/],
    [/한 표시점|각 표시점/, /끝만|한 번/, /교차해도|교차 허용/],
  ],
  [
    chords.crossedDiagonalsParallelChords,
    "J30601",
    [/평행한 두 현|두 현.*평행/, /반대쪽/],
    [/교점/, /어느 현 쪽|중심.*얼마나/],
    [/AC/, /BD/, /교점/],
  ],
  [
    chords.rectangleFrameChordLengths,
    "J30601",
    [/직사각형.*틀/, /원의 중심|중심을 내부/],
    [/오른쪽/, /현의 길이/, /꼭짓점의 개수/],
    [/위아래/, /왼쪽/, /틀의 넓이/],
  ],
  [
    tangents.incirclesSharedBaseContact,
    "J30602",
    [/두 개의 삼각형|삼각형.*삼각형/, /공통 밑변/, /두 개가 서로.*접/],
    [/AQ/, /BQ/, /각각.*구/],
    [/둘레/, /반대쪽/, /내접원/],
  ],
  [
    tangents.discPassingOuterCorner,
    "J30602",
    [/벽/, /원판/, /모서리/],
    [/반지름/, /경로.*사용할 수 없는/],
    [/닿는 점/, /중심이 움직인 전체 길이/],
  ],
  [
    tangents.enclosingTwoTangentsAndArc,
    "J30602",
    [/원 밖/, /두 접선/, /두 호 중 하나/],
    [/어느 호|긴 호|짧은 호/, /전체의 길이/],
    [/줄/, /둘러싸인 영역/, /들어가/],
  ],
] as const;
