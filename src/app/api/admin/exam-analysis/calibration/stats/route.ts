import { listLatestAnalyses } from "@/lib/exam-analysis/admin/calibrationDb.server";
import {
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import {
  calibrationStatsOf,
  CALIBRATION_STATS_TAKE,
} from "@/lib/exam-analysis/calibrationRecompute";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * GET — «난이도 보정» 탭: 선생님 교정(ai_difficulty → difficulty)을 서비스 전역으로 센 것.
 * 난이도는 전국 절대 기준이라 지점을 가르지 않는다(원본 그대로).
 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const rows = await listLatestAnalyses(CALIBRATION_STATS_TAKE);
  return adminJson({ data: calibrationStatsOf(rows) });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/calibration/stats",
  handleGet,
);
