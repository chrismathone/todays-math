/* global chrome */
/**
 * 오늘의수학 화면 쪽 — 총평 «복사»가 끝나면 페이지가 보내는 메시지 하나를 받아 확장 뒤쪽으로 넘긴다.
 * 약속은 `src/lib/exam-analysis/naverBlogBridge.ts` 와 같다(바꾸면 둘 다).
 */
(() => {
  const ATTR = "data-todays-math-naver-blog";
  const TYPE = "todays-math:naver-blog-paste";
  const VERSION = 1;
  const MAX_HTML = 200000;
  const MAX_TITLE = 100;

  document.documentElement.setAttribute(ATTR, "1");

  window.addEventListener("message", (event) => {
    // 이 창이 같은 출처로 보낸 것만
    if (event.source !== window || event.origin !== window.location.origin) return;
    const m = event.data;
    if (!m || m.type !== TYPE || m.version !== VERSION) return;
    if (typeof m.title !== "string" || typeof m.html !== "string") return;
    if (!m.html || m.html.length > MAX_HTML) return;
    chrome.runtime.sendMessage({
      kind: "paste-to-naver-blog",
      title: m.title.slice(0, MAX_TITLE),
      html: m.html,
      plain: typeof m.plain === "string" ? m.plain : "",
    });
  });
})();
