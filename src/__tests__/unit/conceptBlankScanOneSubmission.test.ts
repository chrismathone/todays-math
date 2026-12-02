// @vitest-environment node
/**
 * 개념 백지 사진 채점 — 시험지 하나 · 학생 하나에 제출은 하나 (원장님 2026-12-02 «1번으로»).
 *
 * 채점하면 답이 보인다. 같은 시험지를 다시 찍어 새 제출을 만들 수 있으면, 본 답을 옮겨 적고
 * 다시 채점받을 수 있다. 그래서 다시 찍으면 새로 만들지 않고 처음 제출을 연다. 판독이 틀린 것은
 * 교사가 이유를 적어 고친다(이미 있는 길). DB 의 유일 색인이 마지막 문을 지킨다.
 */
import { afterAll, beforeAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { nextScanSheet, scanWorld } from "../helpers/conceptBlankScanFixture";
import { beginScanSubmission } from "@/lib/concept-blank/scan/submission";
import { changeScanStudent } from "@/lib/concept-blank/scan/name";

let local: Awaited<ReturnType<typeof openScanTestDb>>;
beforeAll(async () => {
  local = await openScanTestDb();
}, 60_000);
afterAll(async () => {
  await local?.pg.close();
});

const rows = async (sheet: string) =>
  (
    await local.db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM concept_blank_scan_submission WHERE printed_sheet_id=$1::uuid`,
      [sheet],
    )
  )[0].n;

it("opens the first submission when the same student starts the same sheet again", async () => {
  const world = await scanWorld(local);
  const sheet = world.issued.id;
  const first = await beginScanSubmission(
    world.student,
    { printedSheetId: sheet, requestId: randomUUID() },
    local.db,
  );
  // 학생이 QR 을 다시 찍든, 교사가 그 학생을 골라 찍든 같은 제출이다.
  const again = await beginScanSubmission(
    world.student,
    { printedSheetId: sheet, requestId: randomUUID() },
    local.db,
  );
  const byTeacher = await beginScanSubmission(
    world.teacher,
    {
      printedSheetId: sheet,
      studentId: world.studentA,
      requestId: randomUUID(),
    },
    local.db,
  );
  expect(again.id).toBe(first.id);
  expect(byTeacher.id).toBe(first.id);
  expect(await rows(sheet)).toBe(1);

  // 채점이 끝난 뒤에도 마찬가지 — 새 제출 · 새 채점이 생기지 않는다.
  await local.db.query(
    `UPDATE concept_blank_scan_submission SET state='graded',graded_at=CURRENT_TIMESTAMP WHERE id=$1::uuid`,
    [first.id],
  );
  const afterGrade = await beginScanSubmission(
    world.student,
    { printedSheetId: sheet, requestId: randomUUID() },
    local.db,
  );
  expect(afterGrade.id).toBe(first.id);
  expect(await rows(sheet)).toBe(1);
});

it("grades a reprinted retest sheet as a new submission", async () => {
  // 원장님 2026-12-02 «나»: 다시 인쇄한 재시험지는 같은 고르기라도 새 시험지 · 새 채점이다.
  const world = await scanWorld(local);
  const sheet = world.issued.id;
  const first = await beginScanSubmission(
    world.student,
    { printedSheetId: sheet, requestId: randomUUID() },
    local.db,
  );
  const reprint = await nextScanSheet(local, world);
  expect(reprint.id).not.toBe(sheet);
  const retest = await beginScanSubmission(
    world.student,
    { printedSheetId: reprint.id, requestId: randomUUID() },
    local.db,
  );
  expect(retest.id).not.toBe(first.id);
  expect(await rows(reprint.id)).toBe(1);
});

it("refuses to move a submission onto a student who already has one for that sheet", async () => {
  const world = await scanWorld(local);
  const sheet = world.issued.id;
  const other = randomUUID();
  await local.db.query(
    `INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$2::uuid,'다른 학생',CURRENT_TIMESTAMP)`,
    [other, world.classA],
  );
  await beginScanSubmission(
    world.teacher,
    {
      printedSheetId: sheet,
      studentId: world.studentA,
      requestId: randomUUID(),
    },
    local.db,
  );
  const second = await beginScanSubmission(
    world.teacher,
    { printedSheetId: sheet, studentId: other, requestId: randomUUID() },
    local.db,
  );
  await expect(
    changeScanStudent(
      world.teacher,
      second.id,
      { studentId: world.studentA, revision: 0 },
      local.db,
    ),
  ).rejects.toMatchObject({ status: 409, message: /이미 제출/ });
});

it("keeps the rule in the database itself", async () => {
  const world = await scanWorld(local);
  const insert = () =>
    local.db.query(
      `INSERT INTO concept_blank_scan_submission (id,printed_sheet_id,student_id,captured_student_id,request_id) VALUES($1::uuid,$2::uuid,$3::uuid,$3::uuid,$4::uuid)`,
      [randomUUID(), world.issued.id, world.studentA, randomUUID()],
    );
  await insert();
  await expect(insert()).rejects.toThrow();
});
