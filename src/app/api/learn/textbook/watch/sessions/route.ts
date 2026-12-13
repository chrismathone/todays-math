import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { watchEvidenceRoute } from "@/lib/learn/watchEvidenceRoutes";

export const POST = withErrorLog(
  "/api/learn/textbook/watch/sessions",
  (request: Request) => watchEvidenceRoute(request, true, "open"),
);
