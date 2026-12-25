/** POST /api/english/questions/bank/candidates — 시험지에 담거나 바꿀 문항 한 쪽 */
import { postBankSheetCandidates } from "@/lib/english/reading-bank/sheetHttp";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const POST = withErrorLog(
  "/api/english/questions/bank/candidates",
  postBankSheetCandidates,
);
