import { handleOntologyOperations } from "@/lib/math-ontology/routeHandlers.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 600;
export const POST = withErrorLog(
  "/api/math-ontology/publish/jobs/[jobId]/recover",
  handleOntologyOperations,
);
