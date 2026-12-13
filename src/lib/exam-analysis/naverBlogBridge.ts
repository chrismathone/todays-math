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
 * - 페이지는 `window.postMessage({ type, version, id, title, html, plain }, location.origin)` 을 보낸다.
 * - 확장은 받으면 `{ type: ACK, id }` 를 같은 창에 돌려준다. 답이 없으면 확장이 없는 것이다.
 * 🔴 «확장이 있다»를 `<html>` 속성으로 알리지 않는다 — React 19 가 html 요소를 다시 잡을 때
 *    속성을 전부 지운다(2026-12-13 원장님 화면에서 그렇게 못 알아봤다).
 */

/** 확장 zip — `scripts/extensions/build-naver-blog-zip.mts` 가 `extensions/naver-blog/` 로 만든다 */
export const NAVER_BLOG_EXTENSION_ZIP_URL =
  "/downloads/todays-math-naver-blog.zip";
export const NAVER_BLOG_MESSAGE_TYPE = "todays-math:naver-blog-paste";
export const NAVER_BLOG_ACK_TYPE = "todays-math:naver-blog-ack";
export const NAVER_BLOG_MESSAGE_VERSION = 1;
/** 확장의 답을 기다리는 시간 */
export const NAVER_BLOG_ACK_WAIT_MS = 600;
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
  id: string;
}

/** 블로그 글 제목 — «학교 연도 학기 시험종류 시험 총평», 학교·회차를 모르면 시험지 제목 */
export function naverBlogTitle(examLabel: string, examTitle: string): string {
  const base = examLabel.trim() || examTitle.trim();
  const title = base ? `${base} 시험 총평` : "시험 총평";
  return title.slice(0, NAVER_BLOG_MAX_TITLE_CHARS);
}

/**
 * 확장에 넘긴다. 확장이 받았다고 답하면 true — 확장이 없거나(답 없음) 본문이 너무 크면 false
 * (복사만 된 상태 그대로). 같은 창 · 같은 출처로만 보낸다.
 */
export function sendToNaverBlog(
  win: Window,
  payload: NaverBlogPayload,
  waitMs = NAVER_BLOG_ACK_WAIT_MS,
): Promise<boolean> {
  if (!payload.html || payload.html.length > NAVER_BLOG_MAX_HTML_CHARS)
    return Promise.resolve(false);
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve) => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== win || event.origin !== win.location.origin) return;
      const data = event.data as { type?: unknown; id?: unknown } | null;
      if (data?.type !== NAVER_BLOG_ACK_TYPE || data.id !== id) return;
      finish(true);
    };
    const timer = win.setTimeout(() => finish(false), waitMs);
    function finish(ok: boolean) {
      win.clearTimeout(timer);
      win.removeEventListener("message", onMessage);
      resolve(ok);
    }
    win.addEventListener("message", onMessage);
    const message: NaverBlogMessage = {
      type: NAVER_BLOG_MESSAGE_TYPE,
      version: NAVER_BLOG_MESSAGE_VERSION,
      id,
      title: payload.title.slice(0, NAVER_BLOG_MAX_TITLE_CHARS),
      html: payload.html,
      plain: payload.plain,
    };
    win.postMessage(message, win.location.origin);
  });
}
