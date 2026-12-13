import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  type ExamAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
} from "@/lib/exam-analysis/access.server";
import { CommentaryAgent } from "@/lib/exam-analysis/agents/commentary-agent";
import {
  EXTENSION_KEYS,
  isMetadataReady,
  toBasicAnalysis,
} from "@/lib/exam-analysis/commentary-routes";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import {
  findExtension,
  scopedPaperWithLatest,
  upsertExtension,
} from "@/lib/exam-analysis/commentary-store.server";
import { AGENT_PROMPT_VERSIONS } from "@/lib/exam-analysis/constants";
import { findNearbyExamData } from "@/lib/exam-analysis/nearby-school-data";
import { toUserFacingError } from "@/lib/exam-analysis/shared/error-message";
import { withExamDemo } from "@/lib/studio-demo/examDemo.server";

export const runtime = "nodejs";
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/** 같은 분석의 메타 생성이 겹치면 하나만 돈다(이 인스턴스 안 — mathlab 그대로) */
const inFlight = new Map<string, Promise<void>>();

/**
 * POST /api/exam-analysis/[id]/generate-metadata — 총평의 바탕(base) 메타를 미리 만든다.
 * 있으면 총평 에이전트가 base 인라인 호출 없이 V3 만 쓴다(mathlab 2026-05-29). 이미 있으면 부르지 않는다.
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  // 시연 계정 + 시연 원본이면 Claude 호출을 녹화본으로 답한다(원장님 2026-12-13 — 다른 계정 · 파일은 그대로)
  return withExamDemo(
    { email: actor.account.email, paperId: id, scope: actor.scope },
    () => generate(actor, id),
  );
}

async function generate(actor: ExamAnalysisActor, id: string) {
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  const { paper, analysis } = found;
  if (!analysis) return examBadRequest("기본 분석을 먼저 실행하세요");
  if (
    isMetadataReady(await findExtension(analysis.id, EXTENSION_KEYS.metadata))
  )
    return NextResponse.json({ data: { isReady: true, _cached: true } });
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const analysisId = analysis.id;
  let pending = inFlight.get(analysisId);
  if (!pending) {
    pending = (async () => {
      const { llm, calls } = createExamAnalysisLlm();
      try {
        let nearbyComparison;
        try {
          nearbyComparison =
            (await findNearbyExamData(analysisId)) || undefined;
        } catch (e) {
          console.warn(
            "[generate-metadata] 주변 학교 데이터 수집 실패 (무시):",
            e instanceof Error ? e.message : e,
          );
        }
        const metadata = await new CommentaryAgent(llm).generateMetadata({
          basicAnalysis: toBasicAnalysis(analysis, paper),
          subject: paper.subject,
          ...(nearbyComparison ? { nearbyComparison } : {}),
        } as unknown as Parameters<CommentaryAgent["generateMetadata"]>[0]);
        const now = new Date();
        await upsertExtension(analysisId, EXTENSION_KEYS.metadata, {
          result: {
            ...metadata,
            isReady: true,
            _meta: {
              promptVersion: AGENT_PROMPT_VERSIONS.commentary,
              generatedAt: now.toISOString(),
            },
          },
          errorMessage: null,
          lastRunBy: actor.account.id,
          lastRunAt: now,
        });
      } catch (e) {
        console.error("[generate-metadata] 실패:", e);
        await upsertExtension(analysisId, EXTENSION_KEYS.metadata, {
          result: { isReady: false },
          errorMessage: toUserFacingError(
            e,
            "메타데이터 생성에 실패했습니다. 다시 시도해 주세요.",
          ),
          lastRunBy: actor.account.id,
          lastRunAt: new Date(),
        }).catch(() => {});
        throw e;
      } finally {
        inFlight.delete(analysisId);
        await recordCommentaryUsage(analysisId, calls);
      }
    })();
    inFlight.set(analysisId, pending);
  }
  try {
    await pending;
    return NextResponse.json({ data: { isReady: true } });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "METADATA_GEN_FAILED",
          message: "메타데이터 생성 중 오류가 발생했습니다",
        },
      },
      { status: 500 },
    );
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/[id]/generate-metadata",
  handlePost,
);
