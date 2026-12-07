import { recomputeDbDeps } from "@/lib/exam-analysis/admin/calibrationDb.server";
import {
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import {
  recomputeCalibrations,
  recomputeResponse,
} from "@/lib/exam-analysis/calibrationRecompute";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * POST — «다시 계산»: 선생님 교정 누적분을 전 필드 재집계해 보정 줄을 고친다(시험지마다 최신 분석 하나).
 * 측정 전용 — 새 분석에는 적용하지 않는다(`EXAM_CALIBRATION_APPLY`).
 */
async function handlePost(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const summary = await recomputeCalibrations(
    recomputeDbDeps,
    new Date().toISOString(),
  );
  return adminJson({ data: recomputeResponse(summary) });
}

export const POST = withErrorLog(
  "/api/admin/exam-analysis/calibration/recompute",
  handlePost,
);
