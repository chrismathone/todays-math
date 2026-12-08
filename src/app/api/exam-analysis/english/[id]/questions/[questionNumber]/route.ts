import { englishExamQuestionPatchSchema } from "@/contracts/examAnalysis.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { englishQuestionReview } from "@/lib/exam-analysis/english/questionReview";
import { examQuestionPatchResponse } from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string; questionNumber: string }> };

/**
 * PATCH /api/exam-analysis/english/[id]/questions/[questionNumber] — 영어 문항 하나 교정(오늘 영어 «기출분석», 2026-12-08).
 * 허용값은 영어(유형 6 · 능력 5). 몸통은 수학과 같다(`paperRoutes.server.ts`) — 난이도를 고치면 «교사 판단» 표지.
 * 문항 근거(`english_analysis`)는 영어 판이 입힌다 — 출처를 고치면 «교사 확인» · 소문항 배점 합계 검사(`englishQuestionReview`).
 */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id, questionNumber } = await params;
  // 근거 기록은 칸이 많다(소문항 20 · 조건 12줄 …) — 계약이 허용하는 가장 긴 기록이 들어가는 상한(20-lessons 2026-10-21)
  const parsed = englishExamQuestionPatchSchema.safeParse(
    await readExamJson(request, 160_000),
  );
  if (!parsed.success) {
    const custom = parsed.error.issues.find((i) => i.code === "custom");
    return examBadRequest(custom?.message ?? "입력값이 올바르지 않습니다.");
  }
  const { english_analysis, ...fields } = parsed.data;
  return examQuestionPatchResponse(
    actor,
    id,
    questionNumber,
    fields,
    "ENGLISH",
    englishQuestionReview(english_analysis, fields.points),
  );
}

export const PATCH = withErrorLog(
  "/api/exam-analysis/english/[id]/questions/[questionNumber]",
  handlePatch,
);
