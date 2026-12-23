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
import {
  accessibleStudentsWhere,
  assertClassWrite,
  ClassAccessDenied,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { db } from "@/lib/db";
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
      .$transaction((tx) => run(bind(tx)), { maxWait: 5_000, timeout: 10_000 })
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
        },
      });
      // 1판 문항 꼴로 읽히지 않는 세트(뒤 판 · 깨진 값)는 없는 것으로 본다 — 모르는 꼴을 얼리지 않는다
      return rows.flatMap((row): ReadingSourceSet[] => {
        const questions = questionsSchema.safeParse(row.questions);
        return questions.success ? [{ ...row, questions: questions.data }] : [];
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
