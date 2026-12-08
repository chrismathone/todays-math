import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examConflict,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import { runEnglishCommentary } from "@/lib/exam-analysis/english/commentary/service";
import { englishCommentaryStore } from "@/lib/exam-analysis/english/commentary/store.server";
import { findScopedPaper } from "@/lib/exam-analysis/papers.server";
import { generateText } from "@/lib/exam-analysis/shared/commentary-llm";

export const runtime = "nodejs";
/**
 * AI 호출(본 생성 + 보완 한 번까지)이 끝날 때까지 요청 안에서 기다린다. 화면이 떠나도 함수는 끝까지 돌아 결과가
 * 저장된다 — `supportsCancellation` 을 켜지 말 것. 생성 쪽 시간 예산은 270초(`generate.ts`).
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({ forceRegenerate: z.boolean().default(false) });

/**
 * POST /api/exam-analysis/english/[id]/commentary — 영어 총평 만들기(처음 · 다시). 오늘 영어 «기출분석» 2단계(2026-12-08).
 * mathlab 영어 총평 길(`analyze-extended` 의 영어 갈래 → `english/commentary/service`) 그대로이고, 다른 것은:
 * 요금제 · 데모 관문 없음 · 주소가 영어 아래다(수학 `analyze-extended` 는 수학만 받는다) · AI 는 공용 Claude 전송 ·
 * 저장은 수학 총평과 같은 표(`mathlab_exam_analysis_extension`).
 * 응답 꼴은 수학 확장 분석과 같다(`{ data: [{ agentType: 'commentary', status, result, error? }] }` — 화면은 `readCommentaryOutcome`).
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await readExamJson(request));
  if (!parsed.success) return examBadRequest("요청이 올바르지 않습니다.");
  const paper = await findScopedPaper(actor.scope, id, "ENGLISH");
  if (!paper) return examNotFound();
  const analysis = await db.mathlabExamAnalysis.findFirst({
    where: { examPaperId: paper.id },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!analysis) return examBadRequest("기본 분석을 먼저 실행하세요");
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const { llm, calls } = createExamAnalysisLlm();
  try {
    const result = await runEnglishCommentary({
      analysisId: analysis.id,
      userId: actor.account.id,
      forceRegenerate: parsed.data.forceRegenerate,
      store: englishCommentaryStore,
      generateText: (req) => generateText(req, llm),
    });
    if (result.code === "not_found") return examNotFound(result.error);
    if (result.code === "not_ready")
      return NextResponse.json(
        {
          error: {
            code: "COMMENTARY_NOT_READY",
            message:
              result.error ?? "총평을 만들기 전에 확인할 항목이 있습니다",
          },
        },
        { status: 400 },
      );
    if (result.code === "in_progress")
      return examConflict(result.error ?? "이미 총평을 만드는 중입니다");
    return NextResponse.json(
      { data: [result] },
      { headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    await recordCommentaryUsage(analysis.id, calls);
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/english/[id]/commentary",
  handlePost,
);
