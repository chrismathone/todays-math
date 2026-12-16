import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { classCreateRequestSchema } from "@/contracts/class.contract";
import { studentLoginIdSchema } from "@/contracts/studentAccount.contract";
import {
  generateBranchAccountPassword,
  issueBranchAccount,
} from "@/lib/branchAccountIssue";
import {
  assignBranchClass,
  registerBranchStudent,
} from "@/lib/class/branchRoster";
import { createClass } from "@/lib/class/createClass";
import { db } from "@/lib/db";
import { studentIssueDeps } from "@/lib/learn/issueDeps";
import { issueStudentAccount } from "@/lib/learn/issueStudentAccount";
import { saveManagedStudentLearningMenus } from "@/lib/learn/manageStudentLearningMenus";
import { readStudentLearningMenus } from "@/lib/learn/studentLearningMenusStore";
import { workspaceMenuPolicy } from "@/lib/workspaceMenuPolicy";
import {
  type Credentials,
  readCredentials,
  saveCredentials,
  SetupError,
  withSetupLock,
} from "./credentials";
import { atSetupStep } from "./diagnostics";
import { reportTeardown } from "./teardown";

const teacherName = "검수 교사";
const className = "검수반(인쇄 검수 전용)";
const studentNames = ["검수학생 하나", "검수학생 둘"] as const;
const teacherMenus = ["textbook", "conceptBlank", "concept"] as const;
const studentMenus = ["lectures", "textbook"] as const;

const requestSchema = z.strictObject({
  ownerId: z.uuid(),
  actorId: z.uuid().optional(),
  teacherEmail: z
    .email()
    .max(255)
    .transform((email) => email.toLowerCase()),
  grade: classCreateRequestSchema.shape.grade,
  mode: z.enum(["dry-run", "apply", "teardown"]),
});
export type SetupRequest = z.input<typeof requestSchema>;
type Request = z.output<typeof requestSchema>;
export type Entry = { action: string; resource: string; id?: string };

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new SetupError(message);
}

function newCredentials(request: Request, branchId: string): Credentials {
  const student = () => ({
    id: randomUUID(),
    login: studentLoginIdSchema.parse(`qa-${randomBytes(8).toString("hex")}`),
    password: generateBranchAccountPassword(),
  });
  return {
    version: 1,
    ownerId: request.ownerId,
    branchId,
    grade: request.grade,
    teacher: {
      id: randomUUID(),
      login: request.teacherEmail,
      password: generateBranchAccountPassword(),
    },
    classId: randomUUID(),
    students: [student(), student()],
  };
}

async function inspect(request: Request, credentials: Credentials | null) {
  const owner = await db.user.findUnique({
    where: { id: request.ownerId },
    include: { branch: true },
  });
  check(
    owner?.branch && owner.branchRole === "owner",
    "선택한 계정의 원장 지점을 확인해 주세요.",
  );
  const branchId = owner.branch.id;
  const actingId = request.actorId ?? owner.id;
  const account =
    actingId === owner.id
      ? owner
      : await db.user.findUnique({ where: { id: actingId } });
  check(
    account?.branchId === branchId &&
      (account.branchRole === "owner" || account.branchRole === "manager") &&
      account.isAdmin &&
      !account.deletedAt &&
      !account.suspendedAt &&
      !account.manualSuspendedAt &&
      account.approvalStatus === "approved",
    "같은 지점의 승인된 운영 원장 또는 관리자 UUID가 필요합니다.",
  );
  const managedActor = await db.eywaManagedAccount.findUnique({
    where: { currentUserId: actingId },
    select: { id: true },
  });
  check(
    account.authSource === "local" && !managedActor,
    "에이와 권한 갱신을 피하려면 같은 지점의 로컬 원장 또는 관리자를 지정해 주세요.",
  );
  const actor = {
    id: actingId,
    branchId,
    branchRole: account.branchRole,
    isAdmin: true,
  } as const;

  check(
    !credentials ||
      (credentials.ownerId === owner.id &&
        credentials.branchId === branchId &&
        credentials.teacher.login === request.teacherEmail &&
        credentials.grade === request.grade),
    "계정 파일의 지점, 교사 또는 학년이 요청과 다릅니다.",
  );
  if (request.mode !== "teardown") {
    const ceiling = workspaceMenuPolicy({
      disabledMenus: [],
      branchId,
      branch: owner.branch,
    }).menus;
    check(
      teacherMenus.every((menu) => ceiling.includes(menu)),
      "지점 상한 또는 원장 메뉴에서 검수에 필요한 메뉴가 닫혀 있습니다.",
    );
  }

  const teachers = await db.user.findMany({
    where: {
      OR: [
        { email: request.teacherEmail },
        ...(credentials ? [{ id: credentials.teacher.id }] : []),
      ],
    },
  });
  const classes = await db.class.findMany({
    where: {
      OR: [
        { branchId, name: className },
        ...(credentials ? [{ id: credentials.classId }] : []),
      ],
    },
  });
  check(
    classes.every((cls) => !cls.eywaBindingId && !cls.eywaClassId),
    "검수반 후보가 에이와 연동 대상입니다. 준비를 중단했습니다.",
  );
  check(
    teachers.length <= 1 && classes.length <= 1,
    "같은 검수 계정 또는 반 후보가 여러 개입니다.",
  );
  const [teacher] = teachers;
  const [cls] = classes;
  if (teacher) {
    check(
      credentials?.teacher.id === teacher.id &&
        teacher.email === request.teacherEmail &&
        teacher.name === teacherName &&
        teacher.branchId === branchId &&
        teacher.branchRole === "teacher" &&
        teacher.authSource === "local" &&
        !teacher.isAdmin &&
        !teacher.isSuperAdmin &&
        !(await db.eywaManagedAccount.findUnique({
          where: { currentUserId: teacher.id },
          select: { id: true },
        })),
      "기록된 검수 교사와 일치하지 않는 계정이 있습니다.",
    );
    if (request.mode !== "teardown") {
      const personal = workspaceMenuPolicy({
        disabledMenus: teacher.disabledMenus,
      }).configuredMenus;
      check(
        !teacher.deletedAt &&
          !teacher.suspendedAt &&
          !teacher.manualSuspendedAt &&
          teacher.approvalStatus === "approved" &&
          personal.length === teacherMenus.length &&
          teacherMenus.every((menu) => personal.includes(menu)),
        "기존 검수 교사의 승인 상태 또는 개인 메뉴가 달라졌습니다.",
      );
    }
  }
  if (cls) {
    check(
      credentials?.classId === cls.id &&
        cls.name === className &&
        cls.branchId === branchId &&
        cls.grade === request.grade &&
        (cls.userId === teacher?.id || cls.userId === actor.id),
      "기록된 검수 전용 반과 일치하지 않는 반이 있습니다.",
    );
    if (request.mode !== "teardown")
      check(
        cls.active && (!cls.closedAt || cls.closedAt > new Date()),
        "검수반이 종강 상태입니다.",
      );
  }
  const students = !credentials
    ? []
    : await db.student.findMany({
        where: {
          OR: [
            ...(cls ? [{ classId: cls.id }] : []),
            { id: { in: credentials.students.map(({ id }) => id) } },
          ],
        },
        include: {
          studentAccount: {
            select: { id: true, loginId: true, disabledAt: true },
          },
        },
      });
  for (const student of students) {
    const index = credentials!.students.findIndex(
      ({ id }) => id === student.id,
    );
    check(
      !student.eywaBindingId && !student.eywaStudentId,
      "검수 학생 후보가 에이와 연동 대상입니다. 준비를 중단했습니다.",
    );
    check(
      index >= 0 &&
        student.classId === cls?.id &&
        student.branchId === branchId &&
        student.name === studentNames[index] &&
        (!student.studentAccount ||
          student.studentAccount.loginId ===
            credentials!.students[index].login),
      "검수반에 기록과 일치하지 않는 학생 또는 계정이 있습니다.",
    );
    if (request.mode !== "teardown")
      check(
        !student.isTest &&
          !student.eywaWithdrawnAt &&
          student.sourceStatus !== "withdrawn" &&
          !student.studentAccount?.disabledAt,
        "기존 검수 학생의 수강 또는 로그인 상태가 달라졌습니다.",
      );
  }
  const collisions = credentials
    ? await db.studentAccount.findMany({
        where: {
          loginId: { in: credentials.students.map(({ login }) => login) },
        },
        select: { studentId: true, loginId: true },
      })
    : [];
  check(
    collisions.every((row) =>
      credentials!.students.some(
        (student) =>
          student.id === row.studentId && student.login === row.loginId,
      ),
    ),
    "검수 학생의 로그인 아이디가 다른 계정에서 사용 중입니다.",
  );

  const items = await Promise.all(
    studentNames.map(async (name, index) => {
      const student = students.find(
        ({ id }) => id === credentials?.students[index].id,
      );
      const enabled = student
        ? (await readStudentLearningMenus(student.id)).enabled
        : [];
      const menusReady =
        enabled.length === studentMenus.length &&
        studentMenus.every((menu) => enabled.includes(menu));
      return { name, student, menusReady };
    }),
  );
  return { actor, teacher, cls, items };
}

function setupEntries({
  teacher,
  cls,
  items,
}: Awaited<ReturnType<typeof inspect>>): Entry[] {
  return [
    {
      resource: "검수 교사 · 개인 메뉴 3개",
      id: teacher?.id,
      action: teacher ? "있음" : "만들기",
    },
    { resource: "검수 전용 반", id: cls?.id, action: cls ? "있음" : "만들기" },
    {
      resource: "검수 교사 담당",
      id: cls?.id,
      action: cls && cls.userId === teacher?.id ? "있음" : "배정",
    },
    ...items.flatMap(({ name, student, menusReady }) => [
      { resource: name, id: student?.id, action: student ? "있음" : "만들기" },
      {
        resource: `${name} 로그인`,
        id: student?.studentAccount?.id,
        action: student?.studentAccount ? "있음" : "발급",
      },
      {
        resource: `${name} 강의·교재 QR 메뉴`,
        id: student?.id,
        action: menusReady ? "있음" : "설정",
      },
    ]),
  ];
}

export async function runReviewSetup(requestInput: SetupRequest, file: string) {
  const parsed = requestSchema.safeParse(requestInput);
  check(
    parsed.success,
    "원장 UUID, 교사 이메일, 학년 또는 실행 옵션을 확인해 주세요.",
  );
  const request = parsed.data;
  async function run(): Promise<Entry[]> {
    const saved = await readCredentials(file);
    let state = await inspect(request, saved);
    const { actor } = state;
    if (request.mode === "teardown") return reportTeardown(state);
    const plan = setupEntries(state);
    if (request.mode === "dry-run") return plan;
    const credentials = saved ?? newCredentials(request, actor.branchId);
    if (!saved) {
      state = await inspect(request, credentials);
      await saveCredentials(file, credentials);
    }
    const teacher =
      state.teacher ??
      (await atSetupStep("교사", () =>
        issueBranchAccount(
          actor,
          {
            email: credentials.teacher.login,
            name: teacherName,
            role: "teacher",
          },
          {
            id: credentials.teacher.id,
            password: credentials.teacher.password,
            menus: teacherMenus,
          },
        ),
      ));
    const cls =
      state.cls ??
      (await atSetupStep("반", () =>
        createClass(
          actor,
          classCreateRequestSchema.parse({
            name: className,
            grade: request.grade,
          }),
          credentials.classId,
        ),
      ));
    if (cls.userId !== teacher.id)
      check(
        await atSetupStep("배정", () =>
          assignBranchClass(actor, cls.id, teacher.id),
        ),
        "검수 교사에게 반을 배정할 수 없습니다.",
      );
    for (const [
      index,
      { name, student, menusReady },
    ] of state.items.entries()) {
      const expected = credentials.students[index];
      const row =
        student ??
        (await atSetupStep("학생", () =>
          registerBranchStudent(actor, { classId: cls.id, name }, expected.id),
        ));
      check(row, "검수 학생을 등록할 수 없습니다.");
      if (!student?.studentAccount) {
        const issued = await atSetupStep("로그인", () =>
          issueStudentAccount(
            { ...studentIssueDeps(), initialPassword: () => expected.password },
            { director: actor, studentId: row.id, loginId: expected.login },
          ),
        );
        check(issued.ok, "검수 학생 로그인을 발급할 수 없습니다.");
      }
      if (!menusReady) {
        const updated = await atSetupStep("메뉴", () =>
          saveManagedStudentLearningMenus(actor, row.id, studentMenus),
        );
        check(updated.ok, "검수 학생 메뉴를 설정할 수 없습니다.");
      }
    }
    const ready = setupEntries(await inspect(request, credentials));
    check(
      ready.every(({ action }) => action === "있음"),
      "검수 계정과 명단의 최종 상태를 확인할 수 없습니다.",
    );
    return ready.map((entry, index) => ({
      ...entry,
      action:
        plan[index].action === "있음" ? "있음" : `${plan[index].action} 완료`,
    }));
  }
  return request.mode === "apply" ? withSetupLock(file, run) : run();
}
