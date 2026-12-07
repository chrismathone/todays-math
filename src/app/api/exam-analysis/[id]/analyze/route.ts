import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examConflict,
  examNotFound,
  examUnavailable,
} from "@/lib/exam-analysis/access.server";
import { runExamAnalysis } from "@/lib/exam-analysis/analyzeRun.server";
import { examAnalyzeCalibration } from "@/lib/exam-analysis/calibrationApply.server";
import { examFileStorage } from "@/lib/exam-analysis/storage";

export const runtime = "nodejs";
/**
 * AI 호출이 끝날 때까지 요청 안에서 기다린다(mathlab 과 같다 — 실측 p95 28초 · 최대 43초, 재분석 1회 포함 여유).
 * 화면이 떠나도 함수는 끝까지 돌아 결과가 저장된다 — `supportsCancellation` 을 켜지 말 것.
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/** POST /api/exam-analysis/[id]/analyze — 기본 분석(처음 · 다시). 같은 지점 사람 누구나 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");
  const storage = examFileStorage();
  if (!storage) return examUnavailable("시험지 저장소가 준비되지 않았습니다.");
  const outcome = await runExamAnalysis(
    { paperId: id, scope: actor.scope, userId: actor.account.id },
    // 보정은 꺼져 있다(`EXAM_CALIBRATION_APPLY` — mathlab 과 같은 «측정 전용») → undefined, AI 값 그대로
    { storage, calibrate: await examAnalyzeCalibration() },
  );
  switch (outcome.kind) {
    case "not-found":
      return examNotFound();
    case "no-files":
      return examBadRequest(outcome.message);
    case "busy":
      return examConflict("이미 분석이 진행 중입니다.");
    case "failed":
      return NextResponse.json(
        { error: { code: "ANALYSIS_FAILED", message: outcome.message } },
        { status: 502 },
      );
    case "completed":
      return NextResponse.json({
        data: {
          analysisId: outcome.analysisId,
          status: "COMPLETED",
          totalQuestions: outcome.totalQuestions,
          totalPoints: outcome.totalPoints,
        },
      });
  }
}

export const POST = withErrorLog("/api/exam-analysis/[id]/analyze", handlePost);
