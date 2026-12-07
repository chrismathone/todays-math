import { handleOntologyRead } from "@/lib/math-ontology/retrieval/read.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 60;
async function handleGet(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handleOntologyRead(request, (await context.params).id);
}
export const GET = withErrorLog(
  "/api/students/[id]/math-ontology/evidence",
  handleGet,
);
