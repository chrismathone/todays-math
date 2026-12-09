import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import { englishCommentaryListState } from "@/lib/exam-analysis/english/commentary/listState";
import {
  examPaperCreateResponse,
  examPaperListResponse,
} from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * 오늘 영어 «기출분석»(2026-12-08) — 영어 시험지 목록 · 만들기. 수학(`/api/exam-analysis`)과 같은 관문 · 범위 · 저장소 ·
 * 올리기 판정(`examUploadTargetOr403` — 지점 없는 최고관리자는 «지점 없음») · 같은 표(`mathlab_exam_paper`)이고 과목만 ENGLISH 다.
 * 수학 목록은 영어 시험지를 보이지 않고, 이 목록도 수학 시험지를 보이지 않는다.
 * 최고관리자는 모든 지점의 영어 시험지를 본다(`examPaperScopeOf` → `{}` · 원장님 «슈퍼 관리자 전용으로 전부 보이게»).
 */

/** GET /api/exam-analysis/english — 영어 시험지 목록(보이는 범위 안 · 영어만) */
async function handleGet(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  // «총평» 상태는 영어 판정(영어 총평지 표지 — `english/commentary/listState.ts`)
  return examPaperListResponse(
    actor,
    request,
    "ENGLISH",
    englishCommentaryListState,
  );
}

/** POST /api/exam-analysis/english — 영어 시험지 만들기(과목은 서버가 ENGLISH 로 박는다) */
async function handlePost(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperCreateResponse(actor, request, "ENGLISH");
}

export const GET = withErrorLog("/api/exam-analysis/english", handleGet);
export const POST = withErrorLog("/api/exam-analysis/english", handlePost);
