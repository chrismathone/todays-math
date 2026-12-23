// @vitest-environment node
/**
 * 지문 과제 — 운영 연결(`runtime.server.ts`)이 알려 주는 반 · 학생의 지점. 과제의 지점은 이 값이 정한다(만든 사람의 지점이 아니다).
 * 나머지 권한 헬퍼는 저마다의 시험이 본다 — 여기서는 «반은 `Class.branchId`, 학생은 `Student.branchId`»만 잰다.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => ({
  class: vi.fn(),
  student: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: async () => ({
        id: "root",
        role: "director",
        isAdmin: true,
        isSuperAdmin: true,
        approvalStatus: "approved",
        branchId: "creator-branch",
        disabledMenus: [],
        branch: { disabledMenus: [], ownerDisabledMenus: [], menuRevision: 1 },
      }),
    },
    class: { findMany: findMany.class },
    student: { findMany: findMany.student },
  },
}));

import { readingHttpDeps } from "@/lib/english/reading/runtime.server";

beforeEach(() => {
  findMany.class.mockReset().mockResolvedValue([]);
  findMany.student.mockReset().mockResolvedValue([]);
});

describe("지문 과제 — 운영 연결의 지점", () => {
  it("고른 반과 받는 학생의 지점을 겹침 없이 준다 — 만든 사람의 지점은 섞지 않는다", async () => {
    findMany.class.mockResolvedValue([{ branchId: "a" }, { branchId: "a" }]);
    findMany.student.mockResolvedValue([
      { branchId: "a" },
      { branchId: "b" },
      { branchId: null },
    ]);
    const access = await readingHttpDeps.teacher("root");
    expect(
      await access.branches({ classIds: ["c1", "c2"], studentIds: ["s1"] }),
    ).toEqual(["a", "b", null]);
    expect(findMany.class).toHaveBeenCalledWith({
      where: { id: { in: ["c1", "c2"] } },
      select: { branchId: true },
      distinct: ["branchId"],
    });
    expect(findMany.student).toHaveBeenCalledWith({
      where: { id: { in: ["s1"] } },
      select: { branchId: true },
      distinct: ["branchId"],
    });
  });
});
