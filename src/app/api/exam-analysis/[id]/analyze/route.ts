import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import { examAnalyzeResponse } from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
/**
 * AI 호출이 끝날 때까지 요청 안에서 기다린다(mathlab 과 같다 — 실측 p95 28초 · 최대 43초, 재분석 1회 포함 여유).
 * 화면이 떠나도 함수는 끝까지 돌아 결과가 저장된다 — `supportsCancellation` 을 켜지 말 것.
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/** POST /api/exam-analysis/[id]/analyze — 기본 분석(처음 · 다시). 같은 지점 사람 누구나. 수학 판(기본) */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examAnalyzeResponse(actor, (await params).id);
}

export const POST = withErrorLog("/api/exam-analysis/[id]/analyze", handlePost);
