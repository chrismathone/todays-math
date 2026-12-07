/**
 * 메뉴를 코드에 더하면 DB 의 CHECK 도 같이 넓혀야 한다 — `user.disabled_menus` 는
 * `user_disabled_menus_valid`(«꺼 둔 메뉴»는 이 목록 안)로 막혀 있다.
 *
 * 2026-10-01 원장님 «선생님 승인이 안 됨»: «오늘의 개념»(D-124) · «오늘의 기억 · SRS» · «오늘의 영어»(D-148) ·
 * «개념 백지»(D-150)를 코드에만 더하고 CHECK 는 9월 14일 여섯 개 그대로였다. 새 메뉴를 하나라도 끄고 저장하면
 * 23514 로 500 — 승인 · 메뉴 저장이 전부 실패했고, 운영에 메뉴를 꺼 둔 계정이 0 이었다(끄는 저장이 다 실패해서).
 * 마이그레이션 파일들에서 이 제약의 마지막 정의를 읽어 코드의 메뉴 목록과 같은지 본다.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  ALL_WORKSPACE_MENUS,
  workspaceMenuSchema,
  normalizeWorkspaceMenus,
} from "@/contracts/accountAccess.contract";

const MIGRATIONS = path.join(process.cwd(), "prisma", "migrations");

/**
 * DB 먼저 · 코드 나중 — CHECK 에는 이미 넓혀 두었지만 코드의 메뉴에는 아직 없는 값.
 * CHECK 가 코드보다 **넓은** 것은 안전하다(위 사고는 좁아서 났다). 그래도 목록으로 적어 두어
 * 같음 비교를 그대로 지킨다.
 * - «기출분석»(examAnalysis)은 2026-12-07 코드 메뉴에 들어와 여기서 뺐다(CHECK 는
 *   `20261204120000_mathlab_exam_analysis` 로 공유 DB 에 먼저 적용). 모든 계정에 켜지지 않게
 *   `EXAM_ANALYSIS_OPEN = false` 가 최고관리자 밖에는 막는다(`examAnalysisGate.test.ts`).
 */
const DB_FIRST_PENDING = [] as const;

/** 마이그레이션을 이름 차례로 읽어 `user_disabled_menus_valid` 의 마지막 ADD CONSTRAINT 목록을 꺼낸다. */
function lastMenuCheck(): string[] | null {
  let last: string[] | null = null;
  for (const dir of readdirSync(MIGRATIONS).sort()) {
    let sql: string;
    try {
      sql = readFileSync(path.join(MIGRATIONS, dir, "migration.sql"), "utf8");
    } catch {
      continue;
    }
    const re =
      /ADD CONSTRAINT "user_disabled_menus_valid"\s+CHECK\s*\(\s*"disabled_menus"\s*<@\s*ARRAY\[([^\]]*)\]/g;
    for (const m of sql.matchAll(re))
      last = [...m[1]!.matchAll(/'([^']+)'/g)].map((x) => x[1]!);
  }
  return last;
}

describe("메뉴 목록 ↔ DB CHECK(user_disabled_menus_valid)", () => {
  it("마지막 CHECK 는 모든 메뉴와 이전 영어 차단 값을 보존한다", () => {
    const check = lastMenuCheck();
    expect(check).not.toBeNull();
    expect([...check!].sort()).toEqual(
      [...workspaceMenuSchema.options, ...DB_FIRST_PENDING].sort(),
    );
  });

  it("DB 먼저 넣어 둔 값은 아직 코드 메뉴에 없다(더했으면 DB_FIRST_PENDING 에서 뺀다)", () => {
    for (const menu of DB_FIRST_PENDING) {
      expect(workspaceMenuSchema.options as readonly string[]).not.toContain(
        menu,
      );
    }
  });

  it("코드의 메뉴 배열과 enum 이 같다(두 곳을 같이 고친다)", () => {
    expect(normalizeWorkspaceMenus(workspaceMenuSchema.options).sort()).toEqual(
      [...ALL_WORKSPACE_MENUS].sort(),
    );
  });

  it("호환 입력 english 외에는 메뉴 배열과 enum 이 같다", () => {
    expect(workspaceMenuSchema.options).toContain("english");
    expect(
      workspaceMenuSchema.options.filter((menu) => menu !== "english").sort(),
    ).toEqual([...ALL_WORKSPACE_MENUS].sort());
  });
});
