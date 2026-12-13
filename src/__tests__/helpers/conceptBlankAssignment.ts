import type { ScanSql } from "@/lib/concept-blank/scan/database";
import { randomUUID } from "node:crypto";
import type { openScanTestDb } from "./conceptBlankScanDb";
import { scanWorld } from "./conceptBlankScanFixture";
export async function assignmentWorld(
  local: Awaited<ReturnType<typeof openScanTestDb>>,
) {
  const w = await scanWorld(local);
  const { db } = local;
  const batch = randomUUID(),
    sheet = randomUUID(),
    assigned = randomUUID(),
    spare = randomUUID(),
    other = randomUUID();
  await db.query(`UPDATE "class" SET name='솔빛반' WHERE id=$1::uuid`, [
    w.classA,
  ]);
  await db.query(`UPDATE student SET name='강하린' WHERE id=$1::uuid`, [
    w.studentA,
  ]);
  await db.query(
    `INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$2::uuid,'나도윤',CURRENT_TIMESTAMP)`,
    [other, w.classA],
  );
  await db.query(
    `INSERT INTO concept_blank_print_batch(id,user_id,branch_id,class_id,class_name,request_id,request_sha256,student_count,spare_count,variants,print_name) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'솔빛반',$5::uuid,$6::text,1,1,false,true)`,
    [batch, w.userA, w.branchId, w.classA, randomUUID(), "a".repeat(64)],
  );
  await db.query(
    `INSERT INTO concept_blank_printed_sheet(id,user_id,created_by,branch_id,request_id,snapshot,layout,render_artifact,artifact_sha256,print_batch_id,print_version)
 SELECT $1::uuid,user_id,created_by,branch_id,$2::uuid,snapshot,jsonb_set(layout,'{pages,0,classBox}','{"x":162,"y":20,"width":10,"height":4}'::jsonb) || jsonb_build_object('printBatchId',$3::uuid),render_artifact,artifact_sha256,$3::uuid,1 FROM concept_blank_printed_sheet WHERE id=$4::uuid`,
    [sheet, randomUUID(), batch, w.issued.id],
  );
  for (const id of [assigned, spare])
    await db.query(
      `INSERT INTO concept_blank_print_assignment(id,batch_id,printed_sheet_id,ordinal,kind,student_id,student_name,student_pages,pages_sha256) VALUES($1::uuid,$2::uuid,$3::uuid,$4::int,$5::text,$6::uuid,$7::text,$8::jsonb,$9::text)`,
      [
        id,
        batch,
        sheet,
        id === assigned ? 1 : 2,
        id === assigned ? "assigned" : "spare",
        id === assigned ? w.studentA : null,
        id === assigned ? "강하린" : null,
        JSON.stringify([
          { part: "student", number: 1, html: "<section>예시</section>" },
        ]),
        "a".repeat(64),
      ],
    );
  return { ...w, batch, sheet, assigned, spare, other };
}

/** 현재 사진과 첫 업로드 도중의 사진 모두 빈 제출로 보지 않는다. */
export async function saveTestScanPhoto(
  sql: ScanSql,
  submission: string,
  current = true,
) {
  await sql.query(
    `INSERT INTO concept_blank_scan_photo
   (id,submission_id,page_number,version,is_current,bucket,object_key,content_sha256,mime_type,width,height,registration,expires_at)
   VALUES($1::uuid,$2::uuid,1,1,$3::boolean,'시험',$4::text,$5::text,'image/png',700,700,'{"status":"uncertain","version":1,"reason":"모의 촬영"}'::jsonb,now()+interval '1 day')`,
    [randomUUID(), submission, current, randomUUID(), "a".repeat(64)],
  );
}
