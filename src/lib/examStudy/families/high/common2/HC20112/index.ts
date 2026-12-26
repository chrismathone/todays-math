/**
 * 공통수학2 HC20112 «자취의 방정식» — 10공수2-01-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   01-04 는 원의 방정식이다. 연 범위(총괄 2026-12-24): 조건을 만족시키는 점이 그리는 직선과 원. 포물선이나 다른 곡선이 답인 것은 넣지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { rightAngle } from "./rightAngle";
import { locusDistance } from "./locusDistance";
import { movingWritten } from "./movingWritten";
import { kSegmentWritten } from "./kSegmentWritten";
import { ratioArea } from "./ratioArea";
import { ratioCircle } from "./ratioCircle";
import { ratioWritten } from "./ratioWritten";
import { centroidLocus } from "./centroidLocus";
import { diffSquares } from "./diffSquares";
import { innerLocus } from "./innerLocus";
import { kCentre } from "./kCentre";
import { sumSquares } from "./sumSquares";

export const lesson: HighLessonSpecs = {
  lesson: "HC20112",
  specs: [
    ratioCircle,
    sumSquares,
    diffSquares,
    kCentre,
    innerLocus,
    centroidLocus,
    rightAngle,
    ratioWritten,
    ratioArea,
    locusDistance,
    movingWritten,
    kSegmentWritten,
  ],
};
