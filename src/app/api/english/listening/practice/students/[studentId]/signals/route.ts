/**
 * 듣기평가 연습 — 학생 한 명의 신호 지표(교사 · D-166 · listen-signals). 처리는 `src/lib/english/listening/practice/signals/http.ts`.
 * 관문은 `src/lib/accountRouteAccess.ts`(영어듣기 메뉴). 표가 적용되기 전에는 503.
 */
import { auth } from "@/lib/auth";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
type Context = { params: Promise<{ studentId: string }> };

export const GET = withErrorLog(
  "/api/english/listening/practice/students/[studentId]/signals",
  async (request: Request, context: Context) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId)
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    const [{ handleSignalHttp }, { signalHttpDeps }] = await Promise.all([
      import("@/lib/english/listening/practice/signals/http"),
      import("@/lib/english/listening/practice/signals/runtime.server"),
    ]);
    return handleSignalHttp(
      request,
      { kind: "student", studentId: (await context.params).studentId },
      { kind: "teacher", userId },
      signalHttpDeps,
    );
  },
);
