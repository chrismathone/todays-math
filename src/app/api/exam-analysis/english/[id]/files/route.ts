import { englishExtractUsable } from "@/contracts/accountAccess.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examForbidden,
} from "@/lib/exam-analysis/access.server";
import { examPaperFilesResponse } from "@/lib/exam-analysis/paperFiles.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/exam-analysis/english/[id]/files — 영어 시험지 원본의 서명된 읽기 주소(오늘 영어 «기출분석» → 영어 «문제 추출» ·
 * 계획 문서 §4 6단계 · 2026-12-08). 수학 주소와 같은 몸통(`paperFiles.server.ts`)이고 영어 시험지만 낸다(수학 시험지는 404).
 * 🔴 두 메뉴가 다 켜진 계정에만 — 기출분석 관문은 `examAnalysisActor`, 영어 «문제 추출»(열림 · `studio` · 영어 메뉴)은
 * `englishExtractUsable` 로 여기서 본다(셸의 `can("english-studio")` 와 같은 판정).
 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  if (!englishExtractUsable(actor.account))
    return examForbidden("사용 권한이 없는 메뉴입니다.");
  return examPaperFilesResponse(actor, (await params).id, "ENGLISH");
}

export const GET = withErrorLog(
  "/api/exam-analysis/english/[id]/files",
  handleGet,
);
