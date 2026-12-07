import { handleOntologyAssist } from "@/lib/math-ontology/retrieval/assist.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 120;
export const POST = withErrorLog(
  "/api/math-ontology/assist",
  handleOntologyAssist,
);
