import { handleOntologyOperations } from "@/lib/math-ontology/routeHandlers.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 60;
export const POST = withErrorLog(
  "/api/math-ontology/receipts/[receiptId]/feedback",
  handleOntologyOperations,
);
