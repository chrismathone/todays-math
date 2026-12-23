/**
 * POST /api/math-study/homeworks/{id}/cancel — 수학 학습실 과제 거두기(멱등).
 * 대응 계약: src/contracts/mathStudyHomework.contract.ts `mathStudyHomeworkResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleMathStudyHomeworkCancel } from "@/lib/math-study/routes";

export const POST = withErrorLog(
  "/api/math-study/homeworks/[id]/cancel",
  handleMathStudyHomeworkCancel,
);
