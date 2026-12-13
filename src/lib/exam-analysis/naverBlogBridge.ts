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
/**
 * 화면이 바라는 확장 판 — 이보다 낮으면 «옛 판»으로 알린다. `extensions/naver-blog/manifest.json` 의
 * version 과 같아야 한다(`naverBlogExtensionZip.test.ts` 가 견준다). 확장을 바꾸면 둘 다 올린다.
 */
export const NAVER_BLOG_EXTENSION_VERSION = "1.0.6";
/** 마지막 물음 뒤 이만큼 더 기다려도 답이 없으면 «없음»(1.0.1 이하 · 시크릿 창도 여기) */
export const NAVER_BLOG_MISSING_AFTER_MS = 3_500;
export const NAVER_BLOG_MESSAGE_TYPE = "todays-math:naver-blog-paste";
export const NAVER_BLOG_ACK_TYPE = "todays-math:naver-blog-ack";
/** 화면이 «확장 있나»를 묻는 것 · 확장이 붙자마자 알리는 것(1.0.2 부터) */
export const NAVER_BLOG_PING_TYPE = "todays-math:naver-blog-ping";
export const NAVER_BLOG_READY_TYPE = "todays-math:naver-blog-ready";
/** 확장은 페이지가 다 그려진 뒤 붙는다 — 몇 번 물어 본다 */
export const NAVER_BLOG_PING_AT_MS = [0, 800, 2_500] as const;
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

/** «1.0.2» 꼴 판 번호를 견준다 — a 가 b 보다 낮으면 음수 */
export function compareExtensionVersion(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** 확장의 상태 — 확인 중 · 없음(옛 1.0.1 이하 · 시크릿 창 포함) · 옛 판 · 맞는 판 */
export type NaverBlogExtensionStatus =
  | { kind: "checking" }
  | { kind: "missing" }
  | { kind: "outdated"; version: string | null }
  | { kind: "ok"; version: string };

/** 답에 실린 판 번호로 상태를 정한다 — 판 번호가 없으면(1.0.2) 옛 판 */
export function naverBlogExtensionStatusOf(
  version: string | null,
  required = NAVER_BLOG_EXTENSION_VERSION,
): NaverBlogExtensionStatus {
  if (version && compareExtensionVersion(version, required) >= 0)
    return { kind: "ok", version };
  return { kind: "outdated", version };
}

/**
 * 확장이 이 화면에 붙어 있는지 지켜본다 — 확장이 답하거나(PING → ACK) 붙었다고 알리면(READY) `onFound` 를
 * 그 답에 실린 판 번호(1.0.2 는 null)와 함께 한 번 부른다. 마지막 물음 뒤 `missingAfterMs` 동안 답이 없으면
 * `onMissing` 을 부른다. 돌려준 함수로 그만 듣는다.
 */
export function watchNaverBlogExtension(
  win: Window,
  onFound: (version: string | null) => void,
  onMissing?: () => void,
  missingAfterMs = NAVER_BLOG_MISSING_AFTER_MS,
): () => void {
  const id = `ping-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  let done = false;
  const timers: number[] = [];
  const stop = () => {
    done = true;
    for (const t of timers) win.clearTimeout(t);
    win.removeEventListener("message", onMessage);
  };
  function onMessage(event: MessageEvent) {
    if (event.source !== win || event.origin !== win.location.origin) return;
    const data = event.data as {
      type?: unknown;
      id?: unknown;
      extVersion?: unknown;
    } | null;
    const found =
      data?.type === NAVER_BLOG_READY_TYPE ||
      (data?.type === NAVER_BLOG_ACK_TYPE && data.id === id);
    if (!found || done) return;
    stop();
    onFound(typeof data?.extVersion === "string" ? data.extVersion : null);
  }
  win.addEventListener("message", onMessage);
  for (const at of NAVER_BLOG_PING_AT_MS)
    timers.push(
      win.setTimeout(() => {
        if (!done)
          win.postMessage(
            { type: NAVER_BLOG_PING_TYPE, id },
            win.location.origin,
          );
      }, at),
    );
  if (onMissing)
    timers.push(
      win.setTimeout(
        () => {
          if (done) return;
          stop();
          onMissing();
        },
        Math.max(...NAVER_BLOG_PING_AT_MS) + missingAfterMs,
      ),
    );
  return stop;
}
