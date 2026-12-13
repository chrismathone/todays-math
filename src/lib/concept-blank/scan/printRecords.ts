import "server-only";
import {
  printHistorySchema,
  printRecordsSchema,
} from "@/contracts/conceptBlankPrint.contract";
import { ScanAccessError, type ScanSql } from "./database";
import { scanTeacher, type ScanIdentity } from "./issuance";
import { printClasses } from "./printAccess";
import { authorizedPrintBatch } from "./printBatch";
import { printBatchSubmissionRows } from "./records";

/** 발행 스위치를 닫은 뒤에도 재인쇄할 수 있게 한다. 새 표가 없는 판에서는 옛 발행 표만 조회한다. */
export async function hasPrintedAssignments(sql: ScanSql, teacherId: string) {
  const found = await sql.query(
    "SELECT 1 AS found FROM concept_blank_printed_sheet WHERE user_id=$1::uuid AND layout ? 'printBatchId' LIMIT 1",
    [teacherId],
  );
  return found.length > 0;
}

type Entry = {
  id: string;
  created_at: Date;
  title: string;
  class_name: string;
  teacher: string;
  student_count: number;
  spare_count: number;
  variants: boolean;
};
const presentation = (row: Entry) => ({
  id: row.id,
  createdAt: row.created_at.toISOString(),
  title: row.title,
  className: row.class_name,
  teacher: row.teacher,
  studentCount: row.student_count,
  spareCount: row.spare_count,
  variants: row.variants,
});
const header = `SELECT b.id,b.created_at,b.class_name,b.student_count,b.spare_count,b.variants,
 u.name AS teacher,COALESCE(NULLIF(btrim(p.snapshot #>> '{selection,title}'),''),'개념 백지') AS title
 FROM concept_blank_print_batch b JOIN concept_blank_printed_sheet p ON p.print_batch_id=b.id AND p.print_version=1
 JOIN "user" u ON u.id=b.user_id`;

/** 인쇄 이력은 현재도 볼 수 있는 반에서 내가 발행한 묶음만 검색한다. */
export async function listPrintHistory(
  actor: ScanIdentity,
  sql: ScanSql,
  q: string,
  offset: number,
) {
  if (actor.kind !== "teacher")
    throw new ScanAccessError("교사만 인쇄한 지면을 찾을 수 있습니다.");
  const viewer = await scanTeacher(sql, actor.id);
  const classes = await printClasses(sql, viewer, { write: false });
  if (!classes.length) return { items: [], hasMore: false };
  const rows = await sql.query<Entry>(
    `${header}
  WHERE b.user_id=$1::uuid AND (b.branch_id IS NULL OR b.branch_id=$2::uuid OR $3::boolean)
   AND b.class_id=ANY($4::uuid[])
   AND strpos(lower(b.class_name || ' ' || COALESCE(p.snapshot #>> '{selection,title}','개념 백지')),lower($5::text))>0
  ORDER BY b.created_at DESC,b.id DESC LIMIT 51 OFFSET $6::integer`,
    [
      viewer.id,
      viewer.branchId ?? null,
      !!viewer.isSuperAdmin,
      classes.map((c) => c.id),
      q.trim(),
      offset,
    ],
  );
  return printHistorySchema.parse({
    items: rows.slice(0, 50).map(presentation),
    hasMore: rows.length > 50,
  });
}

export async function readPrintRecords(
  actor: ScanIdentity,
  id: string,
  sql: ScanSql,
) {
  const { batch, visible } = await authorizedPrintBatch(actor, id, sql);
  const [entry] = await sql.query<Entry>(`${header} WHERE b.id=$1::uuid`, [id]);
  if (!entry) throw new ScanAccessError("인쇄 묶음을 찾을 수 없습니다.", 404);
  const assignments = await sql.query<{
    ordinal: number;
    student_id: string | null;
    student_name: string | null;
    submission_id: string | null;
    version: number;
  }>(
    `
   SELECT a.ordinal,a.student_id,a.student_name,s.id AS submission_id,p.print_version AS version
   FROM concept_blank_print_assignment a JOIN concept_blank_printed_sheet p ON p.id=a.printed_sheet_id
   LEFT JOIN concept_blank_scan_submission s ON s.assignment_id=a.id
   WHERE a.batch_id=$1::uuid ORDER BY a.ordinal`,
    [id],
  );
  const records = await printBatchSubmissionRows(actor, batch.id, sql);
  const byStudent = new Map(records.map((row) => [row.student.id, row]));
  const bySubmission = new Map(assignments.map((a) => [a.submission_id, a]));
  const assigned = new Set(assignments.map((a) => a.student_id));
  const rows = assignments.flatMap((a) => {
    if (!a.student_id) return [];
    const record = byStudent.get(a.student_id) ?? null;
    if (!visible.has(a.student_id) && record?.access !== "summary") return [];
    const actual = record ? bySubmission.get(record.submissionId) : undefined;
    return [
      {
        name: record?.student.name ?? a.student_name,
        ordinal: a.ordinal,
        spare: !!actual && !actual.student_id,
        copy: actual?.ordinal ?? a.ordinal,
        version: actual?.version ?? a.version,
        record,
      },
    ];
  });
  // 여분으로 제출한 배정 학생은 원래 순서에 한 번만 표시한다.
  const extras = records.flatMap((record) => {
    const actual = bySubmission.get(record.submissionId);
    if (!actual || assigned.has(record.student.id)) return [];
    return [
      {
        name: record.student.name,
        ordinal: null,
        spare: true,
        copy: actual.ordinal,
        version: actual.version,
        record,
      },
    ];
  });
  return printRecordsSchema.parse({
    ...presentation(entry),
    rows: [...rows, ...extras],
  });
}
