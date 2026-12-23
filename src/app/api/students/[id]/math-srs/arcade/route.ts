/**
 * GET /api/students/{id}/math-srs/arcade — 학생 하나의 학습실 기록(다시 볼 유형 · 최근 판).
 * 대응 계약: src/contracts/mathArcade.contract.ts `arcadeTeacherResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleArcadeTeacherStudent } from "@/lib/math-arcade/roundRoutes";

export const GET = withErrorLog(
  "/api/students/[id]/math-srs/arcade",
  handleArcadeTeacherStudent,
);
