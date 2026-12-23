import { describe, expect, it } from "vitest";
import {
  ENGLISH_EXTRACT_EARLY_ACCOUNTS,
  ENGLISH_EXTRACT_OPEN,
  englishExtractOpenFor,
  englishExtractUsable,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";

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
  menus: ["studio", "english-school", "english-library", "english-maker"],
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

  it("목록에 있어도 «문제 추출» 메뉴가 꺼져 있으면 닫힌다", () => {
    const off: AccountAccess = { ...early, menus: ["english-library"] };
    expect(accountRouteAllowed(off, "POST", PATH)).toBe(false);
    expect(englishExtractUsable(off)).toBe(false);
  });
});
