import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishTrendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/english/trends — 오늘 영어 «기출분석»의 «학교 경향» 탭(2026-12-08 · 계획 문서 §4 5단계).
 * 수학 `/api/exam-analysis/trends` 와 같은 몸통 · 같은 관문 · 같은 지점 규칙이고, 영어 시험지만 영어 축(내신 6유형)으로 센다.
 * 🔴 한 주소는 한 과목만 — 수학 주소는 영어를, 이 주소는 수학을 섞지 않는다.
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts
 */
export const GET = withErrorLog(
  "/api/exam-analysis/english/trends",
  (request) => englishTrendHandlers.getTrends(request),
);
