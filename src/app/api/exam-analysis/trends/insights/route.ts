import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { trendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/trends/insights — 거르기(학년 · 학교명)에 맞는 인사이트 칸을 **읽기만** 한다.
 * 원본의 POST(누를 때마다 AI)는 옮기지 않았다 — 글은 cron 배치(`insights/cron`)가 만든다.
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts (trendInsightResponseSchema)
 */
export const GET = withErrorLog(
  "/api/exam-analysis/trends/insights",
  (request) => trendHandlers.getInsights(request),
);
