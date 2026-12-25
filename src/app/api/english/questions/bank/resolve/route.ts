/** POST /api/english/questions/bank/resolve — 저장한 시험지의 문항을 고른 때의 판으로 다시 읽는다 */
import { postBankSheetResolve } from "@/lib/english/reading-bank/sheetHttp";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const POST = withErrorLog(
  "/api/english/questions/bank/resolve",
  postBankSheetResolve,
);
