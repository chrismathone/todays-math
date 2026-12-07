/**
 * 학생 계정 발급(`issueStudentAccount.ts`)에 넣는 **진짜** 부품 — Prisma · 초기 비밀번호 · bcrypt · 감사 기록.
 *
 * 발급 역할과 소속 지점을 먼저 확인한다. 연동 학생은 현재 수강 관계로 반을 정하며,
 * 저장 직전에도 반 접근 권한과 학생·지점·수강 관계를 확인한다.
 */
import "server-only";
import type { Prisma } from "@prisma/client";
import type { ScopeViewer } from "@/lib/ownerScope";

import { recordAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { isPrismaErrorCode } from "@/lib/prismaErrors";
import { requireOwnedStudent } from "@/lib/ownership";
import {
  ClassAccessDenied,
  assertClassWrite,
  assertStudentEnrollment,
} from "@/lib/classAccess";

import { studentWithdrawn } from "./accountBlock";
import type { IssueDeps } from "./issueStudentAccount";
import { STUDENT_DEFAULT_PASSWORD } from "@/contracts/studentAccount.contract";
import { hashStudentPin } from "./pinHash";
import {
  canManageStudentAccounts,
  studentAccountBranchAllowed,
  studentAccountViewer,
} from "./studentAccountPolicy";

export function studentIssueDeps(): IssueDeps {
  let permission:
    { viewer: ScopeViewer; studentId: string; classId: string } | undefined;
  /** `issuing` — 새로 만드는 쓰기(발급). 다시 발급 · 끄기 · 켜기는 있는 계정을 고친다. */
  const beforeWrite = async (
    tx: Prisma.TransactionClient,
    issuing: boolean,
  ) => {
    if (!permission || !canManageStudentAccounts(permission.viewer))
      throw new ClassAccessDenied();
    await assertClassWrite(
      tx,
      studentAccountViewer(permission.viewer),
      permission.classId,
      "student:account",
    );
    if (issuing)
      await tx.$queryRaw`SELECT id FROM student WHERE id = ${permission.studentId}::uuid FOR SHARE`;
    const student = await tx.student.findUnique({
      where: { id: permission.studentId },
    });
    const cls = await tx.class.findUnique({
      where: { id: permission.classId },
      select: { branchId: true },
    });
    if (
      !student ||
      !cls ||
      !studentAccountBranchAllowed(permission.viewer, cls.branchId) ||
      (student.branchId != null && student.branchId !== cls.branchId) ||
      (student.classId !== permission.classId && !student.eywaBindingId)
    )
      throw new ClassAccessDenied();
    if (student.eywaBindingId)
      await assertStudentEnrollment(
        tx,
        permission.studentId,
        permission.classId,
        !issuing,
      );
  };
  return {
    async authorizeStudent(viewer, studentId) {
      permission = undefined;
      if (!canManageStudentAccounts(viewer)) return false;
      const owned = await requireOwnedStudent(
        studentId,
        studentAccountViewer(viewer),
        "student:account",
      );
      if (!owned.ok) return false;
      const cls = await db.class.findUnique({
        where: { id: owned.data.classId },
        select: { branchId: true },
      });
      if (
        !cls ||
        !studentAccountBranchAllowed(viewer, cls.branchId) ||
        (owned.data.branchId != null && owned.data.branchId !== cls.branchId)
      )
        return false;
      permission = { viewer, studentId, classId: owned.data.classId };
      return true;
    },
    async findStudentOwner(studentId) {
      const student = await db.student.findUnique({
        where: { id: studentId },
        include: {
          class: true,
        },
      });
      return student
        ? {
            ownerId: student.class.userId,
            ownerBranchId: student.class.branchId,
            // 🔴 로그인을 막는 판정과 같은 함수(`accountBlock.ts`) — D-127
            withdrawn: studentWithdrawn({
              withdrawnAt: student.eywaWithdrawnAt,
            }),
          }
        : null;
    },
    findAccountByStudent: (studentId) =>
      db.studentAccount.findUnique({ where: { studentId } }),
    findAccountByLoginId: (loginId) =>
      db.studentAccount.findUnique({
        where: { loginId },
        select: { id: true },
      }),
    createAccount: (data) =>
      db.$transaction(async (tx) => {
        await beforeWrite(tx, true);
        return tx.studentAccount.create({ data });
      }),
    updateAccount: (id, data) =>
      db.$transaction(async (tx) => {
        await beforeWrite(tx, false);
        return tx.studentAccount.update({ where: { id }, data });
      }),
    // D-165 — 발급 · 다시 발급 모두 기본 비밀번호(첫 로그인에서 바꾼다)
    initialPassword: () => STUDENT_DEFAULT_PASSWORD,
    hashPin: hashStudentPin,
    now: () => new Date(),
    audit: (entry) => recordAudit(entry),
    isUniqueViolation: (error) => isPrismaErrorCode(error, "P2002"),
  };
}
