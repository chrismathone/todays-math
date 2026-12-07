/**
 * 🔴 기출분석에서 로그인 없이 열리는 주소는 둘뿐이다 — 차트 PNG · 총평 섹션 PNG(리드 2026-12-07).
 * - 경로 판정(`isExamAnalysisPublicImageRead`)은 렌더러의 목록과 같아야 한다 — 차트 · 섹션을 더하면 여기가 운다.
 * - 관문(proxy)을 그대로 돌려 본다: 닫힌 동안 원장 세션 · 로그인 안 한 사람에게 공개 그림 GET 둘만 지나고,
 *   `/api/exam-analysis` 아래 다른 라우트 파일의 모든 메서드는 원장 세션에 404 다.
 * - 로그인 안 한 사람의 `/api/*` 는 관문을 지나 라우트가 401 로 막는다 — 그래서 공개 둘 밖의 모든 라우트 처리기가
 *   `examAnalysisActor(` 를 부르는지 글자로 센다. 공개 둘은 부르지 않는다(다시 그리기는 `regenAllowed` 안에서만).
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
import { CHART_TYPE_MAP } from "@/lib/exam-analysis/commentary-routes";
import {
  PUBLIC_CHART_TYPES,
  PUBLIC_SECTION_KEYS,
  isExamAnalysisPublicImageRead,
} from "@/lib/exam-analysis/public-image-paths";
import { RENDERABLE_SECTION_KEYS } from "@/lib/exam-analysis/section-blocks";
import { proxy } from "@/proxy";

const CUID = "ckq0p1x2y3z4a5b6c7d8e9f0g";
const PUBLIC_ROUTE_FILES = [
  "[id]/chart/[type]/route.ts",
  "[id]/section-image/[section]/route.ts",
];

describe("공개 경로 판정", () => {
  it("차트 · 섹션 목록은 렌더러의 목록과 같다", () => {
    expect([...PUBLIC_CHART_TYPES].sort()).toEqual(
      Object.keys(CHART_TYPE_MAP).sort(),
    );
    expect([...PUBLIC_SECTION_KEYS].sort()).toEqual(
      [...RENDERABLE_SECTION_KEYS].sort(),
    );
  });

  it.each([
    ...PUBLIC_CHART_TYPES.map((t) => `/api/exam-analysis/${CUID}/chart/${t}`),
    `/api/exam-analysis/${CUID}/section-image/intro`,
  ])("GET · HEAD %s — 연다", (p) => {
    expect(isExamAnalysisPublicImageRead("GET", p)).toBe(true);
    expect(isExamAnalysisPublicImageRead("HEAD", p)).toBe(true);
    for (const m of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
      expect(isExamAnalysisPublicImageRead(m, p)).toBe(false);
  });

  it.each([
    `/api/exam-analysis/${CUID}`,
    `/api/exam-analysis/${CUID}/chart`,
    `/api/exam-analysis/${CUID}/chart/`,
    `/api/exam-analysis/${CUID}/chart/difficulty/`,
    `/api/exam-analysis/${CUID}/chart/difficulty/x`,
    `/api/exam-analysis/${CUID}/chart/constructor`,
    `/api/exam-analysis/${CUID}/chart/Difficulty`,
    `/api/exam-analysis/${CUID}/section-image/outro`,
    `/api/exam-analysis/${CUID}/section-images/intro`,
    `/api/exam-analysis/${CUID}/upload-section-image`,
    `/api/exam-analysis/${CUID}/generate-article`,
    `/api/exam-analysis/${CUID}/template`,
    `/api/exam-analysis/${CUID.toUpperCase()}/chart/difficulty`,
    `/api/exam-analysis/${CUID}x/chart/difficulty`,
    `/api/exam-analysis/${CUID.slice(1)}/chart/difficulty`,
    "/api/exam-analysis/p1/chart/difficulty",
    "/api/exam-analysis/../chart/difficulty",
    `/api/exam-analysis/${CUID}/../${CUID}/chart/difficulty`,
    `/api/exam-analysis/${CUID}%2Fchart/difficulty`,
    `/api/exam-analysis-x/${CUID}/chart/difficulty`,
    `/x/api/exam-analysis/${CUID}/chart/difficulty`,
    "/api/exam-analysis",
    "/api/exam-analysis/nearby-count",
  ])("%s — 열지 않는다", (p) => {
    expect(isExamAnalysisPublicImageRead("GET", p)).toBe(false);
  });
});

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
    "[type]": "difficulty",
    "[section]": "intro",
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
      isPublic: PUBLIC_ROUTE_FILES.includes(rel),
    };
  });
  const routes = files.flatMap((f) =>
    f.methods.map((m) => [m, f.url, f.isPublic && m === "GET"] as const),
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

  it("비어 있는 전수가 아니다 · 공개 라우트 파일은 정확히 둘이고 GET 하나씩만 낸다", () => {
    expect(routes.length).toBeGreaterThanOrEqual(15);
    const pub = files.filter((f) => f.isPublic);
    expect(pub.map((f) => f.rel).sort()).toEqual(
      [...PUBLIC_ROUTE_FILES].sort(),
    );
    for (const f of pub) expect(f.methods).toEqual(["GET"]);
    expect(routes.filter(([, , open]) => open)).toHaveLength(2);
  });

  it("관문은 닫혀 있다(이 시험의 전제 — 열면 원장 세션의 404 줄을 다시 본다)", () => {
    expect(EXAM_ANALYSIS_OPEN).toBe(false);
  });

  it.each(routes)(
    "%s %s — 원장 세션: 공개 그림 GET 만 지나고 나머지는 404",
    async (method, url, open) => {
      session.mockReturnValue(owner());
      const res = await run(method, url);
      if (open) expect(res.headers.get("x-middleware-next")).toBe("1");
      else {
        expect(res.status).toBe(404);
        expect(res.headers.get("x-middleware-next")).toBeNull();
      }
    },
  );

  it.each(routes.filter(([, , open]) => open))(
    "%s %s — 로그인 안 한 사람도 지나간다",
    async (method, url) => {
      session.mockReturnValue(null);
      expect((await run(method, url)).headers.get("x-middleware-next")).toBe(
        "1",
      );
      expect((await run("HEAD", url)).headers.get("x-middleware-next")).toBe(
        "1",
      );
    },
  );

  /**
   * ea-trends(main 2026-12-07)의 두 갈래 — 글자 그대로 따라가 본다:
   * ① `trendHandlers.<이름>(request)` 로 넘기는 라우트 — 그 처리기가 맨 먼저 `deps.resolveViewer(request)` 를 부르고,
   *    운영 배선의 resolveViewer(`resolveTrendViewer`)가 `examAnalysisActor(` 를 부른다.
   * ② Vercel cron — 계정이 아니라 `CRON_SECRET` 을 Bearer 로 견준다(없으면 503 · 틀리면 401).
   */
  const DELEGATED =
    /withErrorLog\(\s*"[^"]+",\s*\(request\)\s*=>\s*trendHandlers\.(\w+)\(request\),?\s*\)/g;
  const isDelegated = (source: string) =>
    /trendHandlers\.\w+\(request\)/.test(source);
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
    expect(delegated.sort()).toEqual([
      "getBranches",
      "getInsights",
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
      .filter((f) => !f.isPublic && !isDelegated(f.source) && !isCron(f.rel))
      .map((f) => [f.rel, f.source] as const),
  )(
    "%s — 처리기마다 examAnalysisActor( 를 부른다(로그인 안 한 사람은 라우트가 401)",
    (_rel, source) => {
      const bodies = source
        .split(/\n(?=(?:export )?async function \w+\()/)
        .slice(1);
      expect(bodies.length).toBeGreaterThan(0);
      for (const body of bodies) expect(body).toContain("examAnalysisActor(");
      const handlerRefs = [
        ...source.matchAll(/withErrorLog\(\s*"[^"]+",\s*(\w+)\s*,?\s*\)/g),
      ].map((m) => m[1]!);
      expect(handlerRefs.length).toBe(
        [...source.matchAll(/export const (GET|POST|PUT|PATCH|DELETE)\b/g)]
          .length,
      );
      for (const name of handlerRefs)
        expect(
          bodies.some(
            (b) =>
              b.startsWith(`async function ${name}(`) ||
              b.startsWith(`export async function ${name}(`),
          ),
        ).toBe(true);
    },
  );

  it.each(PUBLIC_ROUTE_FILES)(
    "%s — 공개 라우트는 계정을 직접 읽지 않는다(다시 그리기 판정만 regenAllowed 로)",
    (rel) => {
      const source = files.find((f) => f.rel === rel)!.source;
      expect(source).not.toContain("examAnalysisActor(");
      expect(source).not.toContain("authorizeAccount");
      expect(source).toContain("regenAllowed(request, id)");
      expect(source).toContain("publicImageNotFound()");
    },
  );
});
