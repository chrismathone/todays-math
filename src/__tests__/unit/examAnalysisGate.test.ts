/**
 * 기출분석 메뉴 관문 — 열기 전에는 최고관리자만(리드 2026-12-07 «관문 고침»).
 *
 * «상수가 꺼져 있는 동안 옆 메뉴 · 화면 · API 를 여는 사람은 최고관리자(`isSuperAdmin`) 뿐이다. 개발 서버에서도 같은 판정.
 *  일반 원장 · 강사 · reviewer 는 메뉴 없음 · API 404, 최고관리자는 열림, 상수를 켜면 메뉴 권한대로.»
 * 여는 것은 `EXAM_ANALYSIS_OPEN` 을 true 로 바꾸는 커밋 하나다(`src/contracts/accountAccess.contract.ts`).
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
  WORKSPACE_MENUS,
  workspaceMenuSchema,
  workspacePreviewMenusUnavailable,
  EXAM_ANALYSIS_PREVIEW_ACCOUNT_IDS,
  EXAM_ANALYSIS_PREVIEW_BRANCH_IDS,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import {
  branchOwnerMenuItems,
  nextOwnerDisabled,
} from "@/contracts/branchOwnerMenus.contract";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import {
  examAnalysisAllowed,
  examAnalysisCanUpload,
  examAnalysisUploadTarget,
  examPaperScopeOf,
} from "@/lib/exam-analysis/gate";
import {
  EXAM_NO_BRANCH_KEY,
  EXAM_NO_BRANCH_LABEL,
  examBranchIdOfKey,
  examBranchKeyOf,
} from "@/lib/exam-analysis/noBranch";
import { effectiveWorkspaceMenuPolicy } from "@/lib/workspaceMenuPolicy.server";
import { proxy } from "@/proxy";

const BRANCH = "11111111-1111-4111-8111-111111111111";
type Who = "owner" | "teacher" | "reviewer" | "superAdmin";
function account(who: Who, menus = ALL_WORKSPACE_MENUS): AccountAccess {
  return {
    id: `u-${who}`,
    name: who,
    email: `${who}@example.test`,
    role: who === "reviewer" ? "reviewer" : "director",
    isAdmin: who === "owner" || who === "superAdmin",
    isSuperAdmin: who === "superAdmin",
    branchId: who === "superAdmin" ? null : BRANCH,
    branchRole:
      who === "owner" ? "owner" : who === "superAdmin" ? null : "teacher",
    approvalStatus: "approved",
    menus: [...menus],
  };
}
const policyAccount = (who: Who) => ({
  id: `u-${who}`,
  isSuperAdmin: who === "superAdmin",
  disabledMenus: [] as string[],
  branchId: who === "superAdmin" ? null : BRANCH,
  branch:
    who === "superAdmin"
      ? null
      : {
          disabledMenus: [] as string[],
          ownerDisabledMenus: [] as string[],
          menuRevision: 1,
        },
});

describe("메뉴 자리", () => {
  it("«기출분석»은 «문제 추출» 바로 다음(금 위 공용 메뉴) — 관리 화면 체크 칸 · enum 도 같은 차례", () => {
    const ids = WORKSPACE_MENUS.map((m) => m.id) as string[];
    expect(ids.indexOf("examAnalysis")).toBe(ids.indexOf("studio") + 1);
    const options = workspaceMenuSchema.options as readonly string[];
    expect(options.indexOf("examAnalysis")).toBe(options.indexOf("studio") + 1);
    expect(WORKSPACE_MENUS.find((m) => m.id === "examAnalysis")?.label).toBe(
      "기출분석",
    );
    expect(workspaceMenuSchema.options).toContain("examAnalysis");
  });

  it("🔴 아직 모두에게 열지 않았다(EXAM_ANALYSIS_OPEN = false) — 여는 커밋이 이 줄을 바꾼다", () => {
    expect(EXAM_ANALYSIS_OPEN).toBe(false);
  });
});

describe("열기 전 — 최고관리자만", () => {
  it.each(["owner", "teacher", "reviewer"] as const)(
    "%s 의 메뉴에는 없다(서비스에서 사용 중지됨)",
    (who) => {
      const policy = effectiveWorkspaceMenuPolicy(policyAccount(who));
      expect(policy.menus).not.toContain("examAnalysis");
      expect(policy.unavailableMenus).toContain("examAnalysis");
    },
  );

  it("최고관리자의 메뉴에는 있다", () => {
    const policy = effectiveWorkspaceMenuPolicy(policyAccount("superAdmin"));
    expect(policy.menus).toContain("examAnalysis");
    expect(policy.unavailableMenus).not.toContain("examAnalysis");
  });

  it.each(["owner", "teacher", "reviewer"] as const)(
    "🔴 %s 는 세션 메뉴에 값이 새어 들어와도 API 를 못 쓴다",
    (who) => {
      expect(examAnalysisAllowed(account(who))).toBe(false);
      for (const path of [
        "/api/exam-analysis",
        "/api/exam-analysis/p1",
        "/api/exam-analysis/p1/analyze",
        "/api/exam-analysis/school-search",
      ])
        expect(accountRouteAllowed(account(who), "GET", path)).toBe(false);
    },
  );

  it("최고관리자는 연다 — 단, 자기 메뉴에서 끄면 닫힌다", () => {
    expect(examAnalysisAllowed(account("superAdmin"))).toBe(true);
    expect(
      accountRouteAllowed(
        account("superAdmin"),
        "POST",
        "/api/exam-analysis/p1/analyze",
      ),
    ).toBe(true);
    const off = ALL_WORKSPACE_MENUS.filter((m) => m !== "examAnalysis");
    expect(examAnalysisAllowed(account("superAdmin", off))).toBe(false);
  });

  it("승인 전 계정은 최고관리자라도 닫힌다", () => {
    expect(
      examAnalysisAllowed({
        ...account("superAdmin"),
        approvalStatus: "pending",
      }),
    ).toBe(false);
  });

  it("비슷한 이름의 경로를 열지 않는다", () => {
    expect(
      accountRouteAllowed(account("superAdmin"), "GET", "/api/exam-analysis-x"),
    ).toBe(false);
  });

  it("지점 원장의 메뉴 고르기에는 보이지 않고, 저장할 때 지난 값은 보존한다", () => {
    const items = branchOwnerMenuItems([], [], BRANCH);
    expect(items.map((i) => i.menu)).not.toContain("examAnalysis");
    const kept = nextOwnerDisabled([], ["examAnalysis"], ["home", "bank"]);
    expect(kept).toContain("examAnalysis");
    const notAdded = nextOwnerDisabled([], [], ["home"]);
    expect(notAdded).not.toContain("examAnalysis");
  });
});

describe("상수를 켜면 — 메뉴 권한대로", () => {
  it("서비스 사용 중지 목록에서 빠진다", () => {
    expect(
      workspacePreviewMenusUnavailable({ isSuperAdmin: false }, true),
    ).toEqual([]);
    expect(
      workspacePreviewMenusUnavailable({ isSuperAdmin: false }, false),
    ).toEqual(["examAnalysis"]);
    expect(
      workspacePreviewMenusUnavailable({ isSuperAdmin: true }, false),
    ).toEqual([]);
  });

  it("원장 · 강사는 메뉴가 있으면 열리고, 없으면 닫힌다", () => {
    expect(examAnalysisAllowed(account("owner"), true)).toBe(true);
    expect(examAnalysisAllowed(account("teacher"), true)).toBe(true);
    const off = ALL_WORKSPACE_MENUS.filter((m) => m !== "examAnalysis");
    expect(examAnalysisAllowed(account("teacher", off), true)).toBe(false);
  });
});

describe("관문(proxy) — 닫힌 동안 API 는 404", () => {
  async function run(method: string, path: string): Promise<Response> {
    const call = proxy as unknown as (r: NextRequest) => Promise<Response>;
    return await call(new NextRequest(`http://localhost${path}`, { method }));
  }
  const sessionOf = (who: Who) => {
    const a = account(who);
    return { user: { ...a, menus: a.menus } };
  };
  beforeEach(() => session.mockReset());

  it.each(["owner", "teacher", "reviewer"] as const)(
    "%s 의 /api/exam-analysis 는 404 JSON",
    async (who) => {
      session.mockReturnValue(sessionOf(who));
      for (const [method, path] of [
        ["GET", "/api/exam-analysis"],
        ["POST", "/api/exam-analysis/p1/analyze"],
        ["GET", "/api/exam-analysis/nearby-count"],
      ] as const) {
        const res = await run(method, path);
        expect(res.status).toBe(404);
        expect((await res.json()).error.code).toBe("NOT_FOUND");
      }
    },
  );

  it("최고관리자는 지나간다", async () => {
    session.mockReturnValue(sessionOf("superAdmin"));
    const res = await run("GET", "/api/exam-analysis");
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("🔴 전수 — `/api/exam-analysis` 아래 모든 라우트 파일의 모든 메서드", () => {
  const root = path.join(process.cwd(), "src/app/api/exam-analysis");
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(path.join(dir, e.name))
        : e.name === "route.ts"
          ? [path.join(dir, e.name)]
          : [],
    );
  const routes = walk(root).flatMap((file) => {
    const url = `/api/exam-analysis/${path
      .relative(root, path.dirname(file))
      .split(path.sep)
      .map((p) => (p.startsWith("[") ? "x1" : p))
      .join("/")}`.replace(/\/$/, "");
    return [
      ...readFileSync(file, "utf8").matchAll(
        /export const (GET|POST|PUT|PATCH|DELETE)\b/g,
      ),
    ].map((m) => [m[1]!, url] as const);
  });

  it("비어 있는 전수가 아니다", () => {
    expect(routes.length).toBeGreaterThanOrEqual(10);
    expect(routes).toContainEqual(["POST", "/api/exam-analysis/x1/analyze"]);
  });

  it.each(routes)(
    "%s %s — 최고관리자만 지나고, 원장 · 강사 · 검수 계정은 막힌다",
    (method, url) => {
      expect(accountRouteAllowed(account("superAdmin"), method, url)).toBe(
        true,
      );
      for (const who of ["owner", "teacher", "reviewer"] as const)
        expect(accountRouteAllowed(account(who), method, url)).toBe(false);
    },
  );
});

describe("올리는 자리 — 지점 없는 최고관리자는 «지점 없음»으로(원장님 2026-12-08)", () => {
  it("지점 사람은 자기 지점 · 지점 있는 최고관리자도 자기 지점", () => {
    expect(examAnalysisUploadTarget(account("owner"))).toEqual({
      branchId: BRANCH,
    });
    expect(examAnalysisUploadTarget(account("teacher"))).toEqual({
      branchId: BRANCH,
    });
    expect(
      examAnalysisUploadTarget({ ...account("superAdmin"), branchId: BRANCH }),
    ).toEqual({ branchId: BRANCH });
  });

  it("🔴 지점 없는 최고관리자는 지점 칸이 빈 시험지로 올린다 — 막지 않는다", () => {
    expect(examAnalysisUploadTarget(account("superAdmin"))).toEqual({
      branchId: null,
    });
    expect(examAnalysisCanUpload(account("superAdmin"))).toBe(true);
  });

  it("🔴 지점 없는 일반 계정은 지금처럼 못 올린다", () => {
    const loose = { ...account("teacher"), branchId: null };
    expect(examAnalysisUploadTarget(loose)).toBeNull();
    expect(examAnalysisCanUpload(loose)).toBe(false);
  });

  it("보이는 범위는 그대로 — 최고관리자 전부 · 지점 사람 자기 지점 · 지점 없는 일반 계정 없음", () => {
    expect(examPaperScopeOf(account("superAdmin"))).toEqual({});
    expect(examPaperScopeOf(account("teacher"))).toEqual({ branchId: BRANCH });
    expect(
      examPaperScopeOf({ ...account("teacher"), branchId: null }),
    ).toBeNull();
  });

  it("«지점 없음»의 글자 열쇠 — 지점 id(uuid)와 겹치지 않고 오간다", () => {
    expect(EXAM_NO_BRANCH_KEY).toBe("none");
    expect(examBranchKeyOf(null)).toBe("none");
    expect(examBranchKeyOf(BRANCH)).toBe(BRANCH);
    expect(examBranchIdOfKey("none")).toBeNull();
    expect(examBranchIdOfKey(BRANCH)).toBe(BRANCH);
    expect(EXAM_NO_BRANCH_LABEL).toBe("지점 없음");
  });
});

describe("열기 전 미리 쓰는 계정(원장님 2026-12-13)", () => {
  const previewId = EXAM_ANALYSIS_PREVIEW_ACCOUNT_IDS[0];
  it("명단의 계정은 최고관리자가 아니어도 메뉴 · API 가 열린다", () => {
    const owner = { ...account("owner"), id: previewId };
    expect(examAnalysisAllowed(owner)).toBe(true);
    expect(
      accountRouteAllowed(owner, "POST", "/api/exam-analysis/p1/analyze"),
    ).toBe(true);
    expect(
      workspacePreviewMenusUnavailable({ id: previewId, isSuperAdmin: false }),
    ).toEqual([]);
  });
  it("명단 밖 계정 · 승인 전 · 메뉴를 끈 경우는 그대로 닫힌다", () => {
    expect(examAnalysisAllowed({ ...account("owner"), id: "other" })).toBe(
      false,
    );
    expect(
      examAnalysisAllowed({
        ...account("owner"),
        id: previewId,
        approvalStatus: "pending",
      }),
    ).toBe(false);
    const off = ALL_WORKSPACE_MENUS.filter((m) => m !== "examAnalysis");
    expect(
      examAnalysisAllowed({ ...account("owner", off), id: previewId }),
    ).toBe(false);
  });
});

describe("열기 전 미리 쓰는 지점(원장님 2026-12-13 «침산 선생님 전부»)", () => {
  const previewBranch = EXAM_ANALYSIS_PREVIEW_BRANCH_IDS[0];
  it("그 지점 선생님은 명단에 없어도 메뉴 · API 가 열린다", () => {
    const teacher = {
      ...account("teacher"),
      id: "teacher-x",
      branchId: previewBranch,
    };
    expect(examAnalysisAllowed(teacher)).toBe(true);
    expect(
      accountRouteAllowed(teacher, "GET", "/api/exam-analysis/papers"),
    ).toBe(true);
    expect(
      workspacePreviewMenusUnavailable({
        id: "teacher-x",
        branchId: previewBranch,
        isSuperAdmin: false,
      }),
    ).toEqual([]);
  });
  it("다른 지점 · 지점 없음 · 개인 메뉴에서 끈 선생님은 닫힌다", () => {
    expect(
      examAnalysisAllowed({
        ...account("teacher"),
        id: "t",
        branchId: "other-branch",
      }),
    ).toBe(false);
    expect(
      examAnalysisAllowed({ ...account("teacher"), id: "t", branchId: null }),
    ).toBe(false);
    expect(
      workspacePreviewMenusUnavailable({ id: "t", branchId: "other-branch" }),
    ).toEqual(["examAnalysis"]);
    const off = ALL_WORKSPACE_MENUS.filter((m) => m !== "examAnalysis");
    expect(
      examAnalysisAllowed({
        ...account("teacher", off),
        id: "t",
        branchId: previewBranch,
      }),
    ).toBe(false);
  });
});
