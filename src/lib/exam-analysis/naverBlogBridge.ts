/**
 * 총평 «복사» → 네이버 블로그 글쓰기 창에 붙여넣기(원장님 2026-12-13 «글쓰기에서 붙여넣기까지만» ·
 * «기존 복사 단추 그대로»).
 *
 * 화면은 바뀌지 않는다. 크롬 확장 `extensions/naver-blog/` 이 깔린 브라우저에서만, 복사가 끝난 뒤
 * 이 페이지가 같은 창 안으로 메시지를 하나 보내고 확장이 글쓰기 창을 열어 제목 · 본문을 붙여넣는다.
 * 🔴 «발행»은 누르지 않는다 — 원장님이 확인하고 누른다(네이버 운영정책 · 자동 게시 금지).
 * 확장이 없으면 아무것도 보내지 않는다(지금처럼 복사만).
 *
 * 확장과의 약속(바꾸면 확장의 `bridge.js` 도 같이 바꾼다):
 * - 확장은 페이지가 다 그려진 뒤 `<html>` 에 `data-todays-math-naver-blog="1"` 을 단다.
 * - 페이지는 `window.postMessage({ type, version, title, html, plain }, location.origin)` 을 보낸다.
 */

export const NAVER_BLOG_EXTENSION_ATTR = "data-todays-math-naver-blog";
export const NAVER_BLOG_MESSAGE_TYPE = "todays-math:naver-blog-paste";
export const NAVER_BLOG_MESSAGE_VERSION = 1;
/** 확장이 받는 본문 상한 — 넘으면 보내지 않는다(복사는 이미 됐다) */
export const NAVER_BLOG_MAX_HTML_CHARS = 200_000;
/** 네이버 제목 칸 상한에 맞춘 길이 */
export const NAVER_BLOG_MAX_TITLE_CHARS = 100;

export interface NaverBlogPayload {
  title: string;
  html: string;
  plain: string;
}

export interface NaverBlogMessage extends NaverBlogPayload {
  type: typeof NAVER_BLOG_MESSAGE_TYPE;
  version: typeof NAVER_BLOG_MESSAGE_VERSION;
}

/** 확장이 이 페이지에 붙어 있는가 */
export const naverBlogExtensionReady = (doc: Document): boolean =>
  doc.documentElement.getAttribute(NAVER_BLOG_EXTENSION_ATTR) === "1";

/** 블로그 글 제목 — «학교 연도 학기 시험종류 시험 총평», 학교·회차를 모르면 시험지 제목 */
export function naverBlogTitle(examLabel: string, examTitle: string): string {
  const base = examLabel.trim() || examTitle.trim();
  const title = base ? `${base} 시험 총평` : "시험 총평";
  return title.slice(0, NAVER_BLOG_MAX_TITLE_CHARS);
}

/**
 * 확장에 넘긴다. 넘겼으면 true — 확장이 없거나 본문이 너무 크면 false(복사만 된 상태 그대로).
 * 같은 창 · 같은 출처로만 보낸다(다른 출처의 창은 이 메시지를 못 받는다).
 */
export function sendToNaverBlog(
  win: Window,
  payload: NaverBlogPayload,
): boolean {
  if (!naverBlogExtensionReady(win.document)) return false;
  if (!payload.html || payload.html.length > NAVER_BLOG_MAX_HTML_CHARS)
    return false;
  const message: NaverBlogMessage = {
    type: NAVER_BLOG_MESSAGE_TYPE,
    version: NAVER_BLOG_MESSAGE_VERSION,
    title: payload.title.slice(0, NAVER_BLOG_MAX_TITLE_CHARS),
    html: payload.html,
    plain: payload.plain,
  };
  win.postMessage(message, win.location.origin);
  return true;
}
