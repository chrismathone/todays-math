import { handleOntologyStage } from "@/lib/math-ontology/publish/stageHandler";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const POST = withErrorLog(
  "/api/math-ontology/publish/stage",
  handleOntologyStage,
);
