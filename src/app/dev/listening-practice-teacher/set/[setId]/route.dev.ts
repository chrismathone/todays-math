/**
 * `/dev/listening-practice-teacher` 의 세트 한 벌(미리 듣기 · 대본 · 다시 들은 문장) — 개발 서버 전용(`route.dev.ts`).
 *
 *   GET /dev/listening-practice-teacher/set/{setId}   저장소 밖 자료(`LISTENING_PRACTICE_DEV_ROOT`)의 세트 그대로
 *
 * 🔴 `devPageVisible()` 가 먼저다(운영에서는 404). 교사 미리 듣기 응답(`preview/sets/{id}`)과 같은 꼴 `{ set, version }` 으로 준다.
 *    글은 저장소에 없다 — 이 길이 읽는 순간 저장소 밖 파일에서 나온다.
 */
import { devPageVisible } from "@/lib/devPageAccess";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { practiceDevLibrary } from "@/lib/english/listening/practiceDevLibrary.server";

export const GET = withErrorLog(
  "/dev/listening-practice-teacher/set",
  async (
    _request: Request,
    context: { params: Promise<{ setId: string }> },
  ) => {
    if (!(await devPageVisible())) return new Response(null, { status: 404 });
    const { setId } = await context.params;
    const set = practiceDevLibrary().sets.find((s) => s.setId === setId);
    if (!set) return new Response(null, { status: 404 });
    return Response.json({ set, version: 1 });
  },
);
