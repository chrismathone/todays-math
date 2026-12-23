/**
 * GET /api/math-study/classes — 수학 학습실 과제의 대상 고르기(운영 중인 반 · 지금 학생).
 * 대응 계약: src/contracts/mathStudyHomework.contract.ts `mathStudyClassesResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleMathStudyClasses } from "@/lib/math-study/routes";

export const GET = withErrorLog(
  "/api/math-study/classes",
  handleMathStudyClasses,
);
