import "server-only";
import { db } from "@/lib/db";
import {
  calibrateQuestions,
  EXAM_CALIBRATION_APPLY,
  loadCalibrationSet,
  type CalibrationSource,
} from "./calibration";
import type { ExamQuestionCalibration } from "./engine";

/** 저장된 보정 줄(`mathlab_metadata_calibration`) — 과목마다 필드 하나에 한 줄 */
export const calibrationSourceFromDb: CalibrationSource = {
  findCalibrations: (subject) =>
    db.mathlabMetadataCalibration.findMany({
      where: { subject: subject as "MATH" | "ENGLISH" },
      select: {
        field: true,
        kind: true,
        globalBias: true,
        bucketShifts: true,
        totalCorrections: true,
        updatedAt: true,
      },
    }),
};

/**
 * 분석 라우트가 엔진에 넘길 보정. 꺼져 있으면(`EXAM_CALIBRATION_APPLY` — 기본) DB 를 읽지 않고 undefined —
 * 엔진은 AI 값을 그대로 쓴다(mathlab 과 같다). 과목의 보정 줄만 읽는다 — 영어 분석에 수학 보정이 입혀지지 않게(계획 §6.4).
 */
export async function examAnalyzeCalibration(
  apply: boolean = EXAM_CALIBRATION_APPLY,
  source: CalibrationSource = calibrationSourceFromDb,
  subject: "MATH" | "ENGLISH" = "MATH",
): Promise<ExamQuestionCalibration | undefined> {
  if (!apply) return undefined;
  return calibrateQuestions(await loadCalibrationSet(source, subject));
}
