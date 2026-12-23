/** GET · PATCH /api/english/items/{code} — 영어 문항 하나 읽기 · 메타데이터 고치기(`englishItem.contract.ts`) */
import { getEnglishItem, patchEnglishItem } from "@/lib/english/items/http";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const GET = withErrorLog("/api/english/items/[code]", getEnglishItem);
export const PATCH = withErrorLog(
  "/api/english/items/[code]",
  patchEnglishItem,
);
