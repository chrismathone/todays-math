/**
 * GET /api/math-study/homeworks — 내가 낸 수학 학습실 과제(취소 포함 · 최근 것부터).
 * POST /api/math-study/homeworks — 과제 내기(requestId 로 멱등).
 * 대응 계약: src/contracts/mathStudyHomework.contract.ts
 *   `mathStudyHomeworkListResponseSchema` · `mathStudyHomeworkCreateSchema` · `mathStudyHomeworkResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  handleMathStudyHomeworkCreate,
  handleMathStudyHomeworkList,
} from "@/lib/math-study/routes";

export const GET = withErrorLog(
  "/api/math-study/homeworks",
  handleMathStudyHomeworkList,
);
export const POST = withErrorLog(
  "/api/math-study/homeworks",
  handleMathStudyHomeworkCreate,
);
