// @vitest-environment node
/**
 * 지문 과제 — 운영 연결(`runtime.server.ts`)이 알려 주는 반 · 학생의 지점. 과제의 지점은 이 값이 정한다(만든 사람의 지점이 아니다).
 * 그리고 세트의 원문 연결 · 트랜잭션의 격리 수준 · 취소 신호의 이음.
 * 나머지 권한 헬퍼는 저마다의 시험이 본다 — 여기서는 «반은 `Class.branchId`, 학생은 `Student.branchId`»만 잰다.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const findMany = vi.hoisted(() => ({
  class: vi.fn(),
  student: vi.fn(),
  set: vi.fn(),
}));
const transaction = vi.hoisted(() => vi.fn());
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
    englishQuestionSet: { findMany: findMany.set },
    $transaction: transaction,
  },
}));

import {
  readingDatabase,
  readingHttpDeps,
} from "@/lib/english/reading/runtime.server";
import { wakeEywaBranchResults } from "@/lib/eywa/resultsWake";

beforeEach(() => {
  transaction.mockReset().mockResolvedValue(null);
  findMany.set.mockReset().mockResolvedValue([]);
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

describe("지문 과제 — 운영 연결의 세트 · 트랜잭션 · 신호", () => {
  it("세트가 이어진 지문은행 원문을 같이 준다 — 연결이 없으면 null", async () => {
    const { passageId: _none, ...row } = readingSourceSet(1);
    void _none;
    const origin = uuid(601);
    findMany.set.mockResolvedValue([
      { ...row, passageUse: { passageId: origin } },
      { ...row, id: uuid(502), passageUse: null },
    ]);
    const access = await readingHttpDeps.teacher("root");
    expect(await access.sets([row.id, uuid(502)])).toEqual([
      { ...row, passageId: origin },
      { ...row, id: uuid(502), passageId: null },
    ]);
    expect(findMany.set).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          passageUse: { select: { passageId: true } },
        }),
      }),
    );
  });

  it("쓰는 트랜잭션은 Read Committed 를 적어 연다 — 기다린 뒤 다시 읽는 잠금이 이 수준을 전제한다", async () => {
    await readingDatabase.transaction(async () => null);
    expect(transaction).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ isolationLevel: "ReadCommitted" }),
    );
  });

  it("취소의 신호는 지점의 연결로 이어진다", () => {
    expect(readingHttpDeps.cancelled).toBe(wakeEywaBranchResults);
  });
});
