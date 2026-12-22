/**
 * 역할 게이트의 관문 — src/proxy.ts.
 *
 * 🔴 **`src/middleware.ts` 가 아니다.** Next 16 은 `middleware` 를 `proxy` 로 바꿨고,
 *    둘 다 있으면 **서버가 안 뜬다.** 처음에 middleware.ts 로 만들었더니 단위 테스트
 *    148파일이 전부 초록인데 앱이 안 켜졌다(2026-08-20) — 단위 테스트는 모듈을
 *    직접 부르므로 「Next 가 이 파일을 어떻게 읽는가」라는 축이 아예 없다.
 *
 * 규칙 자체는 routeAccess.test.ts 가 잠근다. 여기서 보는 것은 **배선**이다:
 *  ⑴ 막힌 API 는 403 **JSON** 이다 — 화면용 리다이렉트를 API 에 주면 fetch 가
 *     엉뚱한 HTML 을 파싱하다 죽는다.
 *  ⑵ 막힌 화면은 검수 콘솔로 되돌린다 — 빈 「권한 없음」 화면보다 낫다.
 *  ⑶ 🔴 `role` 이 **없는** 토큰은 원장이다. 여기서 reviewer 로 읽으면
 *     이 기능이 나가는 순간 **원장이 자기 서비스에서 잠긴다**(기존 토큰엔 role 이 없다).
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `auth()` 래퍼를 세워 준다. 진짜 Auth.js 를 태우면 이 테스트가 DB·쿠키까지
 * 끌고 오게 되어, 정작 보려는 **역할 판정 배선**이 잡음에 묻힌다.
 *
 * ⚠️ `vi.mock` 은 **끌어올려진다** — 평범한 const 로 두면 목 공장이 먼저 돌아
 *    아직 없는 변수를 본다(`session is not defined`). 그래서 `vi.hoisted`.
 */
const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: (handler: (req: unknown) => unknown) => (request: NextRequest) =>
    handler(Object.assign(request, { auth: session() })),
}));

vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import { proxy } from "@/proxy";

function req(method: string, path: string) {
  return new NextRequest(`http://localhost${path}`, { method });
}

/**
 * 부르는 자리를 한곳에 모은다.
 *
 * `proxy` 의 타입은 Auth.js 가 붙인 것이라 `(req, ctx)` 를 받고 `void` 도 낼 수
 * 있다고 되어 있다. 여기서는 위의 목이 그 자리를 대신하므로 실제로는 늘
 * `Response` 다 — 그 좁히기를 **한 군데서만** 한다. 검사마다 캐스팅을 흩뿌리면
 * 나중에 진짜 `void` 가 새도 아무도 못 본다.
 */
async function run(method: string, path: string): Promise<Response> {
  const call = proxy as unknown as (r: NextRequest) => Promise<Response>;
  return await call(req(method, path));
}

beforeEach(() => {
  session.mockReset();
});

describe("오늘의 개념 제작 목록 상한", () => {
  it("정확한 수신 POST만 1MiB 초과를 본문 읽기 전에 거절한다", async () => {
    const path = "/api/concept/production",
      limit = 1024 * 1024;
    const call = proxy as unknown as (req: NextRequest) => Promise<Response>;
    const invoke = (path: string, size?: number, method = "POST") => {
      const request = req(method, path);
      if (size !== undefined)
        request.headers.set("Content-Length", String(size));
      return call(request);
    };
    const response = await invoke(path + "?v=1", limit + 1);
    expect(response.status).toBe(413);
    expect((await response.json()).error).toMatchObject({
      code: "PAYLOAD_TOO_LARGE",
      message: expect.stringMatching(/요청 크기.*1MiB/),
    });
    for (const length of [undefined, limit - 1, limit])
      expect((await invoke(path, length)).status).toBe(200);
    expect((await invoke(path, limit + 1, "GET")).status).toBe(200);
    for (const other of [
      path + "-other",
      "/api/concept/batch",
      "/api/textbook/uploads/test",
    ]) {
      expect((await invoke(other, limit + 1)).status).toBe(200);
    }
  });
});
describe("관문은 하나다", () => {
  /**
   * 🔴 이 검사가 없어서 **서버가 안 뜨는 커밋**을 만들 뻔했다(2026-08-20).
   *    Next 16 은 `middleware` 를 `proxy` 로 바꿨고, 둘 다 있으면
   *    「Both middleware file and proxy file are detected」로 죽는다.
   *    단위 테스트는 모듈을 직접 부르므로 이 축이 **구조적으로 없다** —
   *    그래서 파일이 있는지를 직접 센다.
   */
  it("🔴 middleware 파일이 있으면 안 된다 — proxy 와 둘 다 있으면 서버가 안 뜬다", () => {
    const roots = [".", "src"];
    const found = roots
      .flatMap((r) =>
        ["middleware.ts", "middleware.js"].map((f) => path.join(r, f)),
      )
      .filter((p) => existsSync(path.join(process.cwd(), p)));
    expect(found, `이 파일들을 지워라: ${found.join(", ")}`).toEqual([]);
  });

  it("proxy 파일은 있어야 한다", () => {
    expect(existsSync(path.join(process.cwd(), "src", "proxy.ts"))).toBe(true);
  });
});

describe("역할 게이트 관문", () => {
  it("passes menu-disabled superadmin SRS management through the real proxy only", async () => {
    const user = {
      id: "admin",
      role: "director",
      approvalStatus: "approved",
      isAdmin: true,
      isSuperAdmin: true,
      menus: [],
    };
    session.mockReturnValue({ user });
    for (const [method, path] of [
      ["GET", "/api/math-srs/course"],
      ["POST", "/api/students/student/math-srs/course"],
      ["GET", "/api/students/student/math-srs/explorers"],
      ["GET", "/api/admin/students/student/explorer-settings"],
    ]) {
      expect((await run(method, path)).status).toBe(200);
    }
    expect((await run("GET", "/api/problems")).status).toBe(403);
    expect(
      (await run("POST", "/api/students/student/math-srs/explorers")).status,
    ).toBe(403);
    session.mockReturnValue({ user: { ...user, isSuperAdmin: false } });
    expect((await run("GET", "/api/math-srs/course")).status).toBe(403);
    expect(
      (await run("GET", "/api/admin/students/student/explorer-settings"))
        .status,
    ).toBe(403);
  });
  it("opens only the landing reads to anonymous visitors and retains protected destinations", async () => {
    session.mockReturnValue(null);
    expect((await run("GET", "/")).status).toBe(200);
    expect((await run("HEAD", "/")).status).toBe(200);
    for (const [method, path] of [
      ["POST", "/"],
      ["GET", "/studio"],
      ["GET", "/classes"],
    ]) {
      const response = await run(method, path);
      const location = new URL(response.headers.get("location")!);
      expect(response.status).toBe(307);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("callbackUrl")).toBe(path);
    }
  });
  it("keeps the signed-in reviewer at the review console when visiting the new main", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const response = await run("GET", "/");
    expect(new URL(response.headers.get("location")!).pathname).toBe("/review");
  });
  it.each([
    "/favicon.ico",
    "/icon.svg",
    "/apple-icon.png",
    "/brand/today-math-mark.svg",
    "/images/journey/sky-board.webp",
    "/images/stepwise/boards/chalkboard-frame.svg",
  ])("로그인 전과 검수 계정 모두 브랜드 이미지 %s를 읽는다", async (asset) => {
    for (const identity of [
      null,
      {
        user: {
          id: "u2",
          role: "reviewer",
          approvalStatus: "approved",
          menus: ALL_WORKSPACE_MENUS,
        },
      },
    ]) {
      session.mockReturnValue(identity);
      for (const method of ["GET", "HEAD"]) {
        const res = await run(method, asset);
        expect(res.status).toBe(200);
        expect(res.headers.get("location")).toBeNull();
      }
    }
  });
  it("브랜드 공개 경로가 변경 요청이나 비슷한 보호 경로를 열지 않는다", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    expect((await run("POST", "/brand/today-math-mark.svg")).status).toBe(307);
    expect((await run("GET", "/brand-admin")).status).toBe(307);
  });
  it("성적표 PDF 와 사진 첨삭의 자체 글꼴은 쿠키 없이도 열고, 그 밖의 /fonts 는 열지 않는다", async () => {
    session.mockReturnValue(null);
    for (const font of [
      "/fonts/NotoSerifKR-subset.woff2",
      "/fonts/PretendardVariable.woff2",
      "/fonts/NotoSerifKR-OFL.txt",
      "/fonts/ReportSymbols-subset.woff2",
      "/fonts/ReportSymbols-OFL.txt",
      "/fonts/Gaegu-Bold.woff2",
      "/fonts/Gaegu-OFL.txt",
      "/fonts/katex/KaTeX_Main-Regular.woff2",
    ])
      for (const method of ["GET", "HEAD"])
        expect((await run(method, font)).status).toBe(200);
    expect((await run("POST", "/fonts/PretendardVariable.woff2")).status).toBe(
      307,
    );
    expect((await run("GET", "/fonts/other.woff2")).status).toBe(307);
    expect((await run("GET", "/fonts-admin")).status).toBe(307);
  });
  it("serves shared figure reads to PDF and restricted sessions, preserving private access", async () => {
    for (const identity of [
      null,
      { user: { id: "pending", approvalStatus: "pending", menus: [] } },
    ]) {
      session.mockReturnValue(identity);
      for (const asset of [
        "/figures/a.png",
        "/figures-svg/a.svg",
        "/api/shared-figures/figures/a.png",
      ]) {
        for (const method of ["GET", "HEAD"]) {
          expect((await run(method, asset)).status).toBe(200);
        }
      }
    }
    expect((await run("GET", "/api/library/assets/private-id")).status).toBe(
      403,
    );
    expect(
      (await run("POST", "/api/shared-figures/figures/a.png")).status,
    ).toBe(403);
    expect((await run("GET", "/figures-admin")).status).toBe(307);
  });
  it("로그인 안 했으면 여기서 판정하지 않는다 — 각 라우트가 401 을 낸다", async () => {
    session.mockReturnValue(null);
    const res = await run("GET", "/api/tests");
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("원장은 지나간다", async () => {
    session.mockReturnValue({
      user: {
        id: "u1",
        role: "director",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const res = await run("POST", "/api/tests/generate");
    expect(res.status).toBe(200);
  });

  it("🔴 role 이 없는 토큰은 원장이다 — 기존 로그인이 잠기면 안 된다", async () => {
    session.mockReturnValue({
      user: {
        id: "u1",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const res = await run("POST", "/api/tests/generate");
    expect(res.status).toBe(200);
  });

  it("🔴 검수 계정이 원장 API 를 부르면 403 **JSON** 이다", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const res = await run("POST", "/api/tests/generate");
    expect(res.status).toBe(403);
    expect(res.headers.get("content-type")).toContain("application/json");
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("FORBIDDEN");
  });

  it("🔴 검수 계정이 원장 화면에 들어가면 검수 콘솔로 되돌린다", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const res = await run("GET", "/classes");
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/review");
  });

  it("검수 계정도 검수에 필요한 것은 지나간다", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    for (const [m, p] of [
      ["GET", "/review"],
      ["GET", "/api/problems"],
      ["POST", "/api/problems/p1/reports"],
      ["PATCH", "/api/problems/p1/review-status"],
    ] as const) {
      const res = await run(m, p);
      expect(res.status, `${m} ${p}`).toBe(200);
    }
  });

  it("되돌릴 때 원래 질의 문자열을 끌고 가지 않는다", async () => {
    session.mockReturnValue({
      user: {
        id: "u2",
        role: "reviewer",
        approvalStatus: "approved",
        menus: ALL_WORKSPACE_MENUS,
      },
    });
    const res = await run("GET", "/tests/new?classId=c1&grade=3");
    expect(new URL(res.headers.get("location") ?? "").search).toBe("");
  });
});

describe("듣기평가 연습 — 교사의 «학생 화면»(원장님 2026-12-22)", () => {
  const PATH = "/english/listening/practice/student";
  const teacher = (over: Record<string, unknown> = {}) => ({
    user: {
      id: "u1",
      approvalStatus: "approved",
      menus: ["english-listening"],
      ...over,
    },
  });

  it("로그인 안 한 요청은 로그인으로 보낸다(돌아올 곳을 지닌 채)", async () => {
    session.mockReturnValue(null);
    for (const method of ["GET", "HEAD"]) {
      const response = await run(method, PATH);
      const location = new URL(response.headers.get("location")!);
      expect(response.status).toBe(307);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("callbackUrl")).toBe(PATH);
    }
  });

  it("영어듣기 메뉴가 있는 계정의 읽기만 통과 · 메뉴 없음 · 쓰기 · 검수 계정은 되돌린다", async () => {
    session.mockReturnValue(teacher());
    expect((await run("GET", PATH)).status).toBe(200);
    expect((await run("HEAD", PATH)).status).toBe(200);
    expect((await run("POST", PATH)).status).toBe(307);
    session.mockReturnValue(teacher({ menus: ["english-bank"] }));
    expect(
      new URL((await run("GET", PATH)).headers.get("location")!).pathname,
    ).toBe("/");
    session.mockReturnValue(teacher({ role: "reviewer" }));
    expect((await run("GET", PATH)).status).toBe(307);
  });
});
