import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  englishStudyGetResponse,
  englishStudyPostResponse,
} from "@/lib/exam-analysis/english/study/routes.server";

export const runtime = "nodejs";
/**
 * AI 호출(시험지 한 벌 · 한 번)이 끝날 때까지 요청 안에서 기다린다. 화면이 떠나도 함수는 끝까지 돌아 결과가 저장된다 —
 * `supportsCancellation` 을 켜지 말 것. 호출 하나의 시간 제한은 150초(`extract.ts`).
 */
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/**
 * 오늘 영어 «기출분석» 3단계 «학습 대책»(2026-12-08) — mathlab `english-study` 라우트 그대로(몸통은 `routes.server.ts`).
 * 영어 시험지만 받는다 — 수학 시험지 · 다른 지점은 404.
 */

/** GET /api/exam-analysis/english/[id]/study — 저장된 단어 · 구문 팩(AI 호출 없음) */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  return englishStudyGetResponse(actor, (await params).id);
}

/** POST /api/exam-analysis/english/[id]/study — 시험지에서 단어 · 구문 정리(`{ forceRegenerate?: boolean }`) */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const body = await readExamJson(request);
  if (body === null) return examBadRequest("요청이 올바르지 않습니다.");
  return englishStudyPostResponse(actor, (await params).id, body);
}

export const GET = withErrorLog(
  "/api/exam-analysis/english/[id]/study",
  handleGet,
);
export const POST = withErrorLog(
  "/api/exam-analysis/english/[id]/study",
  handlePost,
);
