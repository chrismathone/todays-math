/**
 * 새로고침에 수학이 비치지 않게 — 그리기 전에 주소 `#english…` 를 읽어 문서 맨 위에 영어 표지를 다는 스크립트
 * (원장님 2026-12-08 «새로고침 눌렀더니 잠깐 수학이 보였다가 오늘 영어로»).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { ENGLISH_VIEWS } from "@/components/english/views";
import {
  ENGLISH_WORKSPACE_HASH,
  WORKSPACE_PRODUCT_ATTRIBUTE,
  WORKSPACE_PRODUCT_BOOT_SCRIPT,
} from "@/components/unified/workspaceProductBoot";
import { WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";

const runBoot = (hash: string) => {
  window.location.hash = hash;
  // 페이지에 싣는 글자 그대로 돌린다
  new Function(WORKSPACE_PRODUCT_BOOT_SCRIPT)();
  return document.documentElement.getAttribute(WORKSPACE_PRODUCT_ATTRIBUTE);
};

afterEach(() => {
  document.documentElement.removeAttribute(WORKSPACE_PRODUCT_ATTRIBUTE);
  window.location.hash = "";
});

describe("작업실 제품 표지 — 그리기 전 스크립트", () => {
  it("영어 주소면 문서 맨 위에 영어 표지를 단다", () => {
    expect(runBoot("#english-studio")).toBe("english");
    document.documentElement.removeAttribute(WORKSPACE_PRODUCT_ATTRIBUTE);
    expect(runBoot("#english")).toBe("english");
  });

  it("수학 주소 · 빈 주소 · 영어로 시작만 비슷한 주소에는 달지 않는다", () => {
    expect(runBoot("")).toBeNull();
    expect(runBoot("#studio")).toBeNull();
    expect(runBoot("#englishy")).toBeNull();
  });

  it("영어 뷰는 전부 잡고 수학 메뉴는 하나도 안 잡는다", () => {
    const english = [
      ...ENGLISH_VIEWS,
      ...WORKSPACE_MENUS.filter(
        (menu) => "product" in menu && menu.product === "english",
      ).map((menu) => menu.id),
    ];
    for (const view of english)
      expect(ENGLISH_WORKSPACE_HASH.test(`#${view}`), view).toBe(true);
    const math = WORKSPACE_MENUS.filter(
      (menu) => !("product" in menu && menu.product === "english"),
    ).map((menu) => menu.id);
    expect(math.length).toBeGreaterThan(5);
    for (const view of math)
      expect(ENGLISH_WORKSPACE_HASH.test(`#${view}`), view).toBe(false);
  });

  it("작업실 페이지가 작업실보다 먼저 스크립트를 싣는다", () => {
    const page = readFileSync(
      join(__dirname, "../../components/unified/WorkspacePage.tsx"),
      "utf8",
    );
    const script = page.indexOf("WORKSPACE_PRODUCT_BOOT_SCRIPT }}");
    expect(script).toBeGreaterThan(0);
    expect(script).toBeLessThan(page.indexOf("<UnifiedWorkspace"));
  });
});
