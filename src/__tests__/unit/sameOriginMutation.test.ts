/**
 * 같은 출처 쓰기 검사 — 개발 서버를 0.0.0.0 에 띄우면 request.url 이 0.0.0.0 이라 localhost · IP 로 들어온 쓰기(학생 로그인 ·
 * 활동 기록 …)가 다 «같은 사이트에서 요청해 주세요»로 막혔다(2026-12-22 실측). 개발에서만, AUTH_URL 을 비웠을 때 Host 머리의
 * 출처도 받는다. 운영 · AUTH_URL 이 있으면 그대로.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { sameOriginMutation } from "@/lib/accountAccess";

const post = (
  headers: Record<string, string>,
  url = "http://0.0.0.0:3001/api/learn/login",
) => new Request(url, { method: "POST", headers });

afterEach(() => vi.unstubAllEnvs());

describe("sameOriginMutation", () => {
  it("개발 · AUTH_URL 없음 — Host 머리와 같은 출처면 받는다(IP · localhost)", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("NEXTAUTH_URL", "");
    for (const host of [
      "192.168.101.4:3001",
      "localhost:3001",
      "127.0.0.1:3001",
    ])
      expect(
        sameOriginMutation(
          post({
            origin: `http://${host}`,
            host,
            "sec-fetch-site": "same-origin",
          }),
        ),
      ).toBe(true);
  });

  it("개발이라도 Host 와 다른 출처 · cross-site 는 막는다", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("NEXTAUTH_URL", "");
    expect(
      sameOriginMutation(
        post({ origin: "http://evil.test", host: "localhost:3001" }),
      ),
    ).toBe(false);
    expect(
      sameOriginMutation(
        post({
          origin: "http://localhost:3001",
          host: "localhost:3001",
          "sec-fetch-site": "cross-site",
        }),
      ),
    ).toBe(false);
    expect(sameOriginMutation(post({ host: "localhost:3001" }))).toBe(false);
  });

  it("운영은 Host 머리를 보지 않는다 — request.url 의 출처만", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("NEXTAUTH_URL", "");
    expect(
      sameOriginMutation(
        post({ origin: "http://localhost:3001", host: "localhost:3001" }),
      ),
    ).toBe(false);
    expect(
      sameOriginMutation(
        post(
          { origin: "https://today.aywa.co.kr", host: "today.aywa.co.kr" },
          "https://today.aywa.co.kr/api/learn/login",
        ),
      ),
    ).toBe(true);
  });

  it("AUTH_URL 이 있으면 그 출처만 — 개발이라도 Host 로 넓히지 않는다", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_URL", "http://localhost:3000");
    expect(
      sameOriginMutation(
        post({
          origin: "http://192.168.101.4:3001",
          host: "192.168.101.4:3001",
        }),
      ),
    ).toBe(false);
    expect(
      sameOriginMutation(
        post({ origin: "http://localhost:3000", host: "0.0.0.0:3001" }),
      ),
    ).toBe(true);
  });
});
