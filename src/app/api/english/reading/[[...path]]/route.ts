/**
 * 지문 과제 — 교사 API. 과제 내기 · 목록 · 한 벌 · 취소 · 정답 열기 · 학생의 답과 판정 · 횟수 더 열기 · 대상에서 빼기.
 * 경로 표는 `src/lib/readingTaskRoutes.ts`, 처리는 `src/lib/english/reading/http.ts`. 표가 적용되기 전에는 503.
 */
import { auth } from "@/lib/auth";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  readingTaskEnabled,
  readingTaskOffResponse,
} from "@/lib/readingTaskSwitch";

export const runtime = "nodejs";
/** AI 판정 제안 받기가 길게는 280초를 돈다(`suggestions/round.ts`) — 다른 주소는 금방 끝난다 */
export const maxDuration = 300;
type Context = { params: Promise<{ path?: string[] }> };

async function handle(request: Request, context: Context) {
  // 스위치(`ENGLISH_READING_TASK` — 값이 없으면 꺼짐) — 로그인 · DB 전에 404
  if (!readingTaskEnabled()) return readingTaskOffResponse();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId)
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  const [{ handleReadingHttp }, { readingHttpDeps }] = await Promise.all([
    import("@/lib/english/reading/http"),
    import("@/lib/english/reading/runtime.server"),
  ]);
  return handleReadingHttp(
    request,
    (await context.params).path ?? [],
    { kind: "teacher", userId },
    readingHttpDeps,
  );
}

export const GET = withErrorLog("/api/english/reading/[[...path]]", handle);
export const POST = withErrorLog("/api/english/reading/[[...path]]", handle);
