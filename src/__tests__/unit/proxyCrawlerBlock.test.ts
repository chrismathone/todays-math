/**
 * 외부 수집 차단 — src/proxy.ts · src/lib/crawlerBlock.ts · src/app/robots.ts (원장님 2026-12-23).
 *
 * 남의 사이트(클래스카드)가 쓰는 막기를 우리도 쓴다:
 *  ⑴ robots.txt 는 로그인 없이 열리고 전부 막는다.
 *  ⑵ 개발자 문서처럼 보이는 주소(`/api` 뿌리 · `/developers` · `/openapi` · `/swagger` …)는 404.
 *  ⑶ 이름이 알려진 수집기 · AI 학습 수집기는 어느 주소든 403.
 *  ⑷ 모든 응답에 `X-Robots-Tag` — 검색 결과에 안 남는다.
 * 🔴 사람의 브라우저 · 우리 서버끼리의 요청(eywa · 스크립트)은 막지 않는다 — 막는 것은 이름 붙은 수집기뿐.
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: (handler: (req: unknown) => unknown) => (request: NextRequest) =>
    handler(Object.assign(request, { auth: session() })),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));

import robots from "@/app/robots";
import { isBlockedCrawler, isHiddenDevDocPath } from "@/lib/crawlerBlock";
import { proxy } from "@/proxy";

const BROWSER =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function run(
  method: string,
  path: string,
  ua = BROWSER,
): Promise<Response> {
  const call = proxy as unknown as (r: NextRequest) => Promise<Response>;
  return await call(
    new NextRequest(`http://localhost${path}`, {
      method,
      headers: { "user-agent": ua },
    }),
  );
}

beforeEach(() => {
  session.mockReset();
  session.mockReturnValue(null);
});

describe("robots.txt", () => {
  it("모든 수집기에 전부 막는다", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    expect(rules).toContainEqual(
      expect.objectContaining({ userAgent: "*", disallow: "/" }),
    );
    expect(r.sitemap).toBeUndefined();
  });

  it("로그인 없이 열린다 — 로그인으로 보내지 않는다", async () => {
    const res = await run("GET", "/robots.txt");
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("개발자 문서처럼 보이는 주소", () => {
  const HIDDEN = [
    "/api",
    "/api/",
    "/developers",
    "/developers/docs",
    "/developer",
    "/openapi",
    "/openapi.json",
    "/swagger",
    "/swagger-ui/index.html",
    "/api-docs",
    "/docs/api",
    "/graphql",
  ];
  it.each(HIDDEN)("%s 는 404", async (path) => {
    expect(isHiddenDevDocPath(path)).toBe(true);
    const res = await run("GET", path);
    expect(res.status).toBe(404);
  });

  it.each(["/api/health", "/api/english/materials", "/apis-note", "/docs"])(
    "%s 는 문서 주소가 아니다",
    (path) => {
      expect(isHiddenDevDocPath(path)).toBe(false);
    },
  );
});

describe("이름 붙은 수집기", () => {
  const BOTS = [
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "CCBot/2.0 (https://commoncrawl.org/faq/)",
    "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)",
    "Mozilla/5.0 (compatible; Daum/4.1; +http://cs.daum.net/faq/15/4118.html)",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
    "Mozilla/5.0 (compatible; PerplexityBot/1.0)",
    "Scrapy/2.11 (+https://scrapy.org)",
  ];
  it.each(BOTS)("%s → 403", async (ua) => {
    expect(isBlockedCrawler(ua)).toBe(true);
    const res = await run("GET", "/login", ua);
    expect(res.status).toBe(403);
  });

  it("수집기도 robots.txt 는 읽는다 — 거기서 «막힘»을 알아야 한다", async () => {
    const res = await run("GET", "/robots.txt", BOTS[0]);
    expect(res.status).not.toBe(403);
  });

  it.each([
    BROWSER,
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 KAKAOTALK 10.8.0",
    "node",
    "undici",
    "",
  ])("%s 는 막지 않는다", (ua) => {
    expect(isBlockedCrawler(ua)).toBe(false);
  });
});

describe("검색 결과에 안 남는다", () => {
  it("모든 주소의 응답에 X-Robots-Tag: noindex 가 붙는다", async () => {
    const config = (await import("../../../next.config")).default;
    const rules = (await config.headers?.()) ?? [];
    const all = rules.find((r) => r.source === "/:path*");
    expect(all?.headers).toContainEqual(
      expect.objectContaining({
        key: "X-Robots-Tag",
        value: expect.stringMatching(/noindex/),
      }),
    );
  });
});
