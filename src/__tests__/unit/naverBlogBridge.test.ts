/**
 * 총평 «복사» → 네이버 블로그 확장 넘기기(원장님 2026-12-13 «글쓰기에서 붙여넣기까지만»).
 * 확장이 없으면 아무것도 보내지 않는다 · 같은 출처로만 보낸다 · 제목 꼴.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  NAVER_BLOG_EXTENSION_ATTR,
  NAVER_BLOG_MAX_HTML_CHARS,
  NAVER_BLOG_MESSAGE_TYPE,
  naverBlogExtensionReady,
  naverBlogTitle,
  sendToNaverBlog,
} from "@/lib/exam-analysis/naverBlogBridge";

afterEach(() => {
  document.documentElement.removeAttribute(NAVER_BLOG_EXTENSION_ATTR);
  vi.restoreAllMocks();
});

const payload = { title: "제목", html: "<p>본문</p>", plain: "본문" };

describe("naverBlogBridge", () => {
  it("확장이 없으면 보내지 않는다", () => {
    const post = vi.spyOn(window, "postMessage");
    expect(naverBlogExtensionReady(document)).toBe(false);
    expect(sendToNaverBlog(window, payload)).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it("확장이 있으면 같은 출처로 한 번 보낸다", () => {
    document.documentElement.setAttribute(NAVER_BLOG_EXTENSION_ATTR, "1");
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
    expect(sendToNaverBlog(window, payload)).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      { type: NAVER_BLOG_MESSAGE_TYPE, version: 1, ...payload },
      window.location.origin,
    );
  });

  it("본문이 비었거나 상한을 넘으면 보내지 않는다", () => {
    document.documentElement.setAttribute(NAVER_BLOG_EXTENSION_ATTR, "1");
    const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
    expect(sendToNaverBlog(window, { ...payload, html: "" })).toBe(false);
    expect(
      sendToNaverBlog(window, {
        ...payload,
        html: "x".repeat(NAVER_BLOG_MAX_HTML_CHARS + 1),
      }),
    ).toBe(false);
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
