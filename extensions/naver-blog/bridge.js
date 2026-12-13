/* global chrome */
/**
 * 오늘 수학 화면 쪽 — 총평 «복사»가 끝나면 페이지가 보내는 메시지 하나를 받아 확장 뒤쪽으로 넘기고,
 * 받았다고 같은 창에 답한다(답이 와야 화면이 «글쓰기 창에 붙여넣습니다»라고 알린다).
 * 약속은 `src/lib/exam-analysis/naverBlogBridge.ts` 와 같다(바꾸면 둘 다).
 * 🔴 «확장이 있다»를 <html> 속성으로 알리지 않는다 — React 가 다시 그릴 때 지운다.
 *    대신 페이지가 묻고(PING) 확장이 답하며, 붙자마자 한 번 «붙었다»(READY)를 알린다 — 화면이 «확장 설치»를 강조할지 정한다.
 * 답에는 이 확장의 판 번호(extVersion)를 싣는다(1.0.3 부터) — 화면이 옛 판이면 바꾸라고 알린다.
 */
(() => {
  const TYPE = "todays-math:naver-blog-paste";
  const ACK = "todays-math:naver-blog-ack";
  const PING = "todays-math:naver-blog-ping";
  const READY = "todays-math:naver-blog-ready";
  const VERSION = 1;
  const MAX_HTML = 200000;
  const MAX_TITLE = 100;
  const EXT_VERSION = chrome.runtime.getManifest().version;

  window.addEventListener("message", (event) => {
    // 이 창이 같은 출처로 보낸 것만
    if (event.source !== window || event.origin !== window.location.origin) return;
    const m = event.data;
    if (m && m.type === PING && typeof m.id === "string") {
      window.postMessage({ type: ACK, id: m.id, extVersion: EXT_VERSION }, window.location.origin);
      return;
    }
    if (!m || m.type !== TYPE || m.version !== VERSION) return;
    if (typeof m.id !== "string" || typeof m.title !== "string" || typeof m.html !== "string") return;
    if (!m.html || m.html.length > MAX_HTML) return;
    chrome.runtime.sendMessage({
      kind: "paste-to-naver-blog",
      title: m.title.slice(0, MAX_TITLE),
      html: m.html,
      plain: typeof m.plain === "string" ? m.plain : "",
    });
    window.postMessage({ type: ACK, id: m.id, extVersion: EXT_VERSION }, window.location.origin);
  });
  window.postMessage({ type: READY, extVersion: EXT_VERSION }, window.location.origin);
})();
