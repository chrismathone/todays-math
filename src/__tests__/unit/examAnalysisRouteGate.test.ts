/**
 * 🔴 기출분석에서 로그인 없이 열리는 주소는 0 이다(리드 2026-12-07 — 서버에서 그리던 공개 차트 · 섹션 PNG 두 라우트를 걷었다).
 * - 관문(proxy)을 그대로 돌려 본다: 닫힌 동안 원장 세션에는 `/api/exam-analysis` 아래 모든 라우트 파일의 모든 메서드가 404 다
 *   — 관문 앞에 예외를 다시 두면(옛 공개 그림처럼) 여기가 운다.
 * - 로그인 안 한 사람의 `/api/*` 는 관문을 지나 라우트가 401 로 막는다 — 그래서 모든 라우트 처리기가
 *   `examAnalysisActor(` 를 부르는지 글자로 센다. 예외 목록은 없다(학교 경향의 위임 · cron 시크릿은 끝까지 따라가 본다).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: (handler: (req: unknown) => unknown) => (request: NextRequest) =>
    handler(Object.assign(request, { auth: session() })),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));

import {
  ALL_WORKSPACE_MENUS,
  EXAM_ANALYSIS_OPEN,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import { proxy } from "@/proxy";

const CUID = "ckq0p1x2y3z4a5b6c7d8e9f0g";
describe("🔴 관문(proxy) 전수 — `/api/exam-analysis` 아래 모든 라우트 파일 · 모든 메서드", () => {
  const root = path.join(process.cwd(), "src/app/api/exam-analysis");
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(path.join(dir, e.name))
        : e.name === "route.ts"
          ? [path.join(dir, e.name)]
          : [],
    );
  const SEGMENT: Record<string, string> = {
    "[id]": CUID,
  };
  const files = walk(root).map((file) => {
    const rel = path.relative(root, file).split(path.sep).join("/");
    const url = `/api/exam-analysis/${path
      .relative(root, path.dirname(file))
      .split(path.sep)
      .map((p) => SEGMENT[p] ?? (p.startsWith("[") ? "x1" : p))
      .join("/")}`.replace(/\/$/, "");
    const source = readFileSync(file, "utf8");
    const methods = [
      ...source.matchAll(/export const (GET|POST|PUT|PATCH|DELETE)\b/g),
    ].map((m) => m[1]!);
    return {
      rel,
      url,
      source,
      methods,
    };
  });
  const routes = files.flatMap((f) =>
    f.methods.map((m) => [m, f.url] as const),
  );

  async function run(method: string, url: string): Promise<Response> {
    const call = proxy as unknown as (r: NextRequest) => Promise<Response>;
    return await call(new NextRequest(`http://localhost${url}`, { method }));
  }
  const owner = (): { user: AccountAccess } => ({
    user: {
      id: "u-owner",
      name: "owner",
      email: "owner@example.test",
      role: "director",
      isAdmin: true,
      isSuperAdmin: false,
      branchId: "11111111-1111-4111-8111-111111111111",
      branchRole: "owner",
      approvalStatus: "approved",
      menus: [...ALL_WORKSPACE_MENUS],
    },
  });
  beforeEach(() => session.mockReset());

  it("비어 있는 전수가 아니다 · 걷은 공개 그림 라우트(차트 · 섹션 PNG)는 없다", () => {
    expect(routes.length).toBeGreaterThanOrEqual(15);
    expect(
      files.filter((f) => /(^|\/)(chart|section-image)\//.test(f.rel)),
    ).toEqual([]);
  });

  it("관문은 열려 있다(원장님 2026-12-13 — 이제 메뉴 스위치대로)", () => {
    expect(EXAM_ANALYSIS_OPEN).toBe(true);
  });

  it.each(routes)(
    "%s %s — 기출분석 메뉴를 끈 원장 세션: 403(관문 앞 예외 없음)",
    async (method, url) => {
      const off = owner();
      off.user.menus = ALL_WORKSPACE_MENUS.filter((m) => m !== "examAnalysis");
      session.mockReturnValue(off);
      const res = await run(method, url);
      expect(res.status).toBe(403);
      expect(res.headers.get("x-middleware-next")).toBeNull();
      if (method === "GET") {
        const head = await run("HEAD", url);
        expect(head.status).toBe(403);
      }
    },
  );

  /**
   * ea-trends(main 2026-12-07)의 두 갈래 — 글자 그대로 따라가 본다:
   * ① `trendHandlers.<이름>(request)` 로 넘기는 라우트 — 그 처리기가 맨 먼저 `deps.resolveViewer(request)` 를 부르고,
   *    운영 배선의 resolveViewer(`resolveTrendViewer`)가 `examAnalysisActor(` 를 부른다.
   *    오늘 영어 «기출분석»의 학교 경향(2026-12-08)은 같은 처리기를 과목만 ENGLISH 로 만든 `englishTrendHandlers` 다 —
   *    같은 resolveViewer 를 쓰는지도 본다.
   * ② Vercel cron — 계정이 아니라 `CRON_SECRET` 을 Bearer 로 견준다(없으면 503 · 틀리면 401).
   */
  const DELEGATED =
    /withErrorLog\(\s*"[^"]+",\s*\(request\)\s*=>\s*(?:english)?(?:T|t)rendHandlers\.(\w+)\(request\),?\s*\)/g;
  const isDelegated = (source: string) =>
    /(?:english)?(?:T|t)rendHandlers\.\w+\(request\)/.test(source);
  const isCron = (rel: string) => rel.endsWith("/cron/route.ts");

  it("학교 경향 처리기는 맨 먼저 관문(resolveViewer → examAnalysisActor)을 부른다", () => {
    const handlers = readFileSync(
      path.join(process.cwd(), "src/lib/exam-analysis/trendHandlers.ts"),
      "utf8",
    );
    const wiring = readFileSync(
      path.join(process.cwd(), "src/lib/exam-analysis/trendRoutes.server.ts"),
      "utf8",
    );
    const delegated = files
      .filter((f) => isDelegated(f.source))
      .flatMap((f) => [...f.source.matchAll(DELEGATED)].map((m) => m[1]!));
    // 수학 셋 + 영어 셋
    expect(delegated.sort()).toEqual([
      "getBranches",
      "getBranches",
      "getInsights",
      "getInsights",
      "getTrends",
      "getTrends",
    ]);
    for (const name of delegated) {
      const body = handlers.split(
        `async function ${name}(request: Request)`,
      )[1];
      expect(body, name).toBeDefined();
      expect(body!.trimStart().split("\n")[1]!.trim(), name).toBe(
        "const viewer = await deps.resolveViewer(request);",
      );
    }
    expect(wiring).toMatch(/resolveViewer:\s*resolveTrendViewer/);
    expect(
      wiring
        .split("export const englishTrendHandlers = createTrendHandlers(")[1]!
        .split("});")[0],
    ).toMatch(/resolveViewer:\s*resolveTrendViewer/);
    expect(
      wiring.split("async function resolveTrendViewer(")[1]!.split("\n}\n")[0],
    ).toContain("examAnalysisActor(request)");
  });

  it.each(
    files.filter((f) => isCron(f.rel)).map((f) => [f.rel, f.source] as const),
  )(
    "%s — cron 은 CRON_SECRET 으로만 지난다(없으면 503 · 틀리면 401)",
    (_rel, source) => {
      expect(source).toContain("const secret = process.env.CRON_SECRET;");
      expect(source).toContain("if (!cronSecretMatches(request, secret))");
      expect(source).not.toContain("examAnalysisActor(");
    },
  );

  it.each(
    files
      .filter((f) => !isDelegated(f.source) && !isCron(f.rel))
      .map((f) => [f.rel, f.source, f.methods] as const),
  )(
    "%s — 각 HTTP 처리기가 먼저 계정을 확인하고 거절 응답을 돌려준다",
    (_rel, source, methods) => {
      // 시연 재생기 안에서 부르는 extended · generate 등 내부 함수와 실제 HTTP 진입점을 구별한다.
      const wrapped = [
        ...source.matchAll(
          /export const (\w+)\s*=\s*withErrorLog\(\s*"[^"]+",\s*(\w+)\s*,?\s*\)/g,
        ),
      ];
      expect(wrapped.map((m) => m[1])).toEqual(methods);
      const handlerRefs = [
        ...wrapped.map((m) => m[2]!),
        ...Array.from(
          source.matchAll(/export async function (\w+)\(/g),
          (m) => m[1]!,
        ),
      ];
      expect(handlerRefs.length).toBeGreaterThan(0);
      // 처리기 이름과 첫 두 줄을 읽는다. 뒤쪽의 시연 함수에서 인증해도 통과시키지 않는다.
      const handlers = [
        ...source.matchAll(
          /^(?:export )?async function (\w+)\([^)]*\)\s*\{\s*(.*)\n\s*(.*)$/gm,
        ),
      ];
      for (const name of handlerRefs) {
        const handler = handlers.find((match) => match[1] === name);
        expect(handler, name).toBeDefined();
        const [, , authorize, reject] = handler!;
        expect(authorize, name).toMatch(
          /^const \{ (?:actor, )?response \} = await examAnalysisActor\(request\);$/,
        );
        expect(reject, name).toBe("if (response) return response;");
      }
    },
  );
});
