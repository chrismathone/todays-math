/**
 * 외부 수집 차단 (원장님 2026-12-23 — 클래스카드처럼 바깥에서 긁어 가지 못하게).
 *
 * 관문(src/proxy.ts) 맨 앞에서 쓴다. robots.txt(src/app/robots.ts)는 «예의 바른» 수집기만 지키므로,
 * 이름을 밝히는 수집기는 여기서 403 으로 끊는다. 이름을 숨기는 도구는 어차피 로그인 관문에서 막힌다.
 *
 * 🔴 막는 것은 **이름이 붙은 수집기**뿐이다. `node` · `undici` · `curl` 같은 일반 도구 이름은 넣지 않는다 —
 *    eywa 연동 · 우리 스크립트 · 쿠키 없는 PDF 렌더러가 그 이름으로 온다.
 *    카카오톡 · 슬랙의 링크 미리보기도 막지 않는다(로그인 화면만 보이고, 원장님이 링크를 나눈다).
 */

const BLOCKED_CRAWLER =
  /\b(?:GPTBot|ChatGPT-User|OAI-SearchBot|CCBot|ClaudeBot|Claude-Web|anthropic-ai|Google-Extended|Googlebot|Bingbot|Applebot|Amazonbot|Bytespider|PerplexityBot|Perplexity-User|meta-externalagent|FacebookBot|Diffbot|cohere-ai|YouBot|Timpibot|ImagesiftBot|omgili(?:bot)?|DuckAssistBot|Yeti|Daum(?:oa)?|Baiduspider|YandexBot|SemrushBot|AhrefsBot|DotBot|MJ12bot|PetalBot|DataForSeoBot|BLEXBot|SeznamBot|Scrapy|HTTrack|Wget)\b/i;

export function isBlockedCrawler(
  userAgent: string | null | undefined,
): boolean {
  return !!userAgent && BLOCKED_CRAWLER.test(userAgent);
}

/**
 * 개발자 문서 · 연동 안내처럼 보이는 주소 — 무엇이 있는지 알려 주지 않도록 404 로 닫는다.
 * `/api/` 아래의 실제 라우트는 그대로다(화면이 쓰는 길) — 닫는 것은 뿌리 `/api` 하나다.
 */
const HIDDEN_DEV_DOC =
  /^\/(?:api\/?|developers?(?:\/.*)?|openapi(?:[./].*)?|swagger(?:[-./].*)?|api-docs(?:\/.*)?|docs\/api(?:\/.*)?|graphql(?:\/.*)?|redoc(?:\/.*)?)$/i;

export function isHiddenDevDocPath(pathname: string): boolean {
  return HIDDEN_DEV_DOC.test(pathname);
}
