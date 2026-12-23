import { describe, expect, it } from "vitest";
import {
  ENGLISH_EXTRACT_EARLY_ACCOUNTS,
  ENGLISH_EXTRACT_OPEN,
  englishExtractOpenFor,
  englishExtractUsable,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { privateDocumentKinds } from "@/lib/privateWorkspace";

/** 영어 «문제 추출»을 모두에게 열기 전에 먼저 쓰는 계정(원장님 2026-12-23) */
const early: AccountAccess = {
  id: ENGLISH_EXTRACT_EARLY_ACCOUNTS[0]!,
  name: "먼저 쓰는 계정",
  email: "early@example.test",
  role: "director",
  isAdmin: false,
  isSuperAdmin: false,
  branchId: null,
  branchRole: null,
  approvalStatus: "approved",
  menus: ["english-school", "english-library", "english-maker"],
};
const other = { ...early, id: "11111111-1111-4111-8111-111111111111" };
const PATH = "/api/english/extract/page";

describe("영어 «문제 추출»을 먼저 쓰는 계정", () => {
  it("모두에게는 아직 닫혀 있고, 목록의 계정에만 열린다", () => {
    expect(ENGLISH_EXTRACT_OPEN).toBe(false);
    expect(englishExtractOpenFor(early)).toBe(true);
    expect(englishExtractOpenFor(other)).toBe(false);
    expect(englishExtractOpenFor({ id: null })).toBe(false);
  });

  it("서버 관문과 저장 권한도 같은 판정을 쓴다", () => {
    expect(accountRouteAllowed(early, "POST", PATH)).toBe(true);
    expect(accountRouteAllowed(other, "POST", PATH)).toBe(false);
    expect(englishExtractUsable(early)).toBe(true);
    expect(englishExtractUsable(other)).toBe(false);
  });

  it("수학 메뉴 없이 쓴다 — 추출이 쓰는 공용 길만 열리고 수학은 닫혀 있다", () => {
    for (const [method, path] of [
      ["GET", "/api/studio/pdf-worker"],
      ["GET", "/api/studio/ai"],
      ["PUT", "/api/library/assets/a"],
      ["PUT", "/api/library/documents/a"],
    ] as const) {
      expect(accountRouteAllowed(early, method, path), path).toBe(true);
    }
    for (const path of [
      "/api/studio/problems",
      "/api/studio/demo",
      "/api/problems",
      "/api/units",
      "/api/tests",
      "/api/arithmetic/catalog",
      "/api/textbook",
      "/api/concept",
    ])
      expect(accountRouteAllowed(early, "GET", path), path).toBe(false);
    expect(privateDocumentKinds(early)).toEqual([]);
    expect(accountRouteAllowed(other, "GET", "/api/studio/ai")).toBe(false);
    expect(accountRouteAllowed(other, "PUT", "/api/library/assets/a")).toBe(
      false,
    );
  });

  it("목록에 있어도 영어 메뉴가 하나도 없으면 닫힌다", () => {
    const off: AccountAccess = { ...early, menus: ["teaching"] };
    expect(accountRouteAllowed(off, "POST", PATH)).toBe(false);
    expect(englishExtractUsable(off)).toBe(false);
  });
});
