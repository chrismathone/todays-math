import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  type ExamAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { runExtendedAnalysis } from "@/lib/exam-analysis/agents/orchestrator";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import {
  prismaExtendedAnalysisStore,
  scopedPaperWithLatest,
} from "@/lib/exam-analysis/commentary-store.server";
import type { AgentType } from "@/lib/exam-analysis/constants";
import { findNearbyExamData } from "@/lib/exam-analysis/nearby-school-data";
import { analyzeExtendedRequestSchema } from "@/lib/exam-analysis/schemas";
import { toUserFacingError } from "@/lib/exam-analysis/shared/error-message";
import { withExamDemo } from "@/lib/studio-demo/examDemo.server";

export const runtime = "nodejs";
/**
 * AI 호출이 끝날 때까지 요청 안에서 기다린다(mathlab 그대로 300초). 화면이 떠나도 함수는 끝까지 돌아 결과가
 * 저장된다 — `supportsCancellation` 을 켜지 말 것.
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/exam-analysis/[id]/analyze-extended — 확장 분석(에이전트 일곱 중 고른 것). 총평(commentary)도 이 길이다.
 * mathlab 과 다른 것: 요금제 · 데모 관문 없음 · 영어 총평 경로 없음(이 메뉴는 수학만) · AI 는 Claude 하나(바탕 전송).
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  // 시연 계정 + 시연 원본이면 Claude 호출을 녹화본으로 답한다(원장님 2026-12-13 — 다른 계정 · 파일은 그대로)
  return withExamDemo(
    { email: actor.account.email, paperId: id, scope: actor.scope },
    () => extended(request, actor, id),
  );
}

async function extended(
  request: Request,
  actor: ExamAnalysisActor,
  id: string,
) {
  const parsed = analyzeExtendedRequestSchema.safeParse(
    await readExamJson(request),
  );
  if (!parsed.success) return examBadRequest("분석 에이전트를 선택하세요");
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  if (!found.analysis) return examBadRequest("기본 분석을 먼저 실행하세요");
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const { agents, forceRegenerate, includeNearby, includeYearCompare } =
    parsed.data;
  const { llm, calls } = createExamAnalysisLlm();
  try {
    const results = await runExtendedAnalysis(
      {
        analysisId: found.analysis.id,
        agentTypes: agents as AgentType[],
        forceRegenerate,
        includeNearby,
        includeYearCompare,
        userId: actor.account.id,
      },
      {
        llm,
        store: prismaExtendedAnalysisStore,
        findNearby: findNearbyExamData,
      },
    );
    return NextResponse.json(
      { data: results },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[기출분석] 확장 분석 실패:", error);
    return NextResponse.json(
      {
        error: {
          code: "EXTENDED_ANALYSIS_FAILED",
          message: toUserFacingError(
            error,
            "확장 분석에 실패했습니다. 다시 시도해 주세요.",
          ),
        },
      },
      { status: 500 },
    );
  } finally {
    await recordCommentaryUsage(found.analysis.id, calls);
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/[id]/analyze-extended",
  handlePost,
);
