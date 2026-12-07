import { handleOntologyAssist } from "@/lib/math-ontology/retrieval/assist.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 120;
export const POST = withErrorLog(
  "/api/math-ontology/assist",
  handleOntologyAssist,
  // 학생 기록을 읽는 길 — math-srs/insight 처럼 거절 기록에 질의 · 경로 값을 싣지 않는다.
  { metadataOnly: true },
);
