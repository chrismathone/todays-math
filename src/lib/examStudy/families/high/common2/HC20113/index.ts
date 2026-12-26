/**
 * 공통수학2 HC20113 «두 원의 교점을 지나는 도형의 방정식» — 10공수2-01-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   01-04 의 원의 방정식에서 바로 유도되는 응용. 연 범위(총괄 2026-12-24): 두 원의 교점을 지나는 직선과 원. 두 원의 위치 관계(HC20114)를 물어 푸는 것은 넣지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { commonChord } from "./commonChord";
import { chordPoint } from "./chordPoint";
import { throughPoint } from "./throughPoint";
import { centreOnLine } from "./centreOnLine";
import { chordLength } from "./chordLength";
import { smallestCircle } from "./smallestCircle";
import { bisectCircle } from "./bisectCircle";
import { chordWritten } from "./chordWritten";
import { throughWritten } from "./throughWritten";
import { givenLength } from "./givenLength";
import { maxArea } from "./maxArea";
import { radiusWritten } from "./radiusWritten";

export const lesson: HighLessonSpecs = {
  lesson: "HC20113",
  specs: [
    commonChord,
    chordPoint,
    throughPoint,
    centreOnLine,
    chordLength,
    smallestCircle,
    bisectCircle,
    chordWritten,
    throughWritten,
    givenLength,
    maxArea,
    radiusWritten,
  ],
};
