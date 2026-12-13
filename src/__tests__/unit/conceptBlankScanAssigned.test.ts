// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, it, expect } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import {
  assignmentWorld,
  saveTestScanPhoto,
} from "../helpers/conceptBlankAssignment";
import {
  listScanRecords,
  scanRecordSummary,
} from "@/lib/concept-blank/scan/records";
import {
  getScanAssignmentView,
  getScanIssueView,
  readIssuedScanArtifact,
} from "@/lib/concept-blank/scan/issuance";
import {
  beginScanSubmission,
  getScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import {
  changeScanStudent,
  saveScanWrittenName,
} from "@/lib/concept-blank/scan/name";
import { startScanNameCapture } from "@/lib/concept-blank/scan/nameCapture";
import { scanLinkMethod } from "@/lib/concept-blank/scan/submissionContext";
import { scanNameMethodSchema } from "@/contracts/conceptBlankScanName.contract";
let l: Awaited<ReturnType<typeof openScanTestDb>>;
let w: Awaited<ReturnType<typeof assignmentWorld>>;
beforeAll(async () => {
  l = await openScanTestDb();
  w = await assignmentWorld(l);
}, 60000);
afterAll(async () => l?.pg.close());
const fixed = () => ({
  printedSheetId: w.sheet,
  assignmentId: w.assigned,
  requestId: randomUUID(),
});
it("교사와 본인에게만 배정 학생 한 명을 보여 주고 다른 부의 제출은 숨긴다", async () => {
  const view = await getScanAssignmentView(w.teacher, w.assigned, l.db);
  expect(view.students).toEqual([
    { id: w.studentA, name: "강하린", className: "솔빛반" },
  ]);
  expect(view.assignment).toMatchObject({
    kind: "assigned",
    id: w.assigned,
    ordinal: 1,
  });
  expect(
    (await getScanAssignmentView(w.student, w.assigned, l.db)).students,
  ).toEqual(view.students);
  for (const actor of [
    { kind: "teacher" as const, id: w.userB },
    { kind: "student" as const, id: w.other },
  ]) {
    await expect(
      getScanAssignmentView(actor, w.assigned, l.db),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      beginScanSubmission(actor, fixed(), l.db),
    ).rejects.toMatchObject({ status: 403 });
  }
});
it("옛 주소·학생 바꿔치기·이름 판독으로 배정을 우회할 수 없다", async () => {
  await expect(
    getScanIssueView(w.teacher, w.sheet, l.db),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    readIssuedScanArtifact(w.teacher, w.sheet, "both", l.db),
  ).rejects.toMatchObject({ status: 403 });
  for (const input of [
    { ...fixed(), studentId: w.other },
    { ...fixed(), assignmentId: undefined, studentId: w.studentA },
    { ...fixed(), printedSheetId: w.issued.id, studentId: w.studentA },
    { ...fixed(), assignmentId: w.spare, studentId: w.other },
  ]) {
    await expect(
      beginScanSubmission(w.teacher, input, l.db),
    ).rejects.toMatchObject({ status: 403 });
  }
  await expect(
    startScanNameCapture(
      w.teacher,
      { ...fixed(), imageDataUrl: "불러오지 않을 사진" },
      { db: l.db, origin: "https://math.example", storage: null! },
    ),
  ).rejects.toMatchObject({ status: 403 });
});
it("배정된 학생을 서버가 결정하고 같은 부를 재개한다. 채점 전에도 이관·이름 저장을 막는다", async () => {
  const start = await beginScanSubmission(w.teacher, fixed(), l.db);
  await saveTestScanPhoto(l.db, start.id);
  expect(await beginScanSubmission(w.student, fixed(), l.db)).toEqual(start);
  const view = await getScanSubmission(w.teacher, start.id, l.db);
  expect(view).toMatchObject({
    assignmentId: w.assigned,
    student: { id: w.studentA },
    writtenName: null,
    canChangeStudent: false,
  });
  expect(
    (await getScanAssignmentView(w.teacher, w.assigned, l.db)).submissions.map(
      (row) => row.id,
    ),
  ).toEqual([start.id]);
  expect(
    (await getScanAssignmentView(w.teacher, w.spare, l.db)).submissions,
  ).toEqual([]);
  await expect(
    changeScanStudent(
      w.teacher,
      start.id,
      { studentId: w.other, revision: 0 },
      l.db,
    ),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    saveScanWrittenName(
      w.teacher,
      start.id,
      { text: "나도윤", status: "read" },
      l.db,
    ),
  ).rejects.toMatchObject({ status: 403 });
  const today = new Date(Date.now() + 9 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  const { items } = await listScanRecords(
    w.teacher,
    { by: "student", studentId: w.studentA, limit: 10, from: today, to: today },
    l.db,
  );
  expect(items.find((i) => i.submissionId === start.id)).toMatchObject({
    studentLinkMethod: "assigned-qr",
  });
  await l.db.query(
    "UPDATE concept_blank_scan_submission SET state='graded',graded_at=CURRENT_TIMESTAMP WHERE id=$1::uuid",
    [start.id],
  );
  expect(
    (await scanRecordSummary(w.teacher, start.id, l.db)).record,
  ).toMatchObject({ studentLinkMethod: "assigned-qr" });
  expect(view).toMatchObject({ studentLinkMethod: "assigned-qr" });
  const [row] = await l.db.query<{
    name_match_method: string;
    captured_student_id: string | null;
  }>(
    "SELECT name_match_method,captured_student_id FROM concept_blank_scan_submission WHERE id=$1::uuid",
    [start.id],
  );
  expect(scanLinkMethod(row)).toBe("assigned-qr");
  expect(scanNameMethodSchema.safeParse(row.name_match_method).success).toBe(
    true,
  );
  await expect(
    beginScanSubmission(w.student, { ...fixed(), assignmentId: w.spare }, l.db),
  ).rejects.toMatchObject({ status: 409 });
});
it("운영이 끝난 반과 수강이 없어진 학생은 배정지와 기록을 전체 열람할 수 없다", async () => {
  await beginScanSubmission(w.teacher, fixed(), l.db);
  await l.db.query(
    "UPDATE \"class\" SET closed_at=(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') - interval '1 minute' WHERE id=$1::uuid",
    [w.classA],
  );
  await expect(
    getScanAssignmentView(w.teacher, w.assigned, l.db),
  ).rejects.toMatchObject({ status: 403 });
  const today = new Date(Date.now() + 9 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  const list = async () =>
    (
      await listScanRecords(
        w.teacher,
        {
          by: "sheet",
          printedSheetId: w.sheet,
          from: today,
          to: today,
          limit: 10,
        },
        l.db,
      )
    ).items;
  expect((await list()).some((row) => row.access === "full")).toBe(false);
  await l.db.query('UPDATE "class" SET closed_at=NULL WHERE id=$1::uuid', [
    w.classA,
  ]);
  expect((await list()).some((row) => row.access === "full")).toBe(true);
  await l.db.query(
    "UPDATE student SET source_status='withdrawn' WHERE id=$1::uuid",
    [w.studentA],
  );
  expect((await list()).some((row) => row.access === "full")).toBe(false);
  await l.db.query(
    "UPDATE student SET eywa_withdrawn_at=CURRENT_TIMESTAMP WHERE id=$1::uuid",
    [w.studentA],
  );
  await expect(
    getScanAssignmentView(w.teacher, w.assigned, l.db),
  ).rejects.toMatchObject({ status: 403 });
});
