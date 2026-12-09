import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import {
  examPaperDeleteResponse,
  examPaperDetailResponse,
  examPaperPatchResponse,
} from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/** 수학만 — 몸통은 영어(`/api/exam-analysis/english/[id]`)와 같이 쓴다(`paperRoutes.server.ts`). 영어 시험지는 404 */

/** GET /api/exam-analysis/[id] — 시험지 + 최신 분석 + 저장된 총평 상태 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperDetailResponse(actor, (await params).id, "MATH");
}

/** PATCH /api/exam-analysis/[id] — 시험지 정보 · 학교 공지 지표(입력자 · 시각은 서버가 찍는다) */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperPatchResponse(actor, request, (await params).id, "MATH");
}

/** DELETE /api/exam-analysis/[id] — 시험지 · 분석(연쇄) · 원본 파일. 분석 중이면 409 */
async function handleDelete(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperDeleteResponse(actor, (await params).id, "MATH");
}

export const GET = withErrorLog("/api/exam-analysis/[id]", handleGet);
export const PATCH = withErrorLog("/api/exam-analysis/[id]", handlePatch);
export const DELETE = withErrorLog("/api/exam-analysis/[id]", handleDelete);
