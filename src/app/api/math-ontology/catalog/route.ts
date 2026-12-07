import { handleOntologyRead } from "@/lib/math-ontology/retrieval/read.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 60;
export const GET = withErrorLog(
  "/api/math-ontology/catalog",
  (request: Request) => handleOntologyRead(request),
);
