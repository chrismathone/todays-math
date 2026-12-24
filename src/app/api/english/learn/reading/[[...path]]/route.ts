/**
 * 지문 과제 — 학생 API. 받은 과제 · 본인 과제 · 시작 · 답 저장 · 제출 · 해설 확인.
 * 🔴 `/api/learn/**` 가 아니라 여기다 — `/api/learn/**` 는 영어 울타리(`englishFence.test.ts`)의 금지 뿌리라 영어 모듈을 부를 수 없다
 *    (학생 듣기 `/api/english/learn/listening` 과 같은 자리).
 * 경로 표는 `src/lib/readingTaskRoutes.ts`(학생 관문 `studentRouteAccess.ts` 도 그 표를 읽는다). 학생 메뉴는 `english-listening`.
 */
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { requireStudent } from "@/lib/learn/studentRequest";
import {
  readingTaskEnabled,
  readingTaskOffResponse,
} from "@/lib/readingTaskSwitch";

export const runtime = "nodejs";
type Context = { params: Promise<{ path?: string[] }> };

async function handle(request: Request, context: Context) {
  // 스위치(`ENGLISH_READING_TASK` — 값이 없으면 꺼짐) — 로그인 · DB 전에 404
  if (!readingTaskEnabled()) return readingTaskOffResponse();
  const gate = await requireStudent({
    active: true,
    menu: "english-listening",
  });
  if (gate.response) return gate.response;
  const [{ handleReadingHttp }, { readingHttpDeps }] = await Promise.all([
    import("@/lib/english/reading/http"),
    import("@/lib/english/reading/runtime.server"),
  ]);
  return handleReadingHttp(
    request,
    (await context.params).path ?? [],
    { kind: "student", session: gate.student },
    readingHttpDeps,
  );
}

export const GET = withErrorLog(
  "/api/english/learn/reading/[[...path]]",
  handle,
);
export const POST = withErrorLog(
  "/api/english/learn/reading/[[...path]]",
  handle,
);
