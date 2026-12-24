// @vitest-environment node
/**
 * 지문 과제 — 운영 연결(`runtime.server.ts`)이 알려 주는 반 · 학생의 지점. 과제의 지점은 이 값이 정한다(만든 사람의 지점이 아니다).
 * 그리고 세트의 원문 연결 · 트랜잭션의 격리 수준 · 취소 신호의 이음.
 * 트랜잭션 안의 재확인은 `classAccess.ts` 의 판정을 옮겨 적은 것이라, 진짜 판정과 경우마다 견준다.
 * 나머지 권한 헬퍼는 저마다의 시험이 본다 — 여기서는 «반은 `Class.branchId`, 학생은 `Student.branchId`»만 잰다.
 */
import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const world = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const state = {
    user: {} as Row,
    managed: null as Row | null,
    memberships: [] as Row[],
  };
  const client = () => ({
    user: { findUnique: vi.fn(async () => state.user) },
    eywaManagedAccount: { findUnique: vi.fn(async () => state.managed) },
    classMembership: { findMany: vi.fn(async () => state.memberships) },
    class: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
    student: { findMany: vi.fn() },
    englishQuestionSet: { findMany: vi.fn() },
    $queryRawUnsafe: vi.fn(async () => []),
  });
  const db = client();
  return { state, db, tx: client(), transaction: vi.fn() };
});
vi.mock("@/lib/db", () => ({
  db: { ...world.db, $transaction: world.transaction },
}));

import {
  readingDatabase,
  readingHttpDeps,
} from "@/lib/english/reading/runtime.server";
import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import {
  studentsInClassScopeWhere,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { wakeEywaBranchResults } from "@/lib/eywa/resultsWake";

const { state, db, tx, transaction } = world;
const spies = (client: object) =>
  Object.values(client).flatMap((part) =>
    typeof part === "function" ? [part] : Object.values(part as object),
  ) as ReturnType<typeof vi.fn>[];

const USER = {
  id: "root",
  role: "director",
  authSource: "local",
  isAdmin: true,
  isSuperAdmin: true,
  approvalStatus: "approved",
  branchId: "creator-branch",
  branchRole: null,
  deletedAt: null,
  suspendedAt: null,
  manualSuspendedAt: null,
  disabledMenus: [],
  branch: { disabledMenus: [], ownerDisabledMenus: [], menuRevision: 1 },
};

beforeEach(() => {
  state.user = USER;
  state.managed = null;
  state.memberships = [];
  for (const spy of [...spies(db), ...spies(tx)]) spy.mockClear();
  for (const { class: cls, student, englishQuestionSet } of [db, tx]) {
    cls.findMany.mockReset().mockResolvedValue([]);
    cls.findFirst.mockReset().mockResolvedValue(null);
    cls.findUnique.mockReset().mockResolvedValue(null);
    student.findMany.mockReset().mockResolvedValue([]);
    englishQuestionSet.findMany.mockReset().mockResolvedValue([]);
  }
  transaction
    .mockReset()
    .mockImplementation(async (run: (client: typeof tx) => unknown) => run(tx));
});

describe("지문 과제 — 운영 연결의 지점", () => {
  it("고른 반과 받는 학생의 지점을 겹침 없이 준다 — 만든 사람의 지점은 섞지 않는다", async () => {
    db.class.findMany.mockResolvedValue([{ branchId: "a" }, { branchId: "a" }]);
    db.student.findMany.mockResolvedValue([
      { branchId: "a" },
      { branchId: "b" },
      { branchId: null },
    ]);
    const access = await readingHttpDeps.teacher("root");
    expect(
      await access.branches({ classIds: ["c1", "c2"], studentIds: ["s1"] }),
    ).toEqual(["a", "b", null]);
    expect(db.class.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["c1", "c2"] } },
      select: { branchId: true },
      distinct: ["branchId"],
    });
    expect(db.student.findMany).toHaveBeenCalledWith({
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
    db.englishQuestionSet.findMany.mockResolvedValue([
      { ...row, passageUse: { passageId: origin } },
      { ...row, id: uuid(502), passageUse: null },
    ]);
    const access = await readingHttpDeps.teacher("root");
    expect(await access.sets([row.id, uuid(502)])).toEqual([
      { ...row, passageId: origin },
      { ...row, id: uuid(502), passageId: null },
    ]);
    expect(db.englishQuestionSet.findMany).toHaveBeenCalledWith(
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

  it("판정 제안은 서버 환경 변수가 여닫는다 — 꺼져 있으면 DB 에 묻기 전에 없는 것이다", async () => {
    const access = await readingHttpDeps.teacher("root");
    const suggest = () =>
      readingHttpDeps.service.suggest(access, uuid(1), uuid(2));
    db.$queryRawUnsafe.mockClear();
    vi.stubEnv("ENGLISH_READING_SUGGESTION", undefined);
    await expect(suggest()).rejects.toMatchObject({ status: 404 });
    expect(db.$queryRawUnsafe).not.toHaveBeenCalled();
    vi.stubEnv("ENGLISH_READING_SUGGESTION", "on");
    vi.stubEnv(
      "ENGLISH_READING_SUGGESTION_TOKEN_USD",
      `${CLAUDE_DEFAULT_MODEL}:1:1`,
    );
    vi.stubEnv("ANTHROPIC_API_KEY", "key");
    // 변수가 갖춰져도 화면의 스위치가 꺼져 있으면(줄이 없다) 부르지 않는다
    await expect(suggest()).rejects.toMatchObject({ code: "SUGGESTION_OFF" });
    // 둘 다 켜지면 과제부터 찾는다(여기서는 없는 과제다)
    db.$queryRawUnsafe.mockResolvedValueOnce([{ enabled: true }] as never);
    await expect(suggest()).rejects.toMatchObject({ status: 404 });
    expect(db.$queryRawUnsafe).toHaveBeenCalledTimes(3);
    vi.unstubAllEnvs();
  });
});

describe("지문 과제 — 과제를 넣는 트랜잭션 안의 재확인", () => {
  const BRANCH = "creator-branch";
  const TEACHER = {
    ...USER,
    id: "teacher",
    isAdmin: false,
    isSuperAdmin: false,
    branchRole: "teacher",
  };
  const later = new Date(Date.now() + 3_600_000);
  const past = new Date(Date.now() - 1_000);
  const MANAGED = {
    bindingId: "binding",
    branchRoleOverride: null,
    status: "confirmed",
    currentUserId: "teacher",
    sourceUserId: "source",
    blockReasons: [],
    leaseExpiresAt: later,
    sourceEpoch: "epoch",
    tenantRevocationGeneration: BigInt(1),
    classListRevision: BigInt(1),
    binding: {
      id: "binding",
      targetBranchId: BRANCH,
      retiredAt: null,
      mode: "active",
      enabled: true,
      healthy: true,
      leaseExpiresAt: later,
      sourceEpoch: "epoch",
      tenantRevocationGeneration: BigInt(1),
    },
  };
  /** 관리형 교사의 반 — `n` 번 반의 원천 권한과 배정. 하나씩 어긋나게 해 어느 조건이 빠져도 드러나게 한다 */
  const taught = (
    n: number,
    patch: { grant?: object; member?: object; cls?: object } = {},
  ) => ({
    grant: {
      id: uuid(700 + n),
      permissionRevision: "3",
      capabilities: ["class:read", "test:write"],
      validUntil: null,
      ...patch.grant,
    },
    member: {
      classId: `c${n}`,
      role: "homeroom",
      startsOn: null,
      endsOn: null,
      revokedAt: null,
      capabilities: ["class:read", "test:write"],
      class: {
        id: `c${n}`,
        eywaBindingId: "binding",
        eywaClassId: uuid(700 + n),
        branchId: BRANCH,
        active: true,
        closedAt: null,
        permissionRevision: BigInt(3),
        ...patch.cls,
      },
      ...patch.member,
    },
  });
  const CLASSES = [
    taught(1),
    taught(2, { cls: { closedAt: later } }),
    taught(3, { cls: { closedAt: past } }),
    taught(4, { cls: { active: false } }),
    taught(5, { cls: { branchId: "other" } }),
    taught(6, { cls: { eywaBindingId: "other" } }),
    taught(7, { cls: { permissionRevision: BigInt(4) } }),
    taught(8, { member: { role: "delegate" } }),
    taught(9, { member: { capabilities: ["class:read"] } }),
    taught(10, { member: { endsOn: new Date("2020-01-01") } }),
    taught(11, { grant: { capabilities: ["class:read"] } }),
    taught(12, { grant: { validUntil: "2020-01-01T00:00:00.000Z" } }),
  ];
  const managed = (patch: object = {}, binding: object = {}) => {
    state.managed = {
      ...MANAGED,
      user: state.user,
      sourceClasses: CLASSES.map(({ grant }) => grant),
      ...patch,
      binding: { ...MANAGED.binding, ...binding },
    };
    state.memberships = CLASSES.map(({ member }) => member);
  };
  const NONE = { id: { in: [] } };
  const own = (branchId: string | null) => ({
    eywaBindingId: null,
    userId: "teacher",
    OR: [{ branchId: null }, ...(branchId ? [{ branchId }] : [])],
  });

  const CASES: [string, () => void, Prisma.ClassWhereInput][] = [
    ["서비스 관리자", () => {}, {}],
    [
      "지점 관리자",
      () => (state.user = { ...USER, isSuperAdmin: false }),
      { branchId: BRANCH },
    ],
    ["지점 교사", () => (state.user = TEACHER), own(BRANCH)],
    [
      "지점이 없는 교사",
      () => (state.user = { ...TEACHER, branchId: null, branchRole: null }),
      own(null),
    ],
    [
      "에이와 계정인데 이어진 줄이 없다",
      () => (state.user = { ...TEACHER, authSource: "eywa" }),
      NONE,
    ],
    [
      "관리형 교사 — 지금 배정과 원천 권한이 다 맞는 반과 제 이름의 묶이지 않은 반만",
      () => {
        state.user = TEACHER;
        managed();
      },
      {
        OR: [
          { id: { in: ["c1", "c2"] } },
          { userId: "teacher", branchId: BRANCH, eywaBindingId: null },
        ],
      },
    ],
    [
      "관리형 지점 관리자",
      () => {
        state.user = { ...TEACHER, isAdmin: true, branchRole: "manager" };
        managed({ branchRoleOverride: "manager" });
      },
      { branchId: BRANCH },
    ],
    [
      "관리형 — 막힌 까닭이 있다",
      () => {
        state.user = TEACHER;
        managed({ blockReasons: ["staff_ineligible"] });
      },
      NONE,
    ],
    [
      "관리형 — 원천의 반 목록을 못 읽는다",
      () => {
        state.user = TEACHER;
        managed({ sourceClasses: [{}] });
      },
      NONE,
    ],
    [
      "관리형 — 임대가 지났다",
      () => {
        state.user = TEACHER;
        managed({ leaseExpiresAt: past });
      },
      NONE,
    ],
    [
      "관리형 — 지점의 연결이 꺼졌다",
      () => {
        state.user = TEACHER;
        managed({}, { enabled: false });
      },
      NONE,
    ],
  ];

  it.each(CASES)(
    "%s — 트랜잭션 안의 판정이 `accessibleClassesWhere` 와 같고, 다른 연결을 빌리지 않는다",
    async (_name, arrange, scope) => {
      arrange();
      const access = await readingHttpDeps.teacher(state.user.id as string);
      const where = {
        AND: [
          { id: { in: ["s1"] } },
          studentsInClassScopeWhere(scope, "test:write"),
        ],
      };
      await access.students(["s1"]);
      expect(db.student.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ where }),
      );

      const asked = db.classMembership.findMany.mock.calls;
      for (const spy of spies(db)) spy.mockClear();
      tx.class.findFirst.mockResolvedValue({ id: "c1" });
      tx.student.findMany.mockResolvedValue([{ id: "s1", name: "김하나" }]);
      await readingDatabase.transaction(async (sql) => {
        expect(await access.students(["s1"], sql)).toEqual([
          { id: "s1", name: "김하나" },
        ]);
        expect(await access.classStudentIds("c1", sql)).toEqual(["s1"]);
      });
      expect(
        tx.student.findMany.mock.calls.map(([call]) => call.where),
      ).toEqual([where, studentsInClassWhere("c1", false)]);
      expect(tx.class.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { AND: [{ id: "c1" }, scope] } }),
      );
      expect(tx.classMembership.findMany.mock.calls).toEqual(asked);
      for (const spy of spies(db)) expect(spy).not.toHaveBeenCalled();
      // 권한은 트랜잭션마다 한 번만 읽는다
      expect(tx.user.findUnique).toHaveBeenCalledTimes(1);
    },
  );

  it("걸 수 없는 반은 null 이고 명단을 읽지 않는다 — 다음 트랜잭션은 권한을 새로 읽는다", async () => {
    state.user = TEACHER;
    const access = await readingHttpDeps.teacher("teacher");
    const again = () =>
      readingDatabase.transaction((sql) => access.classStudentIds("c1", sql));
    expect(await again()).toBeNull();
    expect(tx.student.findMany).not.toHaveBeenCalled();
    expect(await again()).toBeNull();
    expect(tx.user.findUnique).toHaveBeenCalledTimes(2);
  });

  it("그사이 정지된 계정 · 메뉴가 꺼진 계정은 403 이다", async () => {
    const access = await readingHttpDeps.teacher("root");
    for (const patch of [
      { suspendedAt: new Date() },
      { isSuperAdmin: false, disabledMenus: ["english-library"] },
    ]) {
      state.user = { ...USER, ...patch };
      await expect(
        readingDatabase.transaction((sql) => access.students(["s1"], sql)),
      ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
    }
    expect(tx.student.findMany).not.toHaveBeenCalled();
  });

  it("이 모듈이 연 트랜잭션이 아니면 전역 연결로 물러나지 않고 던진다", async () => {
    const access = await readingHttpDeps.teacher("root");
    for (const spy of spies(db)) spy.mockClear();
    const stranger = { query: async () => [] };
    await expect(access.students(["s1"], stranger)).rejects.toThrow("트랜잭션");
    await expect(access.classStudentIds("c1", stranger)).rejects.toThrow(
      "트랜잭션",
    );
    for (const spy of spies(db)) expect(spy).not.toHaveBeenCalled();
  });

  it("트랜잭션 전의 확인은 트랜잭션을 쥐지 않는다 — 그 안의 권한 판정이 연결을 하나 더 쓴다", async () => {
    const access = await readingHttpDeps.teacher("root");
    db.class.findUnique.mockResolvedValue({ id: "c1", eywaBindingId: null });
    db.student.findMany.mockResolvedValue([{ id: "s1" }]);
    expect(await access.classStudentIds("c1")).toEqual(["s1"]);
    db.class.findUnique.mockResolvedValue(null);
    expect(await access.classStudentIds("c1")).toBeNull();
    expect(transaction).not.toHaveBeenCalled();
  });
});
