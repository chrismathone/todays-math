import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { scanHandlers } from "@/lib/concept-blank/scan/routes.server";

export const runtime = "nodejs";
/** 부별 참조는 요청 본문으로만 받고, 오류에도 원문을 남기지 않는다. */
export const POST = withErrorLog(
  "/api/concept-blank/scan/assignments",
  scanHandlers.assignment,
  { metadataOnly: true },
);
