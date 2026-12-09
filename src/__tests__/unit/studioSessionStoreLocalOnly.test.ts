import { describe, expect, it, vi } from "vitest";

/**
 * 오늘 영어 «문제 추출»(2026-12-07)은 계정 저장소로 보내지 않는다 — 계정의 «추출한 자료»는 수학의 내 시험지에 선다.
 * 영어 저장 자리가 생기기 전까지 이 브라우저(IndexedDB)에만, 수학과 다른 이름의 저장소에 둔다.
 */
const constructed = vi.hoisted(() => ({ private: [] as unknown[][] }));
vi.mock("@/components/unified/privateStudioSessionStore", () => ({
  PrivateStudioSessionStore: class {
    constructor(...args: unknown[]) {
      constructed.private.push(args);
    }
  },
}));

import { StudioSessionStore } from "@/components/unified/studioSessionStore";

describe("StudioSessionStore localOnly", () => {
  it("범위가 있어도 계정 저장소를 만들지 않는다", async () => {
    const store = new StudioSessionStore("english-extract:owner-a", undefined, {
      autoResume: false,
      localOnly: true,
    });
    expect(constructed.private).toEqual([]);
    expect(store.documentId).toBeUndefined();
    expect(store.visibility).toBe("private");
    // 고른 작업이 없고 이어 하지 않으면 저장소를 열지도 않는다(이 브라우저 저장소의 규칙 그대로)
    await expect(store.load()).resolves.toBeNull();
  });

  it("수학은 그대로 — 범위가 있으면 계정 저장소", () => {
    new StudioSessionStore("owner-a", "doc-1", { autoResume: false });
    expect(constructed.private).toHaveLength(1);
    expect(constructed.private[0].slice(0, 2)).toEqual(["owner-a", "doc-1"]);
  });
});
