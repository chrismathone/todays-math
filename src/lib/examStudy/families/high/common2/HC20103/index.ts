/**
 * 공통수학2 HC20103 «선분의 내분점» — 10공수2-01-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { allFourthVertices } from "./all-fourth-vertices";
import { axisCrossing } from "./axis-crossing";
import { bisectorArea } from "./bisector-area";
import { bisectorFoot } from "./bisector-foot";
import { bisectorLength } from "./bisector-length";
import { bisectorMeet } from "./bisector-meet";
import { bisectorParallelogram } from "./bisector-parallelogram";
import { divideInPlane } from "./divide-in-plane";
import { divideOnLine } from "./divide-on-line";
import { endpointFromDivision } from "./endpoint-from-division";
import { fourthVertex } from "./fourth-vertex";
import { fourthVertexCases } from "./fourth-vertex-cases";
import { lettersFromDivision } from "./letters-from-division";
import { parallelogramConstant } from "./parallelogram-constant";
import { originMin } from "./origin-min";
import { paceMin } from "./pace-min";
import { pinned } from "./pins";
import { quadrantPairs } from "./quadrant-pairs";
import { quadrantRange } from "./quadrant-range";
import { ratioOfPoint } from "./ratio-of-point";
import { sumSquaresMin } from "./sum-squares-min";
import { rhombusRectangle } from "./rhombus-rectangle";

/** 고정하기 전의 유형(차례 그대로) — `pins.ts` 의 끼우는 자리를 맞출 때 쓴다 */
export const unpinned = [
  divideOnLine,
  endpointFromDivision,
  divideInPlane,
  ratioOfPoint,
  axisCrossing,
  lettersFromDivision,
  fourthVertex,
  allFourthVertices,
  fourthVertexCases,
  rhombusRectangle,
  parallelogramConstant,
  bisectorFoot,
  bisectorArea,
  bisectorMeet,
  bisectorLength,
  bisectorParallelogram,
  quadrantRange,
  quadrantPairs,
  originMin,
  sumSquaresMin,
  paceMin,
];

export const lesson: HighLessonSpecs = {
  lesson: "HC20103",
  // 재검토에서 글자까지 고정한 29문항은 `pins.ts` 가 고르는 차례 앞에 둔다.
  specs: pinned(unpinned),
};
