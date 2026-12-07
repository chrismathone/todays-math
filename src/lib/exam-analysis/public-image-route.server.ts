import "server-only";

import { examAnalysisActor } from "./access.server";
import { findScopedPaper } from "./papers.server";

/**
 * 공개 그림 두 라우트의 공통 — 🔴 로그인 없이 열린다(`public-image-paths.ts`).
 * - 없는 것(모양이 틀린 id · 모르는 차트 · 지워진 시험지 · 분석 전 · 영어)은 **모두 같은 404, 본문 없음** —
 *   있는지 없는지를 가르지 않는다(리드 2026-12-07).
 * - 주는 것은 그 시험지에서 그린 PNG 뿐이다.
 * - `?regen=1`(다시 그리기)은 **로그인해 그 시험지를 볼 수 있는 사람**에게만 듣는다 — mathlab 은 아무나 다시 그리게
 *   했다(무거운 렌더를 바깥에서 몇 번이고 돌릴 수 있었다). 그 밖에는 조용히 무시하고 저장된 그림을 준다.
 */
export const publicImageNotFound = () =>
  new Response(null, {
    status: 404,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

export const publicImageFailed = () =>
  new Response(null, {
    status: 500,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

export async function regenAllowed(
  request: Request,
  paperId: string,
): Promise<boolean> {
  if (new URL(request.url).searchParams.get("regen") !== "1") return false;
  const { actor } = await examAnalysisActor(request);
  if (!actor) return false;
  return (await findScopedPaper(actor.scope, paperId)) !== null;
}
