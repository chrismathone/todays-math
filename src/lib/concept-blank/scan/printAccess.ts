import "server-only";
import { OPERATIONAL_CLASS_SQL } from "@/lib/class/operationalClass";
import { accountUsable } from "@/lib/eywa/managedPolicy";
import {
  currentClassGrantAllows,
  kstRelationshipDay,
  membershipAllows,
  type MembershipWindow,
} from "@/lib/eywa/relationPolicy";
import { controlUserSchema } from "@/lib/eywa/sync-contract";
import { withinOwnerScope, type ScopeViewer } from "@/lib/ownerScope";
import { ScanAccessError, type ScanSql } from "./database";
import type { ScanStudent } from "./issuance";

type GrantRow = Parameters<typeof accountUsable>[0] & {
  authSource: string;
  bindingId: string | null;
  sourceClasses: unknown;
};
type Account = Parameters<typeof accountUsable>[1];
type Binding = Parameters<typeof accountUsable>[2];
type GrantInfo = GrantRow &
  Omit<
    Account,
    "sourceEpoch" | "tenantRevocationGeneration" | "leaseExpiresAt"
  > &
  Binding & {
    accountEpoch: string | null;
    accountGeneration: bigint;
    accountLease: Date | null;
  };

/** 권한 갱신은 로그인 계층에서 한다. 조판 뒤에는 같은 저장 트랜잭션 안에서 현행 허용 기간·판을 다시 검사한다. */
async function printGrants(sql: ScanSql, viewer: ScopeViewer, now: Date) {
  const [g] = await sql.query<GrantInfo>(
    `SELECT u.auth_source AS "authSource",u.deleted_at AS "deletedAt",
 u.manual_suspended_at AS "manualSuspendedAt",u.approval_status AS "approvalStatus",u.is_super_admin AS "isSuperAdmin",
 u.is_admin AS "isAdmin",u.branch_id AS "branchId",u.branch_role AS "branchRole",
 a.binding_id AS "bindingId",a.source_classes AS "sourceClasses",a.status,a.current_user_id AS "currentUserId",
 a.block_reasons AS "blockReasons",a.branch_role_override AS "branchRoleOverride",a.source_epoch AS "accountEpoch",
 a.tenant_revocation_generation AS "accountGeneration",a.lease_expires_at AS "accountLease",
 b.target_branch_id AS "targetBranchId",b.retired_at AS "retiredAt",b.mode,b.enabled,b.healthy,
 b.lease_expires_at AS "leaseExpiresAt",b.source_epoch AS "sourceEpoch",b.tenant_revocation_generation AS "tenantRevocationGeneration"
 FROM "user" u LEFT JOIN eywa_managed_account a ON a.current_user_id=u.id LEFT JOIN eywa_binding b ON b.id=a.binding_id WHERE u.id=$1::uuid`,
    [viewer.id],
  );
  if (g && !g.bindingId && g.authSource !== "eywa") return null;
  const classes = controlUserSchema.shape.classes.safeParse(g?.sourceClasses);
  if (
    !g?.bindingId ||
    !classes.success ||
    !accountUsable(
      g,
      {
        ...g,
        sourceEpoch: g.accountEpoch,
        tenantRevocationGeneration: g.accountGeneration,
        leaseExpiresAt: g.accountLease,
      },
      g,
      now.getTime(),
    )
  )
    throw new ScanAccessError("현재 반을 조회할 권한을 확인해 주세요.");
  return {
    bindingId: g.bindingId,
    grants: new Map(classes.data.map((entry) => [entry.id, entry])),
  };
}
type ClassRow = MembershipWindow & {
  id: string;
  name: string;
  grade: string;
  ownerId: string;
  branchId: string | null;
  bindingId: string | null;
  sourceId: string | null;
  revision: bigint;
};
export type PrintClass = { id: string; name: string; grade: string };
export type PrintStudent = {
  id: string;
  name: string;
  enrollmentId: string | null;
};

/**
 * 조판이 끝나 요청 잠금을 얻은 뒤에만 실행한다. 참조 키를 바꾸지 않는
 * 퇴원·휴원·담당 해제 UPDATE와도 충돌해야 하므로 FOR SHARE로 잡는다.
 * 해제된 행을 미리 거르지 않고, 모든 잠금이 돌아온 다음 새 문장에서 유효성을 판정한다.
 */
export async function lockPrintRoster(
  tx: ScanSql,
  teacherId: string,
  classId: string,
  studentIds: string[],
) {
  await tx.query(
    `SELECT
      (SELECT count(*)::int FROM (SELECT b.id FROM eywa_binding b
          JOIN eywa_managed_account a ON a.binding_id=b.id
          WHERE a.current_user_id=$1::uuid FOR SHARE OF b,a) AS managed) AS accounts,
      (SELECT count(*)::int FROM (SELECT id FROM "user" WHERE id=$1::uuid FOR SHARE) AS u) AS teachers,
      (SELECT count(*)::int FROM (SELECT b.id FROM branch b JOIN "user" u ON b.id=u.branch_id
          WHERE u.id=$1::uuid FOR SHARE OF b) AS br) AS branches,
      (SELECT count(*)::int FROM (SELECT id FROM "class" WHERE id=$2::uuid FOR SHARE) AS c) AS classes,
      (SELECT count(*)::int FROM (SELECT id FROM class_membership
          WHERE class_id=$2::uuid AND user_id=$1::uuid ORDER BY id FOR SHARE) AS m) AS memberships,
      (SELECT count(*)::int FROM (SELECT id FROM student
          WHERE id=ANY($3::uuid[]) ORDER BY id FOR SHARE) AS s) AS students,
      (SELECT count(*)::int FROM (SELECT id FROM student_enrollment
          WHERE class_id=$2::uuid AND student_id=ANY($3::uuid[]) ORDER BY id FOR SHARE) AS e) AS enrollments`,
    [teacherId, classId, studentIds],
  );
  const [clock] = await tx.query<{ now: Date }>(
    "SELECT clock_timestamp() AS now",
  );
  return clock.now;
}

/** 명단 조회와 현재 채점 권한의 교집합이다. 관리형 읽기 위임만으로는 출제하지 않는다. */
export async function printClasses(
  sql: ScanSql,
  viewer: ScopeViewer,
  options: { id?: string; write?: boolean; now?: Date } = {},
): Promise<PrintClass[]> {
  const now = options.now ?? new Date();
  const managed = await printGrants(sql, viewer, now);
  const classes = await sql.query<ClassRow>(
    `SELECT c.id,c.name,c.grade,c.user_id AS "ownerId",c.branch_id AS "branchId",
   c.eywa_binding_id AS "bindingId",c.eywa_class_id AS "sourceId",c.permission_revision AS revision,
   m.role,m.starts_on AS "startsOn",m.ends_on AS "endsOn",m.revoked_at AS "revokedAt",m.capabilities
   FROM "class" c LEFT JOIN class_membership m ON m.class_id=c.id AND m.binding_id=c.eywa_binding_id AND m.user_id=$1::uuid
   WHERE ${OPERATIONAL_CLASS_SQL} AND ($2::uuid IS NULL OR c.id=$2::uuid)
     AND (c.user_id=$1::uuid OR c.branch_id=$3::uuid OR $4::boolean) ORDER BY c.name,c.id`,
    [
      viewer.id,
      options.id ?? null,
      viewer.branchId ?? null,
      !!viewer.isSuperAdmin,
    ],
  );
  const required =
    options.write === false
      ? (["class:read", "student:read"] as const)
      : (["class:read", "student:read", "test:write"] as const);
  const result = new Map<string, PrintClass>();
  for (const cls of classes) {
    if (!withinOwnerScope(viewer, cls.ownerId, cls.branchId)) continue;
    if (managed && (!viewer.branchId || viewer.branchId !== cls.branchId))
      continue;
    if (cls.bindingId && !viewer.isSuperAdmin && !viewer.isAdmin) {
      if (
        !managed ||
        cls.bindingId !== managed.bindingId ||
        !cls.sourceId ||
        !cls.role
      )
        continue;
      const source = managed.grants.get(cls.sourceId);
      if (
        !required.every(
          (cap) =>
            membershipAllows(cls, cap, now) &&
            currentClassGrantAllows(
              source,
              cls.sourceId,
              BigInt(cls.revision),
              cap,
              now,
            ),
        )
      )
        continue;
    }
    result.set(cls.id, { id: cls.id, name: cls.name, grade: cls.grade });
  }
  return [...result.values()];
}

export async function printRoster(
  sql: ScanSql,
  viewer: ScopeViewer,
  id: string,
  write = true,
  now = new Date(),
) {
  const [group] = await printClasses(sql, viewer, { id, write, now });
  if (!group)
    throw new ScanAccessError("현재 담당하는 운영 반을 다시 확인해 주세요.");
  const students = (await currentPrintStudents(sql, [id], now)).map(
    ({ id, name, enrollmentId }) => ({ id, name, enrollmentId }),
  );
  return { group, students };
}

/** 전체 답안 열람에도 같은 반·수강 판정을 쓴다. 매개변수는 서버의 SQL 식이다. */
export function printStudentRowsSql(
  classes: string,
  day: string,
  uniqueStudent = false,
) {
  return `SELECT ${uniqueStudent ? "DISTINCT ON (s.id)" : ""} s.id,s.name,c.id AS "classId",c.name AS "className",
       c.user_id AS "ownerId", c.branch_id AS "branchId",e.id AS "enrollmentId"
     FROM student s
     LEFT JOIN student_enrollment e ON e.student_id=s.id AND e.binding_id=s.eywa_binding_id
       AND e.class_id=ANY(${classes}) AND NOT e.on_hold AND e.ended_at IS NULL AND e.starts_on<=${day}
       AND (e.ends_on IS NULL OR (e.is_transferred AND e.ends_on>${day}) OR (NOT e.is_transferred AND e.ends_on>=${day}))
     JOIN "class" c ON c.id=CASE WHEN s.eywa_binding_id IS NULL THEN s.class_id ELSE e.class_id END
     WHERE c.id=ANY(${classes}) AND ${OPERATIONAL_CLASS_SQL}
       AND NOT s.is_test AND s.eywa_withdrawn_at IS NULL AND s.source_status IS DISTINCT FROM 'withdrawn'
       AND ((s.eywa_binding_id IS NULL AND (s.branch_id IS NULL OR s.branch_id=c.branch_id))
         OR (s.eywa_binding_id=c.eywa_binding_id AND s.branch_id=c.branch_id AND s.eywa_student_id IS NOT NULL))
    ${uniqueStudent ? "ORDER BY s.id,c.name,c.id,e.starts_on DESC,e.id" : ""}`;
}

/** 배정 명단과 여분의 이름 후보가 같은 수강 기준을 쓴다. 이미 허용된 반만 전달한다. */
export async function currentPrintStudents(
  sql: ScanSql,
  classIds: string[],
  now = new Date(),
) {
  if (!classIds.length) return [];
  const result = await sql.query<ScanStudent & PrintStudent>(
    printStudentRowsSql("$1::uuid[]", "$2::date", true),
    [classIds, kstRelationshipDay(now)],
  );
  return result.sort(
    (a, b) => a.name.localeCompare(b.name, "ko") || a.id.localeCompare(b.id),
  );
}
