import { examQuestionPatchSchema } from "@/contracts/examAnalysis.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { examQuestionPatchResponse } from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string; questionNumber: string }> };

/**
 * PATCH /api/exam-analysis/[id]/questions/[questionNumber] — 문항 하나 교정(mathlab 그대로 · 수학 칸만).
 * 몸통(`ai_<field>` 보존 · 분포 다시 세기 · 교정 기록 · 분석 행 잠금 · 재분석이면 409)은 영어와 같이 쓴다(`paperRoutes.server.ts`).
 */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id, questionNumber } = await params;
  const parsed = examQuestionPatchSchema.safeParse(
    await readExamJson(request, 8_000),
  );
  if (!parsed.success) return examBadRequest("입력값이 올바르지 않습니다.");
  return examQuestionPatchResponse(
    actor,
    id,
    questionNumber,
    parsed.data,
    "MATH",
  );
}

export const PATCH = withErrorLog(
  "/api/exam-analysis/[id]/questions/[questionNumber]",
  handlePatch,
);
