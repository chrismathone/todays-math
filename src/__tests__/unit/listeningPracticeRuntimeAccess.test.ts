// @vitest-environment node
/**
 * 듣기평가 연습 — **운영 권한 배선**(`runtime.server.ts` 의 `prismaPracticeAccess`)을 진짜로 부른다(검토 1-3).
 *
 * 서비스 시험의 권한은 손으로 쓴 가짜라, «남의 반 · 다른 지점 학생은 404»가 가짜의 404 를 재고 있었다(변이 M31 ~ M33
 * 이 살아남음 — 교훈 2026-10-20 «라우트 시험은 관문을 건너뛰었다»와 같은 모양). 여기서는 운영 배선 그대로:
 *  - 교사 판정은 기존 듣기의 `teacher()` · 반 쓰기는 `assertClassWrite(…, "test:write")` · 학생은 `accessibleStudentsWhere`
 *  - Prisma 는 관계 조건을 실제로 평가하는 대역(`managedRelationDb`) · 연습 표는 초안 SQL 을 적용한 PGlite
 *  - 지점 둘(A · B) · 원장 · 지점 관리자 · 강사 둘 · 다른 지점 강사 · 위임 교사(관리 반을 읽기만)
 */
import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { managedRelationDb } from "../helpers/managedRelationDb";
import {
  practicePglite,
  rejects,
  SET,
  studentSession,
  uuid,
} from "../helpers/listeningPracticeFixture";

const state = vi.hoisted(() => ({ db: {} as object }));
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_t, k) => Reflect.get(state.db, k) }),
}));
vi.mock("@/lib/auth", () => ({ auth: () => Promise.resolve(null) }));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  getManagedClassGrants: vi.fn(),
  refreshManagedBinding: vi.fn(),
}));

import {
  requireOwnedStudent,
  requireOwnedStudentInClass,
} from "@/lib/ownership";
import { accessibleTestsWhere } from "@/lib/classAccess";
import { teacher as listeningTeacher } from "@/lib/english/listening/runtime/database";
import { db as prisma } from "@/lib/db";
import {
  listAssignments,
  listClasses,
} from "@/lib/english/listening/runtime/assignments";
import { getManagedClassGrants } from "@/lib/eywa/managedAccounts";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import { prismaPracticeAccess } from "@/lib/english/listening/practice/runtime.server";
import { createPracticeService } from "@/lib/english/listening/practice/service";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";

const BA = uuid(301);
const BB = uuid(302);
const OWNER_A = uuid(311);
const MANAGER_A = uuid(312);
const TEACHER_A1 = uuid(313);
const TEACHER_A2 = uuid(314);
const TEACHER_B1 = uuid(315);
const DELEGATE_A = uuid(316);
// 가람 지점에 묶인 최고관리자 — 모든 지점의 학생을 본다(7차 검토 S25)
const SUPER_A = uuid(317);
const C_A1 = uuid(321);
const C_A2 = uuid(322);
const C_B1 = uuid(323);
const C_M = uuid(324); // 에이와 관리 반(지점 A) — 위임 교사는 읽기만
const SA1 = uuid(331);
const SA1B = uuid(332);
const SA2 = uuid(333);
const SB1 = uuid(334);
const SM = uuid(335);
const ACCOUNT_SA1 = uuid(341);
const ACCOUNT_OFF = uuid(342);
const NAME: Record<string, string> = {
  [SA1]: "가온",
  [SA1B]: "나래",
  [SA2]: "다솜",
  [SB1]: "마루",
  [SM]: "바다",
};
const CAPS = [
  "class:read",
  "student:read",
  "test:read",
  "test:write",
  "progress:read",
  "progress:write",
];

type Row = Record<string, unknown>;
let fixture: ReturnType<typeof managedRelationDb>;
const branches: Row[] = [];

function user(
  id: string,
  branchId: string,
  branchRole: "owner" | "manager" | "teacher",
): Row {
  return {
    id,
    name: `교사 ${id.slice(-3)}`,
    email: `${id.slice(-3)}@example.test`,
    role: "teacher",
    branchId,
    branchRole,
    // 운영 세션의 규칙과 같게 — 원장 · 지점 관리자만 지점 운영 권한
    isAdmin: branchRole !== "teacher",
    isSuperAdmin: false,
    approvalStatus: "approved",
    deletedAt: null,
    suspendedAt: null,
    disabledMenus: [],
  };
}
const legacyClass = (id: string, userId: string, branchId: string): Row => ({
  id,
  userId,
  branchId,
  name: `반 ${id.slice(-3)}`,
  grade: "중2",
  eywaBindingId: null,
  eywaClassId: null,
  permissionRevision: BigInt(0),
  active: true,
  closedAt: null,
});
const student = (id: string, classId: string, branchId: string): Row => ({
  id,
  classId,
  branchId,
  name: NAME[id],
  eywaBindingId: null,
  isTest: false,
  eywaWithdrawnAt: null,
  // 학생 표의 학교급 · 학년(연습 학년 — 학생 화면 갈래 2026-12-11). 가온은 «고 2», 나머지는 빈 칸
  schoolLevel: id === SA1 ? "고" : null,
  schoolGrade: id === SA1 ? 2 : null,
});

function seed() {
  fixture = managedRelationDb();
  const t = fixture.tables;
  branches.splice(
    0,
    branches.length,
    ...[BA, BB].map((id) => ({
      id,
      name: id === BA ? "가람 영어" : "나루 영어",
      disabledMenus: [],
      ownerDisabledMenus: [],
      menuRevision: 1,
    })),
  );
  t.user!.push(
    user(OWNER_A, BA, "owner"),
    user(MANAGER_A, BA, "manager"),
    user(TEACHER_A1, BA, "teacher"),
    user(TEACHER_A2, BA, "teacher"),
    user(TEACHER_B1, BB, "teacher"),
    user(DELEGATE_A, BA, "teacher"),
    { ...user(SUPER_A, BA, "owner"), isSuperAdmin: true },
  );
  t.class!.push(
    legacyClass(C_A1, TEACHER_A1, BA),
    legacyClass(C_A2, TEACHER_A2, BA),
    legacyClass(C_B1, TEACHER_B1, BB),
    {
      ...legacyClass(C_M, OWNER_A, BA),
      eywaBindingId: "binding",
      eywaClassId: "source-m",
      permissionRevision: BigInt(1),
    },
  );
  t.student!.push(
    student(SA1, C_A1, BA),
    student(SA1B, C_A1, BA),
    student(SA2, C_A2, BA),
    student(SB1, C_B1, BB),
    { ...student(SM, C_M, BA), eywaBindingId: "binding" },
  );
  t.studentEnrollment!.push({
    id: "enrollment-m",
    bindingId: "binding",
    studentId: SM,
    classId: C_M,
    startsOn: new Date("2026-01-01T00:00:00Z"),
    endsOn: null,
    endedAt: null,
    onHold: false,
    isTransferred: false,
  });
  t.classMembership!.push({
    id: "membership-m",
    bindingId: "binding",
    classId: C_M,
    userId: DELEGATE_A,
    role: "delegate",
    startsOn: null,
    endsOn: null,
    revokedAt: null,
    capabilities: [...CAPS],
  });
  t.studentAccount!.push(
    {
      id: ACCOUNT_SA1,
      studentId: SA1,
      disabledAt: null,
      mustChangePassword: false,
    },
    {
      id: ACCOUNT_OFF,
      studentId: SA1B,
      disabledAt: new Date("2026-12-01T00:00:00Z"),
      mustChangePassword: false,
    },
  );
  // 대역이 모르는 관계 둘(계정 → 지점 · 학생 계정 → 학생 → 반 → 주인)을 운영 Prisma 의 모양대로 잇는다
  const find = (table: string, id: unknown) =>
    t[table]!.find((r) => r.id === id) ?? null;
  const tx: Record<string, unknown> = {
    ...(fixture.tx as unknown as Record<string, unknown>),
    user: {
      ...(fixture.tx as unknown as { user: object }).user,
      async findUnique(args: { where: { id: string } }) {
        const row = find("user", args.where.id);
        return row
          ? {
              ...row,
              branch: branches.find((b) => b.id === row.branchId) ?? null,
            }
          : null;
      },
    },
    branch: {
      async findUnique(args: {
        where: { id: string };
        select?: Record<string, boolean>;
      }) {
        const row = branches.find((b) => b.id === args.where.id);
        if (!row) return null;
        return args.select
          ? Object.fromEntries(Object.keys(args.select).map((k) => [k, row[k]]))
          : row;
      },
    },
    studentAccount: {
      async findUnique(args: { where: { id: string } }) {
        const account = find("studentAccount", args.where.id);
        if (!account) return null;
        const s = find("student", account.studentId)!;
        const c = find("class", s.classId)!;
        return {
          ...account,
          student: { ...s, class: { ...c, user: find("user", c.userId) } },
        };
      },
    },
    async $transaction(run: (client: unknown) => Promise<unknown>) {
      return run(tx);
    },
  };
  state.db = tx;
}

vi.mocked(getManagedClassGrants).mockImplementation(async (userId: string) =>
  userId === DELEGATE_A
    ? ({
        bindingId: "binding",
        sourceEpoch: "epoch",
        classListRevision: BigInt(1),
        leaseExpiresAt: new Date("2099-01-01T00:00:00Z"),
        sourceClasses: [
          {
            id: "source-m",
            permissionRevision: "1",
            capabilities: [...CAPS],
            validUntil: null,
          },
        ],
      } as never)
    : null,
);

let pg: PGlite;
let db: PracticeDatabase;
let ids = 9000;
const service = createPracticeService({
  db: {
    query: (sql, values) => db.query(sql, values),
    transaction: (run) => db.transaction(run),
  },
  access: prismaPracticeAccess,
  catalog: memoryPracticeCatalog([SET]),
  now: () => new Date("2026-12-14T01:00:00.000Z"),
  newId: () => uuid(ids++),
});
const settings = {
  start: {
    mode: "round" as const,
    grade: "middle2" as const,
    year: 2026 as const,
    round: 2 as const,
  },
  kind: "original" as const,
  weekdays: [1, 3, 5],
  itemsPerDay: 1,
  // 시작일은 오늘(학원 날짜)부터 — 이 시험의 시계는 2026-12-14(검토 S8)
  startDate: "2026-12-14",
  endDate: "2026-12-31",
  dictationScope: "none" as const,
  dictationForm: "basic" as const,
  passMark: 70,
  retryBelowPass: false,
  afterRounds: "nextLevel" as const,
};
let requests = 9500;
const create = (
  userId: string,
  target: { classIds?: string[]; studentIds?: string[] },
) =>
  service.createHomework(userId, {
    requestId: uuid(requests++),
    classIds: target.classIds ?? [],
    studentIds: target.studentIds ?? [],
    settings,
  });
/** 404 이고 메시지 · 본문에 학생 이름이 없다 */
async function hidden(promise: Promise<unknown>) {
  const error = await rejects(promise, 404, "NOT_FOUND");
  expect(
    JSON.stringify({ message: error.message, detail: error.detail }),
  ).not.toMatch(new RegExp(Object.values(NAME).join("|")));
}

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [OWNER_A, MANAGER_A, TEACHER_A1, TEACHER_A2, TEACHER_B1, DELEGATE_A],
    branches: [BA, BB],
    classes: [C_A1, C_A2, C_B1, C_M],
    students: [SA1, SA1B, SA2, SB1, SM],
  }));
});
afterAll(() => pg.close());
beforeEach(() => seed());

describe("운영 권한 배선 — 숙제 걸기", () => {
  it("강사는 자기 반 · 자기 학생에게만 — 같은 지점 남의 반 · 다른 지점 반과 학생은 404", async () => {
    expect(await create(TEACHER_A1, { classIds: [C_A1] })).toMatchObject({
      students: 2,
    });
    await hidden(create(TEACHER_A1, { classIds: [C_A2] }));
    await hidden(create(TEACHER_A1, { classIds: [C_B1] }));
    await hidden(create(TEACHER_A1, { studentIds: [SA2] }));
    await hidden(create(TEACHER_A1, { studentIds: [SB1] }));
    // 보이는 학생에 안 보이는 학생 하나를 섞어도 전체가 404
    await hidden(create(TEACHER_A1, { studentIds: [SA1, SB1] }));
    await hidden(create(TEACHER_B1, { classIds: [C_A1] }));
  });

  it("원장 · 지점 관리자는 그 지점 안 어느 반 · 학생에게나 — 다른 지점은 404", async () => {
    for (const admin of [OWNER_A, MANAGER_A]) {
      expect(
        await create(admin, { classIds: [C_A2], studentIds: [SA1] }),
      ).toMatchObject({ students: 2 });
      await hidden(create(admin, { classIds: [C_B1] }));
      await hidden(create(admin, { studentIds: [SB1] }));
    }
  });

  it("위임 교사는 관리 반 학생을 읽기만 — 숙제는 못 건다(쓰기 권한 test:write 로 가른다)", async () => {
    await hidden(create(DELEGATE_A, { studentIds: [SM] }));
    await hidden(create(DELEGATE_A, { classIds: [C_M] }));
    // 읽기(student:read)로는 보인다 — 회차 리포트는 열린다
    const report = await service.studentRoundReport(DELEGATE_A, SM, SET.setId);
    // 대역은 `select` 를 안 따르고 행 전체를 준다 — 운영 Prisma 는 id · name 만
    expect(report.student).toMatchObject({ id: SM, name: "바다" });
  });
});

describe("운영 권한 배선 — 읽기", () => {
  it("회차 리포트 — 강사는 자기 학생만 · 관리자는 그 지점만 · 이름이 새지 않는다", async () => {
    expect(
      (await service.studentRoundReport(TEACHER_A1, SA1, SET.setId)).student,
    ).toMatchObject({ id: SA1, name: "가온" });
    await hidden(service.studentRoundReport(TEACHER_A1, SA2, SET.setId));
    await hidden(service.studentRoundReport(TEACHER_A1, SB1, SET.setId));
    expect(
      (await service.studentRoundReport(MANAGER_A, SA2, SET.setId)).student
        .name,
    ).toBe("다솜");
    await hidden(service.studentRoundReport(MANAGER_A, SB1, SET.setId));
    await hidden(service.studentRoundReport(TEACHER_B1, SA1, SET.setId));
  });

  it("A4 머리의 지점 이름 — 보는 교사의 지점(Branch.name · 교사 화면 2차 검토 S1)", async () => {
    expect((await service.studentReport(TEACHER_A1, SA1, {})).branchName).toBe(
      "가람 영어",
    );
    expect((await service.studentReport(TEACHER_B1, SB1, {})).branchName).toBe(
      "나루 영어",
    );
  });

  it("A4 머리의 지점 이름은 학생의 지점 — 가람에 묶인 최고관리자가 나루 학생의 A4 를 뽑아도 «나루 영어»(7차 검토 S25)", async () => {
    // 학부모에게 가는 종이다 — 보는 사람의 지점이 아니라 학생의 지점
    expect((await service.studentReport(SUPER_A, SB1, {})).branchName).toBe(
      "나루 영어",
    );
    expect((await service.studentReport(SUPER_A, SA1, {})).branchName).toBe(
      "가람 영어",
    );
    // 학생 칸에 지점이 비었으면 반의 지점(학생 세션과 같은 차례)
    const row = fixture.tables.student!.find((r) => r.id === SB1)!;
    row.branchId = null;
    try {
      expect((await service.studentReport(SUPER_A, SB1, {})).branchName).toBe(
        "나루 영어",
      );
    } finally {
      row.branchId = BB;
    }
  });

  it("학생 · 반 지점이 둘 다 비면 보는 교사의 지점 — 그것도 없으면 null(8차 검토 S26)", async () => {
    const row = fixture.tables.student!.find((r) => r.id === SB1)!;
    const klass = fixture.tables.class!.find((r) => r.id === C_B1)!;
    const superUser = fixture.tables.user!.find((r) => r.id === SUPER_A)!;
    row.branchId = null;
    klass.branchId = null;
    try {
      expect((await service.studentReport(SUPER_A, SB1, {})).branchName).toBe(
        "가람 영어",
      );
      superUser.branchId = null;
      expect(
        (await service.studentReport(SUPER_A, SB1, {})).branchName,
      ).toBeNull();
    } finally {
      row.branchId = BB;
      klass.branchId = BB;
      superUser.branchId = BA;
    }
  });

  it("배정 후보만 운영 반으로 좁히고 지난 배정·시험과 관리 학생 단건은 원래 지점에서 읽는다", async () => {
    const manager = await listeningTeacher(prisma, {
      kind: "teacher",
      userId: MANAGER_A,
    });
    const other = { ...manager, branchId: BB };
    fixture.tables.class.find((row) => row.id === C_M)!.closedAt = new Date(0);
    fixture.tables.test.push({
      id: "issued",
      classId: C_M,
      userId: OWNER_A,
      predictionRunId: null,
    });
    const classes = await listClasses(fixture.tx, manager);
    expect(classes.map((c) => c.id).sort()).toEqual([C_A1, C_A2]);
    const sql = vi.spyOn(fixture.tx, "$queryRaw");
    await listAssignments(fixture.tx, manager);
    expect(sql).toHaveBeenCalledWith(
      expect.objectContaining({
        values: expect.arrayContaining([C_A1, C_A2, C_M]),
      }),
    );
    for (const who of [manager, other]) {
      expect((await requireOwnedStudent(SM, who)).ok).toBe(who === manager);
      expect((await requireOwnedStudentInClass(SM, C_M, who)).ok).toBe(
        who === manager,
      );
      const tests = await fixture.tx.test.findMany({
        where: await accessibleTestsWhere(who),
      });
      expect(tests.map((t) => t.id)).toEqual(who === manager ? ["issued"] : []);
    }
  });

  it("종강 후에도 지점 관리자가 지난 숙제의 학생·검사표·학생과 회차 리포트를 읽는다", async () => {
    const { homeworkId } = await create(MANAGER_A, { classIds: [C_A1] });
    fixture.tables.class.find((row) => row.id === C_A1)!.active = false;
    const detail = await service.getHomework(MANAGER_A, homeworkId);
    expect(detail.students.map((s) => s.name).sort()).toEqual(["가온", "나래"]);
    const check = await service.homeworkCheck(MANAGER_A, homeworkId, "2026-12");
    expect(check.rows.map((s) => s.name).sort()).toEqual(["가온", "나래"]);
    await expect(
      service.studentReport(MANAGER_A, SA1, { homeworkId }),
    ).resolves.toBeDefined();
    await expect(
      service.studentRoundReport(MANAGER_A, SA1, SET.setId),
    ).resolves.toMatchObject({ student: { id: SA1 } });
    await hidden(service.getHomework(TEACHER_B1, homeworkId));
  });

  it("검사표 · 숙제 보기 — 다른 지점으로 옮긴 학생은 빠지고 · 남의 숙제는 404", async () => {
    const hw = await create(MANAGER_A, { classIds: [C_A1, C_A2] });
    const names = async (userId: string) =>
      (await service.homeworkCheck(userId, hw.homeworkId, "2026-12")).rows
        .map((r) => r.name)
        .sort();
    expect(await names(MANAGER_A)).toEqual(["가온", "나래", "다솜"]);
    expect(await names(OWNER_A)).toEqual(["가온", "나래", "다솜"]);
    // 다솜이 지점 B 의 반으로 옮겼다 — 숙제 대상 행은 남아도 지점 A 에는 안 보인다
    const sa2 = fixture.tables.student!.find((s) => s.id === SA2)!;
    Object.assign(sa2, { classId: C_B1, branchId: BB });
    expect(await names(MANAGER_A)).toEqual(["가온", "나래"]);
    const sheet = JSON.stringify(
      await service.homeworkCheck(MANAGER_A, hw.homeworkId, "2026-12"),
    );
    const detail = JSON.stringify(
      await service.getHomework(MANAGER_A, hw.homeworkId),
    );
    for (const json of [sheet, detail]) {
      expect(json).not.toContain("다솜");
      expect(json).not.toContain(SA2);
    }
    // 그 학생을 이제 보는 다른 지점 강사 · 같은 지점 강사도 남의 숙제는 404
    await hidden(service.homeworkCheck(TEACHER_B1, hw.homeworkId, "2026-12"));
    await hidden(service.homeworkCheck(TEACHER_A1, hw.homeworkId, "2026-12"));
    await hidden(service.getHomework(TEACHER_A2, hw.homeworkId));
  });
});

describe("운영 권한 배선 — 학생 · 계정", () => {
  it("학생 판의 주인 · 지점은 반의 것 · 연습 학년은 학생 표의 학교급 · 학년 · 꺼진 학생 계정과 모르는 교사는 404", async () => {
    expect(
      await prismaPracticeAccess.student({
        ...studentSession(SA1),
        accountId: ACCOUNT_SA1,
      }),
    ).toEqual({
      studentId: SA1,
      ownerId: TEACHER_A1,
      branchId: BA,
      grade: "high2",
    });
    await rejects(
      prismaPracticeAccess.student({
        ...studentSession(SA1B),
        accountId: ACCOUNT_OFF,
      }),
      404,
      "NOT_FOUND",
    );
    await rejects(prismaPracticeAccess.teacher(uuid(399)), 404, "NOT_FOUND");
  });
});
