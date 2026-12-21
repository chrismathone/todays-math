import { handleOntologyOperations } from "@/lib/math-ontology/routeHandlers.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const GET = withErrorLog(
  "/api/math-ontology/history",
  handleOntologyOperations,
);
