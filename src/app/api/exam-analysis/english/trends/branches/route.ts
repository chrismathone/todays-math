import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishTrendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/english/trends/branches — 영어 학교 경향을 어느 지점으로 보나(수학과 같은 규칙 ·
 * 최고관리자의 고를 목록은 분석이 끝난 **영어** 시험지가 있는 지점).
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts (trendBranchesResponseSchema)
 */
export const GET = withErrorLog(
  "/api/exam-analysis/english/trends/branches",
  (request) => englishTrendHandlers.getBranches(request),
);
