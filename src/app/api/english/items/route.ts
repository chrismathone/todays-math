/** GET /api/english/items?query=… — 영어 문항 찾기(`englishItem.contract.ts`) */
import { listEnglishItems } from "@/lib/english/items/http";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const GET = withErrorLog("/api/english/items", listEnglishItems);
