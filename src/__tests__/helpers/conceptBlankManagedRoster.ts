import { randomUUID } from "node:crypto";
import type { ScanSql } from "@/lib/concept-blank/scan/database";
import { kstRelationshipDay } from "@/lib/eywa/relationPolicy";
export async function managedRoster(
  db: ScanSql,
  w: {
    branchId: string;
    userA: string;
    classA: string;
    studentA: string;
    other: string;
  },
) {
  const binding = randomUUID(),
    source = randomUUID(),
    sourceClass = randomUUID(),
    epoch = randomUUID();
  const caps = ["class:read", "student:read", "test:write"];

  await db.query(
    `INSERT INTO eywa_binding (id,tenant_id,target_branch_id,source_epoch,mode,enabled,healthy,lease_expires_at,updated_at)
VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'active',true,true,now()+interval '1 day',now())`,
    [binding, randomUUID(), w.branchId, epoch],
  );
  await db.query(
    `UPDATE "user" SET auth_source='eywa',eywa_user_id=$2::uuid,password_hash=NULL WHERE id=$1::uuid`,
    [w.userA, source],
  );
  await db.query(
    `INSERT INTO eywa_managed_account (id,binding_id,source_user_id,user_id,current_user_id,current_source_user_id,status,source_email,source_name,source_epoch,source_classes,lease_expires_at,updated_at)
VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$4::uuid,$3::uuid,'confirmed','teacher@example.test','이서진',$5::uuid,$6::jsonb,now()+interval '1 day',now())`,
    [
      randomUUID(),
      binding,
      source,
      w.userA,
      epoch,
      JSON.stringify([
        {
          id: sourceClass,
          permissionRevision: "3",
          capabilities: caps,
          validUntil: null,
        },
      ]),
    ],
  );
  await db.query(
    `UPDATE "class" SET eywa_binding_id=$2::uuid,eywa_class_id=$3::uuid,permission_revision=3 WHERE id=$1::uuid`,
    [w.classA, binding, sourceClass],
  );
  await db.query(
    `INSERT INTO class_membership(id,binding_id,source_id,user_id,source_user_id,class_id,role,capabilities)
VALUES($1::uuid,$2::uuid,'담당',$3::uuid,$4::uuid,$5::uuid,'homeroom',$6::text[])`,
    [randomUUID(), binding, w.userA, source, w.classA, caps],
  );
  for (const student of [w.studentA, w.other]) {
    await db.query(
      `UPDATE student SET eywa_binding_id=$2::uuid,eywa_student_id=$3::uuid,branch_id=$4::uuid WHERE id=$1::uuid`,
      [student, binding, randomUUID(), w.branchId],
    );
    await db.query(
      `INSERT INTO student_enrollment(id,binding_id,source_id,student_id,class_id,starts_on,ends_on)
VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,DATE '2021-01-01',$6::date)`,
      [randomUUID(), binding, student, student, w.classA, kstRelationshipDay()],
    );
  }
}
