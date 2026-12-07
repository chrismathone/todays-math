import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { scanHandlers } from "@/lib/concept-blank/scan/routes.server";

export const runtime = "nodejs";
export const GET = withErrorLog(
  "/api/concept-blank/scan/records/choices",
  scanHandlers.recordChoices,
  { metadataOnly: true },
);
