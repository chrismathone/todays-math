import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { scanHandlers } from "@/lib/concept-blank/scan/routes.server";

export const runtime = "nodejs";
export const maxDuration = 300;
export const GET = withErrorLog(
  "/api/concept-blank/scan/submissions/[id]",
  scanHandlers.get,
);
export const DELETE = withErrorLog(
  "/api/concept-blank/scan/submissions/[id]",
  scanHandlers.cancelEmpty,
  { metadataOnly: true },
);
