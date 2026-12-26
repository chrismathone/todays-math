/**
 * 공통수학2 HC20216 «산술기하평균, 코시-슈바르츠의 부등식» — 10공수2-02-08.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   02-08 은 «간단한 절대부등식»의 증명이다. 연 범위(총괄 2026-12-24): 산술평균과 기하평균의 관계, 실수 네 개(변수 둘)의 코시-슈바르츠 부등식. 등호가 성립하는 때를 반드시 밝힌다. 변수 셋이 넘는 일반형은 쓰지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { sharpFactor } from "./sharp-factor";
import { rootSign } from "./root-sign";
import { meanDomain } from "./mean-domain";
import { groupPair } from "./group-pair";

export const lesson: HighLessonSpecs = {
  lesson: "HC20216",
  specs: [groupPair, meanDomain, rootSign, sharpFactor],
};
