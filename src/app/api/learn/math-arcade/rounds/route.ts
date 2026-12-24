/**
 * POST /api/learn/math-arcade/rounds — 본인의 학습실 한 판 기록.
 * 대응 계약: src/contracts/mathArcade.contract.ts `arcadeRoundInputSchema` · `arcadeRoundSavedResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleArcadeRoundSave } from "@/lib/math-arcade/roundRoutes";

export const POST = withErrorLog(
  "/api/learn/math-arcade/rounds",
  handleArcadeRoundSave,
);
