import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examForbidden,
} from "@/lib/exam-analysis/access.server";
import { examPaperFilesResponse } from "@/lib/exam-analysis/paperFiles.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/exam-analysis/[id]/files — 시험지 원본의 서명된 읽기 주소(몇 분만 산다).
 * 기출분석 시험지 화면의 [문제 추출로 열기]가 원본을 «문제 추출»로 가져갈 때만 쓴다(검토서 §6 A안 · 원장님 2026-12-07).
 * 원본은 비공개 버킷에 있다 — 바이트를 서버로 흘리지 않고(파일 하나 20MB) 보이는 범위(`findScopedPaper`) 안에서만 주소를 낸다.
 * 두 길은 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 선다 — 기출분석 관문은 `examAnalysisActor` 가, «문제 추출»은 여기서 본다.
 * 분석 상태와 상관없다(문제 추출은 분석 결과를 쓰지 않는다). 몸통은 영어와 같다(`paperFiles.server.ts`). 영어 시험지는 404.
 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  if (!actor.account.menus.includes("studio"))
    return examForbidden("사용 권한이 없는 메뉴입니다.");
  return examPaperFilesResponse(actor, (await params).id, "MATH");
}

export const GET = withErrorLog("/api/exam-analysis/[id]/files", handleGet);
