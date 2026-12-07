import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { trendHandlers } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/trends — 기출분석 «학교 경향» 탭(mathlab `trends` GET).
 *  - `?mode=dashboard` 지점의 시험지 전부로 같은 시험을 한 장으로 센 뒤 학년 · 학교명으로 걸러 집계한다
 *  - 없으면 학교별 경향 — 배치가 집계해 둔 줄(🔴 `period = 'ai-insight'` 줄은 뺀다)
 * 지점: 원장 · 강사는 자기 지점(`branch` 를 읽지 않는다) · 최고관리자는 `branch` 로 고른다.
 * 대응 계약: src/contracts/examAnalysisTrends.contract.ts
 */
export const GET = withErrorLog("/api/exam-analysis/trends", (request) =>
  trendHandlers.getTrends(request),
);
