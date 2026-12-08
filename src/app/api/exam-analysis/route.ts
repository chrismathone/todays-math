import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import {
  examPaperCreateResponse,
  examPaperListResponse,
} from "@/lib/exam-analysis/paperRoutes.server";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * 수학 기출분석 — 시험지 목록 · 만들기. 몸통은 영어(`/api/exam-analysis/english`)와 같이 쓴다(`paperRoutes.server.ts`).
 * 수학 목록은 영어 시험지를 보이지 않는다. 지점 없는 최고관리자는 «지점 없음» 시험지를 만든다(원장님 2026-12-08).
 */

/** GET /api/exam-analysis — 시험지 목록(보이는 범위 안 · 수학만) */
async function handleGet(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperListResponse(actor, request, "MATH");
}

/** POST /api/exam-analysis — 시험지 만들기(과목 MATH) */
async function handlePost(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return examPaperCreateResponse(actor, request, "MATH");
}

export const GET = withErrorLog("/api/exam-analysis", handleGet);
export const POST = withErrorLog("/api/exam-analysis", handlePost);
