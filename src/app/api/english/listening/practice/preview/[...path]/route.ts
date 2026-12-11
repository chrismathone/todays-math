/**
 * 듣기평가 연습 — 교사 미리 듣기(D-166 · 교사 Hi-fi 최종의 «회차» 탭). 세트 목록 · 세트(대본) · 회차 음원(범위 요청) · 그림.
 * 읽기만(GET · HEAD). 옆의 `practice/[[...path]]` 보다 이 정적 자리가 먼저다.
 * 관문은 `src/lib/accountRouteAccess.ts`(영어듣기 메뉴), 판정은 `src/lib/english/listening/practice/media.ts`.
 */
import { auth } from "@/lib/auth";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  isPracticeOffResponse,
  listeningPracticeEnabled,
  practiceOffResponse,
} from "@/lib/listeningPilot";

export const runtime = "nodejs";
type Context = { params: Promise<{ path?: string[] }> };

async function handle(request: Request, context: Context) {
  // 연습 전용 스위치(`ENGLISH_LISTENING_PRACTICE` — 값이 없으면 꺼짐) — 로그인 · DB 전에 404 · error_log 없음
  if (!listeningPracticeEnabled()) return practiceOffResponse();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId)
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  const [
    { handlePracticePreviewHttp },
    { practiceMedia },
    { listeningServiceEnabled },
  ] = await Promise.all([
    import("@/lib/english/listening/practice/mediaHttp"),
    import("@/lib/english/listening/practice/media.server"),
    import("@/lib/listeningPilot"),
  ]);
  return handlePracticePreviewHttp(
    request,
    (await context.params).path ?? [],
    userId,
    { media: practiceMedia, enabled: listeningServiceEnabled },
  );
}

export const GET = withErrorLog(
  "/api/english/listening/practice/preview/[...path]",
  handle,
  { unlogged: isPracticeOffResponse },
);
export const HEAD = withErrorLog(
  "/api/english/listening/practice/preview/[...path]",
  handle,
  { unlogged: isPracticeOffResponse },
);
