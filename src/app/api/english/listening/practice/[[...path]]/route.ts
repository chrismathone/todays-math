/**
 * 듣기평가 연습 — 교사 API(D-166). 숙제 · 검사표 · 학생 리포트 · 한마디 · 그날 기록 · 학생 회차 리포트.
 * 처리는 `src/lib/english/listening/practice/http.ts`. 표가 적용되기 전에는 503.
 */
import { auth } from "@/lib/auth";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
type Context = { params: Promise<{ path?: string[] }> };

async function handle(request: Request, context: Context) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId)
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  const [{ handlePracticeHttp }, { practiceHttpDeps }] = await Promise.all([
    import("@/lib/english/listening/practice/http"),
    import("@/lib/english/listening/practice/runtime.server"),
  ]);
  return handlePracticeHttp(
    request,
    (await context.params).path ?? [],
    { kind: "teacher", userId },
    practiceHttpDeps,
  );
}

export const GET = withErrorLog(
  "/api/english/listening/practice/[[...path]]",
  handle,
);
export const POST = withErrorLog(
  "/api/english/listening/practice/[[...path]]",
  handle,
);
export const PUT = withErrorLog(
  "/api/english/listening/practice/[[...path]]",
  handle,
);
