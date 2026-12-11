/**
 * 듣기평가 연습 — 학생 API(D-166). 한 문항의 흐름 · 실전 · 오늘 숙제.
 * 🔴 `/api/learn/**` 가 아니라 여기다 — `/api/learn/**` 는 영어 울타리(`englishFence.test.ts`)의 금지 뿌리라
 *    영어 모듈을 부를 수 없다(기존 학생 듣기 `/api/english/learn/listening` 과 같은 자리).
 * 관문 허용 목록은 `src/lib/studentRouteAccess.ts`, 메뉴는 `english-listening`(`studentLearningMenuPolicy.ts`).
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
  const [{ handlePracticeHttp }, { practiceHttpDeps }] = await Promise.all([
    import("@/lib/english/listening/practice/http"),
    import("@/lib/english/listening/practice/runtime.server"),
  ]);
  return handlePracticeHttp(
    request,
    (await context.params).path ?? [],
    { kind: "student", session: gate.student },
    practiceHttpDeps,
  );
}

export const GET = withErrorLog(
  "/api/english/learn/listening/practice/[[...path]]",
  handle,
  { unlogged: isPracticeOffResponse },
);
export const POST = withErrorLog(
  "/api/english/learn/listening/practice/[[...path]]",
  handle,
  { unlogged: isPracticeOffResponse },
);
