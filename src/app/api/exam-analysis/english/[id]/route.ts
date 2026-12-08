import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import { englishCommentaryListState } from "@/lib/exam-analysis/english/commentary/listState";
import {
  examPaperDeleteResponse,
  examPaperDetailResponse,
  examPaperPatchResponse,
} from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/** 오늘 영어 «기출분석»(2026-12-08) — 영어 시험지 한 장. 몸통은 수학과 같다(`paperRoutes.server.ts`). 수학 시험지는 404 */

/** GET /api/exam-analysis/english/[id] — 시험지 + 최신 분석 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  // 총평은 영어 판정 — 행이 있으면 저장된 영어 총평 행 전체가 실린다(화면이 진행 · 실패 · 이전 문서를 그린다)
  return examPaperDetailResponse(
    actor,
    (await params).id,
    "ENGLISH",
    englishCommentaryListState,
  );
}

/** PATCH /api/exam-analysis/english/[id] — 시험지 정보 · 학교 공지 지표(입력자 · 시각은 서버가 찍는다) */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperPatchResponse(
    actor,
    request,
    (await params).id,
    "ENGLISH",
    englishCommentaryListState,
  );
}

/** DELETE /api/exam-analysis/english/[id] — 시험지 · 분석(연쇄) · 원본 파일. 분석 중이면 409 */
async function handleDelete(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperDeleteResponse(actor, (await params).id, "ENGLISH");
}

export const GET = withErrorLog("/api/exam-analysis/english/[id]", handleGet);
export const PATCH = withErrorLog(
  "/api/exam-analysis/english/[id]",
  handlePatch,
);
export const DELETE = withErrorLog(
  "/api/exam-analysis/english/[id]",
  handleDelete,
);
