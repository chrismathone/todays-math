// @vitest-environment node
import { beforeAll, afterAll, it, expect } from "vitest";
import { managedRoster } from "../helpers/conceptBlankManagedRoster";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { assignmentWorld } from "../helpers/conceptBlankAssignment";
import {
  getScanAssignmentView,
  scanTeacher,
} from "@/lib/concept-blank/scan/issuance";
import {
  printRoster,
  printClasses,
} from "@/lib/concept-blank/scan/printAccess";

let local: Awaited<ReturnType<typeof openScanTestDb>>;
let w: Awaited<ReturnType<typeof assignmentWorld>>;
beforeAll(async () => {
  local = await openScanTestDb();
  w = await assignmentWorld(local);
  await managedRoster(local.db, w);
}, 30000);
afterAll(async () => {
  await local.pg.close();
});
async function roster() {
  return (
    await printRoster(local.db, await scanTeacher(local.db, w.userA), w.classA)
  ).students.map((s) => s.id);
}
async function spare() {
  return (
    await getScanAssignmentView(w.teacher, w.spare, local.db)
  ).students.map((s) => s.id);
}
it("허용 기간·담당·권한 판과 소유 범위가 모두 맞을 때만 에이와 명단을 열고 일반 종료일은 포함한다", async () => {
  expect(await roster()).toEqual([w.studentA, w.other]);
  expect(await spare()).toEqual([w.studentA, w.other]);
  const viewer = await scanTeacher(local.db, w.userA);
  const groups = () => printClasses(local.db, viewer);
  expect(
    await printClasses(local.db, await scanTeacher(local.db, w.userB)),
  ).toEqual([]);
  for (const [change, reset] of [
    [
      "UPDATE class_membership SET role='delegate'",
      "UPDATE class_membership SET role='homeroom'",
    ],
    [
      "UPDATE class_membership SET ends_on=DATE '2000-01-01'",
      "UPDATE class_membership SET ends_on=NULL",
    ],
    [
      "UPDATE class_membership SET revoked_at=now()",
      "UPDATE class_membership SET revoked_at=NULL",
    ],
    [
      "UPDATE class_membership SET capabilities=ARRAY['class:read','student:read']",
      "UPDATE class_membership SET capabilities=ARRAY['class:read','student:read','test:write']",
    ],
    [
      'UPDATE "class" SET permission_revision=4',
      'UPDATE "class" SET permission_revision=3',
    ],
    [
      "UPDATE \"class\" SET closed_at=now() AT TIME ZONE 'UTC'",
      'UPDATE "class" SET closed_at=NULL',
    ],
  ]) {
    await local.db.query(change);
    try {
      expect(await groups(), change).toEqual([]);
    } finally {
      await local.db.query(reset);
    }
  }
  expect(await groups()).toHaveLength(1);
  await local.db.query(
    "UPDATE eywa_binding SET lease_expires_at=(now() AT TIME ZONE 'UTC')-interval '1 day'",
  );
  try {
    await expect(groups()).rejects.toMatchObject({ status: 403 });
  } finally {
    await local.db.query(
      "UPDATE eywa_binding SET lease_expires_at=now()+interval '1 day'",
    );
  }
});
it.each([
  ["휴원", "student_enrollment", "on_hold=true", "on_hold=false"],
  [
    "전반 종료일",
    "student_enrollment",
    "is_transferred=true",
    "is_transferred=false",
  ],
  ["퇴원", "student", "source_status='withdrawn'", "source_status=NULL"],
  ["시험 계정", "student", "is_test=true", "is_test=false"],
])(
  "%s 학생은 배정과 여분 후보 양쪽에서 빠진다",
  async (_case, table, set, reset) => {
    const update = async (s: string) =>
      local.db.query(
        `UPDATE ${table} SET ${s} WHERE ${table === "student" ? "id" : "student_id"}=$1::uuid`,
        [w.studentA],
      );
    await update(set);
    try {
      expect(await roster()).toEqual([w.other]);
      expect(await spare()).toEqual([w.other]);
      await expect(
        getScanAssignmentView(w.teacher, w.assigned, local.db),
      ).rejects.toMatchObject({ status: 403 });
    } finally {
      await update(reset);
    }
  },
);
