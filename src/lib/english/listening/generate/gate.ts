import "server-only";
/**
 * AI 듣기 라우트 둘의 관문 — 세션 401 · 같은 출처 403(구독 CLI 로만 도는 개발 서버는 이 컴퓨터에서 온 요청만) · 메뉴 403(문제 제작과 영어듣기 둘 다).
 * 메뉴는 세션에 실린 값(지점 상한이 걸린 뒤의 것)으로 본다 — 라우팅 관문(`accountRouteAccess.ts`)과 같은 함수다.
 */
import { rejectDevAiRequest } from "@/app/api/dev/unified/ai/guard";
import { sameOriginMutation } from "@/lib/accountAccess";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { jsonError, unauthorizedError } from "@/lib/apiResponse";
import { englishDevApi } from "@/lib/english/generate";
import { listeningServiceEnabled } from "@/lib/listeningPilot";
import { getSessionUser, type SessionUser } from "@/lib/session";

/** 유료 API 를 부르지 않는 개발 서버 — 지문 만들기와 같은 스위치(`ENGLISH_DEV_AI=api`)를 켜야 나간다. */
export const englishSubscriptionOnly = () =>
  process.env.NODE_ENV === "development" && !englishDevApi();

export async function requireListeningMaker(
  request: Request,
): Promise<
  | { session: SessionUser; response: null }
  | { session: null; response: Response }
> {
  const reject = (response: Response) => ({ session: null, response });
  const session = await getSessionUser();
  if (!session) return reject(unauthorizedError());
  if (
    englishSubscriptionOnly()
      ? rejectDevAiRequest(request) !== null
      : !sameOriginMutation(request)
  )
    return reject(
      jsonError("FORBIDDEN", "같은 사이트에서 요청해 주세요.", 403),
    );
  if (
    !listeningServiceEnabled() ||
    !englishRouteAllowed(
      session.menus ?? [],
      request.method,
      new URL(request.url).pathname,
    )
  )
    return reject(
      jsonError(
        "FORBIDDEN",
        "문제 제작과 영어듣기 메뉴가 모두 있어야 합니다.",
        403,
      ),
    );
  return { session, response: null };
}
