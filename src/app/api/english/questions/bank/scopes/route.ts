/** GET /api/english/questions/bank/scopes — 지문 문항 은행의 학년 · 유형마다 낼 수 있는 문항 수 */
import { getBankSheetScopes } from "@/lib/english/reading-bank/sheetHttp";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const GET = withErrorLog(
  "/api/english/questions/bank/scopes",
  getBankSheetScopes,
);
