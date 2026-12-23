/**
 * GET /api/math-srs/arcade — 학습실 검사표(반 하나의 한 달).
 * 대응 계약: src/contracts/mathArcade.contract.ts `arcadeCheckResponseSchema`
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { handleArcadeCheck } from "@/lib/math-arcade/roundRoutes";

export const GET = withErrorLog("/api/math-srs/arcade", handleArcadeCheck);
