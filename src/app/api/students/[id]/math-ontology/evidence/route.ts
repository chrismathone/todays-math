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
  // 학생 기록을 읽는 길 — math-srs/insight 처럼 거절 기록에 질의 · 경로 값을 싣지 않는다.
  { metadataOnly: true },
);
