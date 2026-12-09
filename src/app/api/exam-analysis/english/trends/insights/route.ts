import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishTrendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/english/trends/insights — 영어 인사이트 칸을 **읽기만** 한다(AI 를 부르지 않는다).
 * 글은 cron 배치가 만든다 — 영어는 기본이 규칙 기반 글(AI 는 `EXAM_ANALYSIS_ENGLISH_INSIGHT_AI=on` 일 때만).
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts (trendInsightResponseSchema)
 */
export const GET = withErrorLog(
  "/api/exam-analysis/english/trends/insights",
  (request) => englishTrendHandlers.getInsights(request),
);
