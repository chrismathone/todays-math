import { NextResponse } from "next/server";
import { z } from "zod";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import {
  prismaExtendedAnalysisStore,
  scopedPaperWithLatest,
} from "@/lib/exam-analysis/commentary-store.server";
import { runEnglishV3Commentary } from "@/lib/exam-analysis/english/commentary/v3Run";
import { toUserFacingError } from "@/lib/exam-analysis/shared/error-message";

export const runtime = "nodejs";
/**
 * AI 호출(메타 + 총평지 V3 — 수학 총평과 같은 두 번)이 끝날 때까지 요청 안에서 기다린다. 화면이 떠나도 함수는 끝까지 돌아
 * 결과가 저장된다 — `supportsCancellation` 을 켜지 말 것. 두 호출의 시간 제한(110초 + 170초)은 수학 총평과 같다.
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({ forceRegenerate: z.boolean().default(false) });

/**
 * POST /api/exam-analysis/english/[id]/commentary — 영어 총평지(V3) 만들기(처음 · 다시). 원장님 2026-12-09 «영어 총평도 수학급으로».
 * 수학 총평 길(확장 분석의 commentary — `runExtendedAnalysis`)에 영어 판(`english/commentary/v3.ts`)을 얹어 부른다.
 * 저장은 수학 총평과 같은 칸(`mathlab_exam_analysis_extension` · agentType 'commentary') — 옛 영어 보고서가 있던 칸을
 * 성공했을 때만 새 총평지로 바꾼다(실패하면 옛 글은 남고 실패 기록만). 응답 꼴은 수학 확장 분석과 같다
 * (`{ data: [{ agentType: 'commentary', status, result, error? }] }` — 화면은 `readCommentaryOutcome`).
 * `forceRegenerate` 가 아니면 이미 있는 영어 총평지를 돌려준다(AI 안 부름 — 수학과 같다). 옛 영어 보고서는 «있음»이 아니다.
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await readExamJson(request));
  if (!parsed.success) return examBadRequest("요청이 올바르지 않습니다.");
  const found = await scopedPaperWithLatest(actor.scope, id, "ENGLISH");
  if (!found) return examNotFound();
  const { paper, analysis } = found;
  if (!analysis) return examBadRequest("기본 분석을 먼저 실행하세요");
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const { llm, calls } = createExamAnalysisLlm();
  try {
    const result = await runEnglishV3Commentary(
      {
        input: {
          examPaper: {
            id: paper.id,
            title: paper.title,
            schoolName: paper.schoolName,
            grade: paper.grade,
            category: paper.category,
            examScope: paper.examScope,
            examStats: paper.examStats,
          },
          analysis: {
            id: analysis.id,
            questions: analysis.questions,
            summary: analysis.summary,
            totalPoints: analysis.totalPoints,
          },
        },
        modelVersion: analysis.modelVersion,
        userId: actor.account.id,
        forceRegenerate: parsed.data.forceRegenerate,
      },
      { llm, store: prismaExtendedAnalysisStore },
    );
    if (result.code === "not_ready")
      return NextResponse.json(
        { error: { code: "COMMENTARY_NOT_READY", message: result.error } },
        { status: 400 },
      );
    return NextResponse.json(
      { data: result.data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[영어 기출분석] 총평지 생성 실패:", error);
    return NextResponse.json(
      {
        error: {
          code: "EXTENDED_ANALYSIS_FAILED",
          message: toUserFacingError(
            error,
            "총평지 생성에 실패했습니다. 다시 시도해 주세요.",
          ),
        },
      },
      { status: 500 },
    );
  } finally {
    await recordCommentaryUsage(analysis.id, calls);
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/english/[id]/commentary",
  handlePost,
);
