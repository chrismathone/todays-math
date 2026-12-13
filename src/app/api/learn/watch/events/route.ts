import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { watchEvidenceRoute } from "@/lib/learn/watchEvidenceRoutes";

export const POST = withErrorLog(
  "/api/learn/watch/events",
  (request: Request) => watchEvidenceRoute(request, false, "event"),
);
