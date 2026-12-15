import * as medium from "@/lib/examStudy/families/reasoning/stock/m3DecemberTwelfthMediumCyclic";
import * as high from "@/lib/examStudy/families/reasoning/stock/m3DecemberTwelfthHighCyclic";

export const twelfthSubjects = [
  [
    medium.tangentAndSecantLengths,
    "J30604",
    [/원 밖/, /접선/, /다른 반직선/],
    [/PA/, /PB/, /각각 구/],
    [/PT/, /AB/, /각을 이용/],
  ],
  [
    medium.inscribedParallelBasesOptions,
    "J30604",
    [/볼록사각형/, /평행/, /두 옆변/],
    [/DC/, /가능한/, /다른 길이/],
    [/직선 사이 거리/, /네 꼭짓점이 한 원/],
  ],
  [
    medium.crossedTangentsFromSharedChord,
    "J30604",
    [/서로 다른 두 원/, /만나고/, /같은 쪽에 놓이며/],
    [/같은 쪽인지 반대쪽인지/, /AT/, /BT/],
    [/첫째 원에서/, /둘째 원에서/, /접선의 교점/],
  ],
  [
    high.diameterDiagonalAcrossTwoLegAssignments,
    "J30604",
    [/지름/, /두 직각변/, /이 순서로/],
    [/BD/, /가능한 길이/],
    [/순서를 따지지 않으면/, /원주각/, /닮음/],
  ],
  [
    high.threePerpendicularFeetOnOneLine,
    "J30604",
    [/외접원/, /수선의 발/, /각각/],
    [/한 직선 위/, /BZX/],
    [/BC/, /CA/, /AB/],
  ],
  [
    high.threeCornerCirclesMeet,
    "J30604",
    [/다른 점/, /세 점.*지나는 원/, /삼각형.*내부/],
    [/원에도 놓이는지/, /DPE/],
    [/DEF/, /두 원|원이/, /만난다/],
  ],
] as const;
