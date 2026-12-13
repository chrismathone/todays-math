/**
 * 총평 «복사» → 네이버 블로그 확장 넘기기(원장님 2026-12-13 «글쓰기에서 붙여넣기까지만»).
 * 확장이 답하면 넘긴 것 · 답이 없으면 확장이 없는 것 · 같은 출처로만 · 제목 꼴.
 * 확장 쪽(`extensions/naver-blog/bridge.js`)을 그대로 띄워 답장까지 본다.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  NAVER_BLOG_ACK_TYPE,
  NAVER_BLOG_EXTENSION_VERSION,
  NAVER_BLOG_MAX_HTML_CHARS,
  NAVER_BLOG_MESSAGE_TYPE,
  NAVER_BLOG_PING_TYPE,
  compareExtensionVersion,
  naverBlogExtensionStatusOf,
  naverBlogTitle,
  sendToNaverBlog,
  watchNaverBlogExtension,
} from "@/lib/exam-analysis/naverBlogBridge";

const payload = { title: "제목", html: "<p>본문</p>", plain: "본문" };
const bridgeSource = readFileSync(
  join(process.cwd(), "extensions/naver-blog/bridge.js"),
  "utf8",
);

/** jsdom 의 postMessage 는 source 를 안 채운다 — 브라우저처럼 같은 창을 source 로 실어 보낸다 */
function realisticPostMessage() {
  return vi.spyOn(window, "postMessage").mockImplementation((data: unknown) => {
    setTimeout(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          data,
          origin: window.location.origin,
          source: window,
        }),
      ),
    );
  });
}

const listeners: Array<(e: MessageEvent) => void> = [];
function installBridge(
  sendMessage: (m: unknown) => void,
  version = NAVER_BLOG_EXTENSION_VERSION,
) {
  const add = vi.spyOn(window, "addEventListener");
  new Function("chrome", bridgeSource)({
    runtime: { sendMessage, getManifest: () => ({ version }) },
  });
  for (const call of add.mock.calls)
    if (call[0] === "message")
      listeners.push(call[1] as (e: MessageEvent) => void);
  add.mockRestore();
}

afterEach(() => {
  for (const l of listeners.splice(0)) window.removeEventListener("message", l);
  vi.restoreAllMocks();
});

describe("naverBlogBridge", () => {
  it("확장이 없으면 답이 없어 false", async () => {
    realisticPostMessage();
    await expect(sendToNaverBlog(window, payload, 50)).resolves.toBe(false);
  });

  it("확장이 있으면 넘기고 답을 받아 true", async () => {
    realisticPostMessage();
    const sendMessage = vi.fn();
    installBridge(sendMessage);
    await expect(sendToNaverBlog(window, payload, 500)).resolves.toBe(true);
    expect(sendMessage).toHaveBeenCalledWith({
      kind: "paste-to-naver-blog",
      ...payload,
    });
  });

  it("같은 출처로 한 번 보낸다", async () => {
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
    await sendToNaverBlog(window, payload, 10);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toMatchObject({
      type: NAVER_BLOG_MESSAGE_TYPE,
      version: 1,
      ...payload,
    });
    expect(post.mock.calls[0][1]).toBe(window.location.origin);
  });

  it("다른 창이 보낸 메시지에는 확장이 움직이지 않는다", () => {
    const sendMessage = vi.fn();
    installBridge(sendMessage);
    for (const l of listeners)
      l(
        new MessageEvent("message", {
          data: {
            type: NAVER_BLOG_MESSAGE_TYPE,
            version: 1,
            id: "x",
            ...payload,
          },
          origin: "https://evil.test",
          source: null,
        }),
      );
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("본문이 비었거나 상한을 넘으면 보내지 않는다", async () => {
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
    await expect(
      sendToNaverBlog(window, { ...payload, html: "" }),
    ).resolves.toBe(false);
    await expect(
      sendToNaverBlog(window, {
        ...payload,
        html: "x".repeat(NAVER_BLOG_MAX_HTML_CHARS + 1),
      }),
    ).resolves.toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it("제목은 «학교 회차 시험 총평», 모르면 시험지 제목", () => {
    expect(naverBlogTitle("경명여고 2026년 1학기 기말고사", "x")).toBe(
      "경명여고 2026년 1학기 기말고사 시험 총평",
    );
    expect(naverBlogTitle("", "공수1 기말")).toBe("공수1 기말 시험 총평");
    expect(naverBlogTitle(" ", " ")).toBe("시험 총평");
    expect(naverBlogTitle("가".repeat(200), "").length).toBe(100);
  });
});

describe("확장 있나 지켜보기(watchNaverBlogExtension)", () => {
  it("확장이 묻는 말에 판 번호를 실어 답하면 한 번 알린다", async () => {
    realisticPostMessage();
    installBridge(vi.fn());
    const found = vi.fn();
    const stop = watchNaverBlogExtension(window, found);
    await vi.waitFor(() => expect(found).toHaveBeenCalledTimes(1));
    expect(found).toHaveBeenCalledWith(NAVER_BLOG_EXTENSION_VERSION);
    await new Promise((r) => setTimeout(r, 50));
    expect(found).toHaveBeenCalledTimes(1);
    stop();
  });

  it("확장이 없으면 알리지 않는다", async () => {
    realisticPostMessage();
    const found = vi.fn();
    const stop = watchNaverBlogExtension(window, found);
    await new Promise((r) => setTimeout(r, 50));
    expect(found).not.toHaveBeenCalled();
    stop();
  });

  it("답이 끝내 없으면 «없음»을 알린다(1.0.1 이하 · 시크릿 창)", async () => {
    realisticPostMessage();
    const found = vi.fn();
    const missing = vi.fn();
    const stop = watchNaverBlogExtension(window, found, missing, 10);
    await vi.waitFor(() => expect(missing).toHaveBeenCalledTimes(1), {
      timeout: 4000,
    });
    expect(found).not.toHaveBeenCalled();
    stop();
  });

  it("판 번호 없이 답하는 1.0.2 는 null 로 알린다 — 옛 판", async () => {
    realisticPostMessage();
    // 1.0.2 의 답: 판 번호가 없다
    const old = (e: MessageEvent) => {
      const m = e.data as { type?: string; id?: string };
      if (m?.type === NAVER_BLOG_PING_TYPE)
        window.postMessage({ type: NAVER_BLOG_ACK_TYPE, id: m.id }, "*");
    };
    window.addEventListener("message", old);
    listeners.push(old);
    const found = vi.fn();
    const stop = watchNaverBlogExtension(window, found);
    await vi.waitFor(() => expect(found).toHaveBeenCalledWith(null));
    stop();
  });

  it("판 견주기 · 상태 정하기", () => {
    expect(compareExtensionVersion("1.0.2", "1.0.3")).toBeLessThan(0);
    expect(compareExtensionVersion("1.0.10", "1.0.3")).toBeGreaterThan(0);
    expect(compareExtensionVersion("1.0.3", "1.0.3")).toBe(0);
    expect(naverBlogExtensionStatusOf(null, "1.0.3")).toEqual({
      kind: "outdated",
      version: null,
    });
    expect(naverBlogExtensionStatusOf("1.0.2", "1.0.3")).toEqual({
      kind: "outdated",
      version: "1.0.2",
    });
    expect(naverBlogExtensionStatusOf("1.0.3", "1.0.3")).toEqual({
      kind: "ok",
      version: "1.0.3",
    });
  });

  it("확장이 나중에 붙어도 «붙었다» 알림으로 안다", async () => {
    realisticPostMessage();
    const found = vi.fn();
    const stop = watchNaverBlogExtension(window, found);
    await new Promise((r) => setTimeout(r, 20));
    installBridge(vi.fn()); // 붙자마자 READY 를 보낸다
    await vi.waitFor(() => expect(found).toHaveBeenCalledTimes(1));
    stop();
  });
});
