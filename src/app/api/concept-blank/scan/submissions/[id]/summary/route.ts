import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { scanHandlers } from "@/lib/concept-blank/scan/routes.server";

export const runtime = "nodejs";
/** 채점 기록의 요약 상세 — 교사 전용 · 문항별 판정만(사진 · 답 글 · 판정 글 없음). */
export const GET = withErrorLog(
  "/api/concept-blank/scan/submissions/[id]/summary",
  scanHandlers.recordSummary,
  { metadataOnly: true },
);
