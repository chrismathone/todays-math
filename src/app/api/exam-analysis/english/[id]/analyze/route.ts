import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import { ENGLISH_ANALYSIS_PROFILE } from "@/lib/exam-analysis/english/analysisProfile.server";
import { examAnalyzeResponse } from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
/** 수학 분석 라우트와 같다 — AI 호출이 끝날 때까지 요청 안에서 기다린다. `supportsCancellation` 을 켜지 말 것 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/exam-analysis/english/[id]/analyze — 영어 기본 분석(처음 · 다시). 오늘 영어 «기출분석»(2026-12-08).
 * 걸음(원자적 잡기 · 실패하면 옛 분석 그대로 · 선생님 교정 다시 입히기 · 한 트랜잭션 저장)은 수학과 같고, 지시문 · 문항 칸은 영어 판이다.
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examAnalyzeResponse(
    actor,
    (await params).id,
    ENGLISH_ANALYSIS_PROFILE,
  );
}

export const POST = withErrorLog(
  "/api/exam-analysis/english/[id]/analyze",
  handlePost,
);
