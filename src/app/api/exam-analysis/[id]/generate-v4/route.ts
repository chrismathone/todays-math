import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { CommentaryAgent } from "@/lib/exam-analysis/agents/commentary-agent";
import {
  EXTENSION_KEYS,
  cachedV4,
  mergeV4IntoCommentary,
  readExamScopeMeta,
  toBasicAnalysis,
} from "@/lib/exam-analysis/commentary-routes";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import { knownAiFailureMessage } from "@/lib/exam-analysis/shared/commentary-llm";
import {
  academyNameOf,
  findExtension,
  scopedPaperWithLatest,
  upsertExtension,
} from "@/lib/exam-analysis/commentary-store.server";

export const runtime = "nodejs";
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/exam-analysis/[id]/generate-v4 — 총평 V4 확장(시험 개요 · 문항별 난이도 표 · 학원 전략 …)을 만들어
 * 기존 총평에 머지한다. 이미 있으면 `force` 없이는 다시 부르지 않는다(mathlab 그대로).
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const body = await readExamJson(request);
  const force =
    !!body &&
    typeof body === "object" &&
    (body as { force?: unknown }).force === true;
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  const { paper, analysis } = found;
  if (!analysis) return examBadRequest("기본 분석을 먼저 실행하세요");

  const existing = await findExtension(analysis.id, EXTENSION_KEYS.commentary);
  const cached = cachedV4(existing?.result, force);
  if (cached) return NextResponse.json({ data: { ...cached, _cached: true } });
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const { llm, calls } = createExamAnalysisLlm();
  try {
    const v4 = await new CommentaryAgent(llm).generateV4Extension({
      basicAnalysis: toBasicAnalysis(analysis, paper),
      subject: paper.subject,
      grade: paper.grade,
      ...readExamScopeMeta(paper.examScope),
      academyName: await academyNameOf(paper.branchId),
    } as unknown as Parameters<CommentaryAgent["generateV4Extension"]>[0]);
    const now = new Date();
    const merged = mergeV4IntoCommentary(
      existing?.result,
      v4 as unknown as Record<string, unknown>,
      now,
    );
    await upsertExtension(analysis.id, EXTENSION_KEYS.commentary, {
      result: merged,
      lastRunBy: actor.account.id,
      lastRunAt: now,
    });
    return NextResponse.json({ data: merged });
  } catch (error) {
    console.error("[generate-v4] 실패:", error);
    // 아는 문구만 그대로 — «V4 JSON 객체 미발견: …» 에는 AI 응답 원문이 붙는다(원문은 로그에만)
    const message = knownAiFailureMessage(error, "V4 생성에 실패했습니다");
    return NextResponse.json(
      { error: { code: "V4_GENERATION_FAILED", message } },
      { status: 500 },
    );
  } finally {
    await recordCommentaryUsage(analysis.id, calls);
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/[id]/generate-v4",
  handlePost,
);
