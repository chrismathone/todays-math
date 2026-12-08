import { englishExamQuestionPatchSchema } from "@/contracts/examAnalysis.contract";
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
 * PATCH /api/exam-analysis/english/[id]/questions/[questionNumber] — 영어 문항 하나 교정(오늘 영어 «기출분석», 2026-12-08).
 * 허용값은 영어(유형 6 · 능력 4 — mathlab 영어 갈래). 몸통은 수학과 같다(`paperRoutes.server.ts`) — 난이도를 고치면 «교사 판단» 표지.
 */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id, questionNumber } = await params;
  const parsed = englishExamQuestionPatchSchema.safeParse(
    await readExamJson(request, 8_000),
  );
  if (!parsed.success) return examBadRequest("입력값이 올바르지 않습니다.");
  return examQuestionPatchResponse(
    actor,
    id,
    questionNumber,
    parsed.data,
    "ENGLISH",
  );
}

export const PATCH = withErrorLog(
  "/api/exam-analysis/english/[id]/questions/[questionNumber]",
  handlePatch,
);
