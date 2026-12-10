/**
 * 듣기평가 연습 — 학생 한 회차의 신호(판마다 · 실전마다 · 교사 · D-166 · listen-signals).
 * 처리는 `src/lib/english/listening/practice/signals/http.ts`. 관문은 `src/lib/accountRouteAccess.ts`(영어듣기 메뉴).
 */
import { auth } from "@/lib/auth";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
type Context = { params: Promise<{ studentId: string; setId: string }> };

export const GET = withErrorLog(
  "/api/english/listening/practice/students/[studentId]/sets/[setId]/signals",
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
    const { studentId, setId } = await context.params;
    return handleSignalHttp(
      request,
      { kind: "round", studentId, setId },
      { kind: "teacher", userId },
      signalHttpDeps,
    );
  },
);
