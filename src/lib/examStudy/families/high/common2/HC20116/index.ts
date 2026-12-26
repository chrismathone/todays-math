/**
 * 공통수학2 HC20116 «원의 접선의 방정식(1)» — 10공수2-01-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { slopeTangent } from "./slopeTangent";
import { pointTangent } from "./pointTangent";
import { relTangent } from "./relTangent";
import { slopeTangentMoved } from "./slopeTangentMoved";
import { pointTangentMoved } from "./pointTangentMoved";
import { axisArea } from "./axisArea";
import { contactPoint } from "./contactPoint";
import { slopeWritten } from "./slopeWritten";
import { tangentMeet } from "./tangentMeet";
import { contactWritten } from "./contactWritten";

export const lesson: HighLessonSpecs = {
  lesson: "HC20116",
  specs: [
    slopeTangent,
    pointTangent,
    relTangent,
    slopeTangentMoved,
    pointTangentMoved,
    axisArea,
    contactPoint,
    slopeWritten,
    tangentMeet,
    contactWritten,
  ],
};
