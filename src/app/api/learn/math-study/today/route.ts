/**
 * GET /api/learn/math-study/today — 로그인한 학생의 수학 학습실 과제: 오늘 몫과 밀린 몫.
 * 대응 계약: src/contracts/mathStudyHomework.contract.ts `mathStudyTodayResponseSchema`
 * 서버 컴포넌트는 같은 값을 `src/lib/math-study/studentHome.ts` 의 `loadMathStudyToday` 로 읽는다.
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleMathStudyToday } from "@/lib/math-study/routes";

export const GET = withErrorLog(
  "/api/learn/math-study/today",
  handleMathStudyToday,
);
