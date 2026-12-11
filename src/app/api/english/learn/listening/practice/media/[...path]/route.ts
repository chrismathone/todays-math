/**
 * 듣기평가 연습 — 학생 음원 · 그림(D-166). 회차 음원 전체(범위 요청) · 실전 지금 문항 구간 · 그림.
 * 🔴 `/api/learn/**` 가 아니라 여기다 — 영어 울타리(`englishFence.test.ts`). 옆의 `practice/[[...path]]` 보다 이 정적 자리가 먼저다.
 * 관문 허용 목록은 `src/lib/studentRouteAccess.ts`, 메뉴는 `english-listening`(`studentLearningMenuPolicy.ts`).
 * 판정은 `src/lib/english/listening/practice/media.ts`.
 */
import { requireStudent } from "@/lib/learn/studentRequest";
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
  const gate = await requireStudent({
    active: true,
    menu: "english-listening",
  });
  if (gate.response) return gate.response;
  const [
    { handlePracticeMediaHttp },
    { practiceMedia },
    { listeningServiceEnabled },
  ] = await Promise.all([
    import("@/lib/english/listening/practice/mediaHttp"),
    import("@/lib/english/listening/practice/media.server"),
    import("@/lib/listeningPilot"),
  ]);
  return handlePracticeMediaHttp(
    request,
    (await context.params).path ?? [],
    gate.student,
    { media: practiceMedia, enabled: listeningServiceEnabled },
  );
}

export const GET = withErrorLog(
  "/api/english/learn/listening/practice/media/[...path]",
  handle,
  { unlogged: isPracticeOffResponse },
);
export const HEAD = withErrorLog(
  "/api/english/learn/listening/practice/media/[...path]",
  handle,
  { unlogged: isPracticeOffResponse },
);
