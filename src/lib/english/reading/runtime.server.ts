/**
 * 지문 과제 — 운영 연결. 표는 Prisma 의 원시 SQL, 권한은 기존 헬퍼(메뉴 정책 · 소유 범위 · 반 쓰기 권한 · 학생 계정)다.
 *
 * 표의 정본은 `prisma/migrations/20261224033000_english_reading_task/migration.sql` 이다. 표가 없는 서버에서는 스위치를 켜도 503 이다.
 * 권한:
 *  - 교사는 «문제 보관함»(`english-library`) 메뉴가 켜진 계정 — 세트를 읽는 권한과 같다. 은행 지문은 그런 계정이면 다 읽는다. 세트는 부모 시험의 소유 범위로 거른다
 *    (`ownedRowsWhere` — 세트 API 와 같은 판정). 과제를 거는 반은 `assertClassWrite(…, "test:write")`, 학생은
 *    `accessibleStudentsWhere(…, "test:write")` — 듣기 과제와 같다. 과제를 넣는 트랜잭션 안에서 한 번 더 본다(`writableClassesIn`).
 *  - 학생은 기존 학생 듣기와 같은 계정 판정(`listening/runtime/database.ts` 의 `student`)을 지난다. 학생 메뉴 값이 같기 때문이다.
 */
import "server-only";

import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { englishQuestionSchema } from "@/contracts/english.contract";
import { sameOriginMutation } from "@/lib/accountAccess";
import { recordAudit } from "@/lib/audit";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import {
  accessibleClassesWhere,
  accessibleStudentsWhere,
  assertClassWrite,
  ClassAccessDenied,
  studentsInClassScopeWhere,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { db } from "@/lib/db";
import { accountUsable } from "@/lib/eywa/managedPolicy";
import {
  currentClassGrantAllows,
  membershipAllows,
} from "@/lib/eywa/relationPolicy";
import {
  wakeEywaBranchResults,
  wakeEywaStudentResults,
} from "@/lib/eywa/resultsWake";
import { controlUserSchema } from "@/lib/eywa/sync-contract";
import { crossesOwnerFence, ownedRowsWhere } from "@/lib/ownerScope";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { effectiveWorkspaceMenuPolicy } from "@/lib/workspaceMenuPolicy.server";

import {
  ListeningRuntimeError,
  student as listeningStudent,
} from "../listening/runtime/database";
import { listEnglishSetOptions } from "../questionBank";
import { readCurrentReadingUnits } from "../reading-bank/store";
import type { ReadingSourceSet } from "./freeze";
import type { ReadingHttpDeps } from "./http";
import { createReadingService, type ReadingTeacherAccess } from "./service";
import {
  readingDatabaseError,
  ReadingError,
  type ReadingDatabase,
  type ReadingSql,
} from "./store";
import { suggestionSettings } from "./suggestions/settings";

function bind(
  client: Pick<Prisma.TransactionClient, "$queryRawUnsafe">,
): ReadingSql {
  return {
    query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
      client.$queryRawUnsafe<T[]>(sql, ...values).catch(readingDatabaseError),
  };
}

/** 서비스가 쥔 트랜잭션(`ReadingSql`)의 Prisma 연결 — 권한 판정은 Prisma 로 적혀 있어, 재확인을 같은 연결에서 하려면 이 이음이 있어야 한다 */
const prismaOf = new WeakMap<ReadingSql, Prisma.TransactionClient>();

export const readingDatabase: ReadingDatabase = {
  ...bind(db),
  transaction: (run) =>
    db
      .$transaction(
        (tx) => {
          const sql = bind(tx);
          prismaOf.set(sql, tx);
          return run(sql);
        },
        {
          maxWait: 5_000,
          timeout: 10_000,
          // 🔴 «줄을 잡고 기다린 뒤 다음 문장에서 다시 읽기»(`store.ts` 의 `findStudentTask` · `service.ts` 의 `createTask`)는 문장마다
          // 새 값을 읽는 이 수준에서만 뜻대로 돈다. DB 의 기본값에 맡기지 않는다
          isolationLevel: "ReadCommitted",
        },
      )
      .catch(readingDatabaseError),
};

const forbidden = () =>
  new ReadingError(403, "FORBIDDEN", "이 영어 메뉴를 사용할 권한이 없습니다.");

const questionsSchema = z.array(englishQuestionSchema).min(1).max(30);

/** 지금 이 메뉴를 쓸 수 있는 계정 — 아니면 403 */
async function teacherAccount(
  client: Pick<Prisma.TransactionClient, "user">,
  userId: string,
) {
  const user = await client.user.findUnique({
    where: { id: userId },
    include: {
      branch: {
        select: {
          disabledMenus: true,
          ownerDisabledMenus: true,
          menuRevision: true,
        },
      },
    },
  });
  if (
    !user ||
    user.deletedAt ||
    user.suspendedAt ||
    user.approvalStatus !== "approved"
  )
    throw forbidden();
  const { menus } = effectiveWorkspaceMenuPolicy(user);
  if (!menus.includes("english-library")) throw forbidden();
  return { ...user, menus };
}

const NO_CLASS: Prisma.ClassWhereInput = { id: { in: [] } };

/**
 * 과제를 걸 수 있는 반 — `accessibleClassesWhere(account, "test:write")` 와 같은 판정을 **이 연결로만** 한다.
 * 🔴 그 함수는 `client` 를 줘도 관리형 계정의 권한(`getManagedClassGrants`)을 전역 `db` 로 읽고, 임대가 지났으면 에이와에 다시 묻는다 —
 *    트랜잭션 안에서 부르면 연결을 하나 더 빌린다. 다시 묻기는 트랜잭션 전의 확인이 이미 했으므로 여기서는 지금 적힌 값만 본다.
 * 두 판정이 갈라지지 않는지는 `englishReadingRuntime.test.ts` 가 경우마다 견준다.
 */
async function writableClassesIn(
  tx: Prisma.TransactionClient,
  account: Awaited<ReturnType<typeof teacherAccount>>,
): Promise<Prisma.ClassWhereInput> {
  const managed = await tx.eywaManagedAccount.findUnique({
    where: { currentUserId: account.id },
    include: { binding: true },
  });
  if (!managed) {
    if (account.authSource === "eywa") return NO_CLASS;
    const scope = ownedRowsWhere(account);
    return crossesOwnerFence(account)
      ? scope
      : { ...scope, eywaBindingId: null };
  }
  const source = controlUserSchema.shape.classes.safeParse(
    managed.sourceClasses,
  );
  if (!source.success || !accountUsable(account, managed, managed.binding))
    return NO_CLASS;
  if (account.isAdmin) return { branchId: managed.binding.targetBranchId };
  const now = new Date();
  const grants = new Map(source.data.map((grant) => [grant.id, grant]));
  const rows = await tx.classMembership.findMany({
    where: {
      userId: account.id,
      bindingId: managed.bindingId,
      revokedAt: null,
    },
    include: { class: true },
  });
  const ids = rows
    .filter(
      (row) =>
        row.class.eywaBindingId === managed.bindingId &&
        row.class.branchId === account.branchId &&
        row.class.active &&
        (!row.class.closedAt || row.class.closedAt > now) &&
        membershipAllows(row, "test:write", now) &&
        currentClassGrantAllows(
          grants.get(row.class.eywaClassId ?? ""),
          row.class.eywaClassId,
          row.class.permissionRevision,
          "test:write",
          now,
        ),
    )
    .map((row) => row.classId);
  return {
    OR: [
      { id: { in: [...new Set(ids)] } },
      { userId: account.id, branchId: account.branchId, eywaBindingId: null },
    ],
  };
}

async function studentIdsIn(
  client: Pick<Prisma.TransactionClient, "student">,
  classId: string,
) {
  const rows = await client.student.findMany({
    where: studentsInClassWhere(classId, false),
    select: { id: true },
    orderBy: { id: "asc" },
  });
  return rows.map((row) => row.id);
}

async function teacherAccess(userId: string): Promise<ReadingTeacherAccess> {
  const account = await teacherAccount(db, userId);
  /** 트랜잭션마다 한 번 읽은 지금 권한 — 서비스가 반 · 학생 줄을 잠근 뒤에 처음 부른다 */
  const rechecks = new WeakMap<
    ReadingSql,
    Promise<{ client: Prisma.TransactionClient; scope: Prisma.ClassWhereInput }>
  >();
  const recheck = (tx: ReadingSql) => {
    const client = prismaOf.get(tx);
    // 전역 연결로 물러나지 않는다 — 트랜잭션을 쥔 채 연결을 하나 더 빌리게 된다
    if (!client) throw new Error("지문 과제의 트랜잭션이 아닙니다.");
    const found =
      rechecks.get(tx) ??
      teacherAccount(client, userId).then(async (now) => ({
        client,
        scope: await writableClassesIn(client, now),
      }));
    rechecks.set(tx, found);
    return found;
  };
  return {
    viewer: account,
    async sets(ids) {
      if (!ids.length) return [];
      const rows = await db.englishQuestionSet.findMany({
        where: { id: { in: [...ids] }, exam: ownedRowsWhere(account) },
        select: {
          id: true,
          revision: true,
          title: true,
          passage: true,
          questions: true,
          // 지문은행의 원문에서 만든 세트면 그 원문 — 세트마다 한 줄뿐이다(`english_passage_use` 의 열쇠가 세트다)
          passageUse: { select: { passageId: true } },
        },
      });
      // 1판 문항 꼴로 읽히지 않는 세트(뒤 판 · 깨진 값)는 없는 것으로 본다 — 모르는 꼴을 얼리지 않는다
      return rows.flatMap(({ passageUse, ...row }): ReadingSourceSet[] => {
        const questions = questionsSchema.safeParse(row.questions);
        return questions.success
          ? [
              {
                ...row,
                passageId: passageUse?.passageId ?? null,
                questions: questions.data,
              },
            ]
          : [];
      });
    },
    // 은행의 표가 아직 없는 서버에서는 503 이다 — 세트만 담은 과제는 이 표를 읽지 않는다
    units: (ids) => readCurrentReadingUnits(readingDatabase, ids),
    setOptions: () => listEnglishSetOptions(db, account),
    async classStudentIds(classId, tx) {
      if (tx) {
        const { client, scope } = await recheck(tx);
        const cls = await client.class.findFirst({
          where: { AND: [{ id: classId }, scope] },
          select: { id: true },
        });
        return cls && studentIdsIn(client, classId);
      }
      // 트랜잭션으로 감싸지 않는다 — `assertClassWrite` 의 권한 판정이 전역 연결을 따로 쓴다. 마지막 판정은 과제를 넣는 트랜잭션이 한다
      try {
        await assertClassWrite(db, account, classId, "test:write");
      } catch (error) {
        if (error instanceof ClassAccessDenied) return null;
        throw error;
      }
      return studentIdsIn(db, classId);
    },
    async students(ids, tx) {
      if (!ids.length) return [];
      const now = tx && (await recheck(tx));
      const scope = now
        ? studentsInClassScopeWhere(now.scope, "test:write")
        : await accessibleStudentsWhere(account, "test:write");
      return (now?.client ?? db).student.findMany({
        where: { AND: [{ id: { in: [...ids] } }, scope] },
        select: { id: true, name: true },
        orderBy: { id: "asc" },
      });
    },
    // 권한은 위 둘(`classStudentIds` · `students`)이 이미 봤다 — 여기는 그 반 · 학생이 속한 지점만 읽는다
    async branches({ classIds, studentIds }) {
      const read = (ids: readonly string[]) => ({
        where: { id: { in: [...ids] } },
        select: { branchId: true } as const,
        distinct: ["branchId" as const],
      });
      const [classes, students] = await Promise.all([
        db.class.findMany(read(classIds)),
        db.student.findMany(read(studentIds)),
      ]);
      return [...new Set([...classes, ...students].map((row) => row.branchId))];
    },
    // 과제를 걸 수 있는 반(`test:write` — `classStudentIds` 와 같은 권한)과 지금 학생. 종강 반 · 에이와에서 빠진 학생은 뺀다
    // (듣기 과제의 반 목록과 같은 거름 — `listening/runtime/assignments.ts` 의 `listClasses`).
    async classes() {
      const classes = await db.class.findMany({
        where: operationalClassListWhere(
          await accessibleClassesWhere(account, "test:write"),
        ),
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      });
      return Promise.all(
        classes.map(async (cls) => ({
          ...cls,
          students: await db.student.findMany({
            where: {
              ...studentsInClassWhere(cls.id, false),
              eywaWithdrawnAt: null,
            },
            select: { id: true, name: true },
            orderBy: { name: "asc" },
          }),
        })),
      );
    },
  };
}

export const readingService = createReadingService({
  db: readingDatabase,
  now: () => new Date(),
  newId: () => crypto.randomUUID(),
  suggestion: {
    settings: suggestionSettings,
    // 부를 때만 싣는다 — 학생 라우트도 이 모듈을 읽는다
    send: async (input) =>
      (await import("./suggestions/transport.server")).sendReadingSuggestion(
        input,
      ),
  },
});

export const readingHttpDeps: ReadingHttpDeps = {
  service: readingService,
  enabled: readingTaskEnabled,
  sameOrigin: sameOriginMutation,
  teacher: teacherAccess,
  graded: wakeEywaStudentResults,
  cancelled: wakeEywaBranchResults,
  switched: (actorId, on) =>
    recordAudit({
      actorId,
      action: "admin.english_reading_suggestion_changed",
      outcome: "success",
      details: { on },
    }),
  async student(session) {
    try {
      const account = await db.$transaction((tx) =>
        listeningStudent(tx, { kind: "student", session }),
      );
      return { studentId: account.studentId };
    } catch (error) {
      if (error instanceof ListeningRuntimeError)
        throw new ReadingError(404, "NOT_FOUND", "과제를 찾을 수 없습니다.");
      throw error;
    }
  },
};
