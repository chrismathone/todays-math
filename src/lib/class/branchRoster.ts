import "server-only";
import type { BranchRole } from "@prisma/client";
import { recordAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { canManageStudentAccounts } from "@/lib/learn/studentAccountPolicy";
import type { ScopeViewer } from "@/lib/ownerScope";
import { operationalClassWhere } from "./operationalClass";

type BranchActor = { id: string; branchId: string; branchRole: BranchRole };

function requireBranchManager(actor: BranchActor) {
  if (!["owner", "manager"].includes(actor.branchRole))
    throw new Error("지점 관리자 권한이 필요합니다.");
}

export async function assignBranchClass(
  actor: BranchActor,
  id: string,
  teacherId: string,
) {
  requireBranchManager(actor);
  const [cls, teacher] = await Promise.all([
    db.class.findFirst({
      where: { id, branchId: actor.branchId, eywaBindingId: null },
      select: { id: true, userId: true },
    }),
    db.user.findFirst({
      where: {
        id: teacherId,
        branchId: actor.branchId,
        deletedAt: null,
        approvalStatus: "approved",
        branchRole: { in: ["owner", "manager", "teacher"] },
      },
      select: { id: true },
    }),
  ]);
  if (!cls || !teacher) return null;
  await db.class.update({ where: { id }, data: { userId: teacher.id } });
  await recordAudit({
    userId: actor.id,
    actorId: actor.id,
    action: "branch.class_assigned",
    outcome: "success",
    details: {
      classId: id,
      previousTeacherId: cls.userId,
      teacherId: teacher.id,
    },
  });
  return { id, teacherId: teacher.id };
}

export async function registerBranchStudent(
  actor: ScopeViewer & { branchId: string },
  input: { classId: string; name: string; phone?: string },
  id?: string,
) {
  if (!canManageStudentAccounts(actor))
    throw new Error("지점 관리 권한이 필요합니다.");
  const { classId, name, phone } = input;
  const target = await db.class.findFirst({
    where: {
      id: classId,
      branchId: actor.branchId,
      eywaBindingId: null,
      ...operationalClassWhere(),
    },
    select: { id: true },
  });
  if (!target) return null;
  const student = await db.student.create({
    data: {
      ...(id ? { id } : {}),
      classId,
      branchId: actor.branchId,
      name,
      phoneLast4: phone ? phone.replace(/[^0-9]/g, "").slice(-4) : null,
    },
  });
  await recordAudit({
    userId: actor.id,
    actorId: actor.id,
    action: "student.register",
    outcome: "success",
    details: { studentId: student.id, classId },
  });
  return student;
}
