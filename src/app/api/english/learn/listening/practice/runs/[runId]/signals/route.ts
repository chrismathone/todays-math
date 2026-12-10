/**
 * 듣기평가 연습 — 학생 신호 꾸러미 받기(문항 판 · D-166 · listen-signals). 처리는 `src/lib/english/listening/practice/signals/http.ts`.
 * 연습 API 의 catch-all(`../../../[[...path]]`)보다 이 경로가 먼저다 — 그 파일은 고치지 않았다.
 * 관문 허용 목록은 `src/lib/studentRouteAccess.ts`, 메뉴는 `english-listening`. 표가 적용되기 전에는 503.
 */
import { requireStudent } from "@/lib/learn/studentRequest";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
type Context = { params: Promise<{ runId: string }> };

export const POST = withErrorLog(
  "/api/english/learn/listening/practice/runs/[runId]/signals",
  async (request: Request, context: Context) => {
    const gate = await requireStudent({
      active: true,
      menu: "english-listening",
    });
    if (gate.response) return gate.response;
    const [{ handleSignalHttp }, { signalHttpDeps }] = await Promise.all([
      import("@/lib/english/listening/practice/signals/http"),
      import("@/lib/english/listening/practice/signals/runtime.server"),
    ]);
    return handleSignalHttp(
      request,
      { kind: "receive", target: "run", id: (await context.params).runId },
      { kind: "student", session: gate.student },
      signalHttpDeps,
    );
  },
);
