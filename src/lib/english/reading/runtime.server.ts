/**
 * 지문 과제 — 운영 연결. 표는 Prisma 의 원시 SQL, 권한은 기존 헬퍼(메뉴 정책 · 소유 범위 · 반 쓰기 권한 · 학생 계정)다.
 *
 * 🔴 표는 미적용 초안이다(`prisma/drafts/english-reading-task-tables.sql`) — 적용 전에는 스위치가 꺼져 있고, 켜도 503 이다.
 * 권한:
 *  - 교사는 «문제 보관함»(`english-library`) 메뉴가 켜진 계정 — 세트를 읽는 권한과 같다. 세트는 부모 시험의 소유 범위로 거른다
 *    (`ownedRowsWhere` — 세트 API 와 같은 판정). 과제를 거는 반은 `assertClassWrite(…, "test:write")`, 학생은
 *    `accessibleStudentsWhere(…, "test:write")` — 듣기 과제와 같다.
 *  - 학생은 기존 학생 듣기와 같은 계정 판정(`listening/runtime/database.ts` 의 `student`)을 지난다. 학생 메뉴 값이 같기 때문이다.
 */
import "server-only";

import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { englishQuestionSchema } from "@/contracts/english.contract";
import { sameOriginMutation } from "@/lib/accountAccess";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import {
  accessibleClassesWhere,
  accessibleStudentsWhere,
  assertClassWrite,
  ClassAccessDenied,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { db } from "@/lib/db";
import {
  wakeEywaBranchResults,
  wakeEywaStudentResults,
} from "@/lib/eywa/resultsWake";
import { ownedRowsWhere } from "@/lib/ownerScope";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { effectiveWorkspaceMenuPolicy } from "@/lib/workspaceMenuPolicy.server";

import {
  ListeningRuntimeError,
  student as listeningStudent,
} from "../listening/runtime/database";
import type { ReadingSourceSet } from "./freeze";
import type { ReadingHttpDeps } from "./http";
import { createReadingService, type ReadingTeacherAccess } from "./service";
import {
  readingDatabaseError,
  ReadingError,
  type ReadingDatabase,
  type ReadingSql,
} from "./store";

function bind(
  client: Pick<Prisma.TransactionClient, "$queryRawUnsafe">,
): ReadingSql {
  return {
    query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
      client.$queryRawUnsafe<T[]>(sql, ...values).catch(readingDatabaseError),
  };
}

export const readingDatabase: ReadingDatabase = {
  ...bind(db),
  transaction: (run) =>
    db
      .$transaction((tx) => run(bind(tx)), {
        maxWait: 5_000,
        timeout: 10_000,
        // 🔴 «줄을 잡고 기다린 뒤 다음 문장에서 다시 읽기»(`store.ts` 의 `findStudentTask`)는 문장마다 새 값을 읽는 이 수준에서만
        // 뜻대로 돈다. DB 의 기본값에 맡기지 않는다
        isolationLevel: "ReadCommitted",
      })
      .catch(readingDatabaseError),
};

const forbidden = () =>
  new ReadingError(403, "FORBIDDEN", "이 영어 메뉴를 사용할 권한이 없습니다.");

const questionsSchema = z.array(englishQuestionSchema).min(1).max(30);

async function teacherAccess(userId: string): Promise<ReadingTeacherAccess> {
  const user = await db.user.findUnique({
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
  const account = { ...user, menus };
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
    async classStudentIds(classId) {
      try {
        return await db.$transaction(async (tx) => {
          await assertClassWrite(tx, account, classId, "test:write");
          const rows = await tx.student.findMany({
            where: studentsInClassWhere(classId, false),
            select: { id: true },
            orderBy: { id: "asc" },
          });
          return rows.map((row) => row.id);
        });
      } catch (error) {
        if (error instanceof ClassAccessDenied) return null;
        throw error;
      }
    },
    async students(ids) {
      if (!ids.length) return [];
      const scope = await accessibleStudentsWhere(account, "test:write");
      return db.student.findMany({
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
});

export const readingHttpDeps: ReadingHttpDeps = {
  service: readingService,
  enabled: readingTaskEnabled,
  sameOrigin: sameOriginMutation,
  teacher: teacherAccess,
  graded: wakeEywaStudentResults,
  cancelled: wakeEywaBranchResults,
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
