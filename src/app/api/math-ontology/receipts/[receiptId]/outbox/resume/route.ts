import { handleOntologyOperations } from "@/lib/math-ontology/routeHandlers.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const POST = withErrorLog(
  "/api/math-ontology/receipts/[receiptId]/outbox/resume",
  handleOntologyOperations,
);
