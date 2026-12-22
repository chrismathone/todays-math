import "server-only";
/**
 * 개발 서버(`next dev`)의 영어 AI 스위치 `ENGLISH_DEV_AI` — 지문 · 듣기 대본 · 듣기 음성이 같은 값을 본다. 운영 빌드는 안 읽는다.
 *   cli  글은 이 컴퓨터의 구독 CLI. 로그인한 교사면 IP 로 연 화면(0.0.0.0 으로 띄운 서버)에서도 된다. 음성은 유료 API
 *   api  글도 음성도 운영과 같은 유료 API
 *   없음 글은 구독 CLI 이되 이 컴퓨터(loopback)에서 연 화면만. 음성은 만들지 않는다
 */
import { rejectDevAiRequest } from "@/app/api/dev/unified/ai/guard";
import { sameOriginMutation } from "@/lib/accountAccess";
import { englishDevApi } from "./generate";

const development = () => process.env.NODE_ENV === "development";

/** 글을 구독 CLI 로만 만드는 개발 서버인가 */
export const englishSubscriptionOnly = () => development() && !englishDevApi();

/** 읽어 주는 목소리는 전부 유료 API 다 — 개발 서버는 스위치를 켜야 부른다. */
export const englishSpeechOpen = () =>
  !development() || englishDevApi() || process.env.ENGLISH_DEV_AI === "cli";

/** 이 출처에서 온 만들기 요청을 받는가. 세션 · 메뉴는 라우트가 따로 본다. */
export function englishMakerOriginAllowed(request: Request): boolean {
  return englishSubscriptionOnly() && process.env.ENGLISH_DEV_AI !== "cli"
    ? rejectDevAiRequest(request) === null
    : sameOriginMutation(request);
}
