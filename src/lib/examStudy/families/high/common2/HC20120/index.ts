/**
 * 공통수학2 HC20120 «점과 직선에 대한 대칭이동» — 10공수2-01-07.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   01-07 은 원점 · x축 · y축 · 직선 y=x 에 대한 대칭이동이다. 연 범위(총괄 2026-12-24): 점에 대한 대칭과 직선에 대한 점의 대칭, 그것을 이용한 최단 거리. 직선의 직선에 대한 대칭은 y=x, 좌표축, 점의 대칭을 두 번 쓰는 것까지다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { centerPair } from "./centerPair";
import { centerOn } from "./centerOn";
import { linePoint } from "./linePoint";
import { findAxis } from "./findAxis";
import { twoCenters } from "./twoCenters";
import { twiceLine } from "./twiceLine";
import { imageOnCircle } from "./imageOnCircle";
import { axisWritten } from "./axisWritten";
import { pathInverse } from "./pathInverse";
import { pathWritten } from "./pathWritten";

export const lesson: HighLessonSpecs = {
  lesson: "HC20120",
  specs: [
    centerPair,
    centerOn,
    linePoint,
    findAxis,
    twoCenters,
    twiceLine,
    imageOnCircle,
    axisWritten,
    pathInverse,
    pathWritten,
  ],
};
