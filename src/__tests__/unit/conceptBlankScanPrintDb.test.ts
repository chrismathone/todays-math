// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import {
  beginScanSubmission,
  loadScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import { hasPrintedAssignments } from "@/lib/concept-blank/scan/printRecords";
import { getScanIssueView } from "@/lib/concept-blank/scan/issuance";

const migration = "20261213120000_concept_blank_print_assignment";
let l: Awaited<ReturnType<typeof openScanTestDb>>;
let w: Awaited<ReturnType<typeof scanWorld>>;
const batch = randomUUID(),
  sheet = randomUUID(),
  fixed = randomUUID(),
  spare = randomUUID(),
  other = randomUUID();
const hash = "f".repeat(64);
const addAssignment = (
  id: string,
  ordinal: number,
  kind: string,
  student: string | null,
  pages = [{ part: "student", number: 1, html: "<section>예시</section>" }],
  rosterOrdinal: number | null = null,
) =>
  l.db.query(
    `INSERT INTO concept_blank_print_assignment(id,batch_id,printed_sheet_id,ordinal,kind,student_id,student_name,student_pages,pages_sha256,roster_ordinal) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::int,$5::text,$6::uuid,$7::text,$8::jsonb,$9::text,$10::int)`,
    [
      id,
      batch,
      sheet,
      ordinal,
      kind,
      student,
      student ? "강하린" : null,
      JSON.stringify(pages),
      hash,
      rosterOrdinal,
    ],
  );
const submit = (
  a: string | null,
  s: string,
  method: string | null,
  id = randomUUID(),
) =>
  l.db.query(
    `INSERT INTO concept_blank_scan_submission(id,printed_sheet_id,student_id,captured_teacher_id,request_id,assignment_id,print_batch_id,name_match_method) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7::uuid,$8::text)`,
    [id, sheet, s, w.userA, randomUUID(), a, a ? batch : null, method],
  );
beforeAll(async () => {
  l = await openScanTestDb({ before: migration });
  w = await scanWorld(l);
}, 60_000);
afterAll(async () => {
  await l?.pg.close();
});

it("새 표가 없는 판의 발행·조회·제출을 유지하고 적용 후에도 옛 행과 새 요청을 구별한다", async () => {
  const { db } = l;
  const old = await beginScanSubmission(
    w.student,
    { printedSheetId: w.issued.id, requestId: randomUUID() },
    db,
  );
  expect(
    (await getScanIssueView(w.teacher, w.issued.id, db)).students,
  ).toHaveLength(1);
  expect((await loadScanSubmission(w.student, old.id, db)).row.student_id).toBe(
    w.studentA,
  );
  expect(await hasPrintedAssignments(db, w.userA)).toBe(false);
  const ddl = readFileSync(
    "prisma/migrations/" + migration + "/migration.sql",
    "utf8",
  );
  await l.pg.exec(ddl);
  expect((await loadScanSubmission(w.student, old.id, db)).row).toMatchObject({
    assignment_id: null,
    print_batch_id: null,
  });
  expect(
    await beginScanSubmission(
      w.student,
      { printedSheetId: w.issued.id, requestId: randomUUID() },
      db,
    ),
  ).toEqual(old);
  await db.query(
    `INSERT INTO student(id,class_id,name,updated_at) VALUES ($1::uuid,$2::uuid,'나도윤',CURRENT_TIMESTAMP)`,
    [other, w.classA],
  );
  await db.query(
    `INSERT INTO concept_blank_print_batch(id,user_id,branch_id,class_id,class_name,request_id,request_sha256,student_count,spare_count,variants,print_name) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'솔빛반',$5::uuid,$6::text,1,1,false,true)`,
    [batch, w.userA, w.branchId, w.classA, randomUUID(), hash],
  );
  await db.query(
    `INSERT INTO concept_blank_printed_sheet(id,user_id,created_by,branch_id,request_id,snapshot,layout,render_artifact,artifact_sha256,print_batch_id,print_version)
 SELECT $1::uuid,user_id,created_by,branch_id,$2::uuid,snapshot,layout || jsonb_build_object('printBatchId',$3::uuid),render_artifact,artifact_sha256,$3::uuid,1 FROM concept_blank_printed_sheet WHERE id=$4::uuid`,
    [sheet, randomUUID(), batch, w.issued.id],
  );
  await expect(
    addAssignment(randomUUID(), 1, "assigned", null),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    addAssignment(randomUUID(), 2, "spare", w.studentA),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    addAssignment(randomUUID(), 1, "assigned", w.studentA, undefined, 0),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    addAssignment(randomUUID(), 2, "spare", null, undefined, 3),
  ).rejects.toMatchObject({ code: "23514" });
  for (const page of [
    { part: "key", number: 1, html: "<section>채점표</section>" },
    { part: "student", number: 2, html: "<section>쪽이 다름</section>" },
    { part: "student", number: 1, html: "" },
  ]) {
    await expect(
      addAssignment(randomUUID(), 1, "assigned", w.studentA, [page]),
    ).rejects.toMatchObject({ code: "23514" });
  }
  await expect(
    addAssignment(
      "00000000-0000-1000-8000-000000000001",
      1,
      "assigned",
      w.studentA,
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    db.query(
      `INSERT INTO concept_blank_printed_sheet(id,user_id,created_by,branch_id,request_id,snapshot,layout,render_artifact,artifact_sha256,print_batch_id,print_version)
    SELECT $1::uuid,user_id,created_by,branch_id,$2::uuid,snapshot,layout,render_artifact,artifact_sha256,print_batch_id,2 FROM concept_blank_printed_sheet WHERE id=$3::uuid`,
      [randomUUID(), randomUUID(), sheet],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await addAssignment(fixed, 1, "assigned", w.studentA);
  await addAssignment(spare, 2, "spare", null);
  expect(await hasPrintedAssignments(db, w.userA)).toBe(true);
  expect(await hasPrintedAssignments(db, w.userB)).toBe(false);
  await expect(
    addAssignment(randomUUID(), 1, "assigned", w.studentA),
  ).rejects.toMatchObject({ code: "23505" });
  await expect(
    db.query(
      "UPDATE concept_blank_print_assignment SET student_id=$1::uuid WHERE id=$2::uuid",
      [other, fixed],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    db.query(
      "UPDATE concept_blank_print_batch SET spare_count=2 WHERE id=$1::uuid",
      [batch],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(submit(null, w.studentA, null)).rejects.toMatchObject({
    code: "23514",
  });
  await expect(submit(fixed, other, "assigned-qr")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(
    submit(fixed, w.studentA, "teacher-picked"),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(submit(spare, other, "assigned-qr")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(
    db.query(
      `INSERT INTO concept_blank_scan_name_capture(id,printed_sheet_id,teacher_id,request_id,photo,assignment_id) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,'{}'::jsonb,$5::uuid)`,
      [randomUUID(), sheet, w.userA, randomUUID(), fixed],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  const sub = randomUUID();
  await submit(fixed, w.studentA, "assigned-qr", sub);
  const insertContext = (id: string, method: string) =>
    db.query(
      `INSERT INTO concept_blank_scan_submission_context(submission_id,student_id,student_link_method,context_basis,class_basis) VALUES($1::uuid,$2::uuid,$3::text,'recorded','none')`,
      [id, w.studentA, method],
    );
  await expect(insertContext(old.id, "assigned-qr")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(insertContext(sub, "teacher-selected")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(
    db.query(
      `UPDATE concept_blank_scan_submission SET student_id=$2::uuid WHERE id=$1::uuid`,
      [sub, other],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(submit(spare, w.studentA, "name-exact")).rejects.toMatchObject({
    code: "23505",
  });
  await submit(spare, other, "teacher-picked");
  await expect(submit(spare, other, "name-exact")).rejects.toMatchObject({
    code: "23505",
  });
  await db.query(
    `INSERT INTO concept_blank_scan_submission_context(submission_id,student_id,student_link_method,context_basis,class_basis) VALUES($1::uuid,$2::uuid,'assigned-qr','recorded','none')`,
    [sub, w.studentA],
  );
  expect(
    await db.query(
      "SELECT student_link_method FROM concept_blank_scan_submission_context WHERE submission_id=$1::uuid",
      [sub],
    ),
  ).toEqual([{ student_link_method: "assigned-qr" }]);
});
