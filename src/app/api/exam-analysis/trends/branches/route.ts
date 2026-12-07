import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { trendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/trends/branches — 학교 경향을 어느 지점으로 보나.
 * 원장 · 강사는 자기 지점(고르기 없음). 최고관리자는 분석이 끝난 시험지가 있는 지점 목록과 지금 지점
 * (`branch` 가 있는 지점이면 그것, 아니면 가장 최근에 분석이 끝난 지점).
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts (trendBranchesResponseSchema)
 */
export const GET = withErrorLog(
  "/api/exam-analysis/trends/branches",
  (request) => trendHandlers.getBranches(request),
);
