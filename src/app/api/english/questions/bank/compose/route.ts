/** POST /api/english/questions/bank/compose — 범위마다 정한 수만큼 문항을 뽑는다 */
import { postBankSheetCompose } from "@/lib/english/reading-bank/sheetHttp";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const POST = withErrorLog(
  "/api/english/questions/bank/compose",
  postBankSheetCompose,
);
