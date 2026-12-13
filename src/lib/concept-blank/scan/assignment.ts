import "server-only";
import { z } from "zod";
import { ScanAccessError, type ScanSql } from "./database";
import { expirePhotoAttempt } from "./photoAttempt";
import type { ScanIssue } from "./issuance";
import type { ScopeViewer } from "@/lib/ownerScope";
import { printRoster, printClasses } from "./printAccess";

export type ScanAssignment = {
  id: string;
  kind: "assigned" | "spare";
  batchId: string;
  printedSheetId: string;
  ordinal: number;
  rosterOrdinal: number | null;
  classId: string;
  className: string;
  studentId: string | null;
};
export function requireLegacySheet(issue: ScanIssue) {
  if (issue.layout.printBatchId)
    throw new ScanAccessError("학생지에 인쇄된 부별 QR로 다시 열어 주세요.");
}
export async function loadScanAssignment(sql: ScanSql, id: string) {
  const [a] = await sql.query<ScanAssignment>(
    `SELECT a.id,a.kind,a.batch_id AS "batchId",a.printed_sheet_id AS "printedSheetId",
   CASE WHEN a.kind='spare' THEN a.ordinal-b.student_count ELSE a.ordinal END AS ordinal,
   a.roster_ordinal AS "rosterOrdinal",b.class_id AS "classId",b.class_name AS "className",a.student_id AS "studentId"
   FROM concept_blank_print_assignment a JOIN concept_blank_print_batch b ON b.id=a.batch_id
   WHERE a.id=$1::uuid`,
    [z.uuidv4().parse(id)],
  );
  if (!a) throw new ScanAccessError("배정 지면을 찾을 수 없습니다.", 404);
  return a;
}
export async function assignmentForIssue(
  sql: ScanSql,
  issue: ScanIssue,
  id?: string | null,
) {
  if (!id) {
    requireLegacySheet(issue);
    return null;
  }
  if (!issue.layout.printBatchId)
    throw new ScanAccessError("배정된 지면이 다릅니다.");
  const a = await loadScanAssignment(sql, id);
  if (a.printedSheetId !== issue.id || a.batchId !== issue.layout.printBatchId)
    throw new ScanAccessError("배정된 지면이 다릅니다.");
  return a;
}
export async function checkAssignedClass(
  sql: ScanSql,
  a: ScanAssignment,
  viewer: ScopeViewer,
) {
  if (a.studentId) {
    const { students } = await printRoster(sql, viewer, a.classId, false);
    if (!students.some((p) => p.id === a.studentId))
      throw new ScanAccessError("배정된 학생의 현재 수강을 확인해 주세요.");
  } else if (
    !(await printClasses(sql, viewer, { id: a.classId, write: false })).length
  )
    throw new ScanAccessError("운영 반을 다시 확인해 주세요.");
}

/** 마지막 활동으로부터 이 시간보다 더 지난 빈 촬영만 다른 부가 회수한다. */
const EMPTY_CAPTURE_MINUTES = 15;
export class ScanCaptureBusyError extends ScanAccessError {
  constructor() {
    super("다른 화면에서 이 학생의 답안을 찍고 있습니다.", 409);
  }
}
function cancelledStart() {
  return new ScanAccessError(
    "취소한 촬영 요청입니다. 지면에서 다시 시작해 주세요.",
    409,
  );
}

/** 재개한 요청도 같은 제출의 시작 번호다. 제출이 사라져도 번호만 남아 재사용을 막는다. */
export async function rememberScanStart(
  tx: ScanSql,
  requestId: string,
  id: string,
) {
  await tx.query(
    `INSERT INTO concept_blank_scan_start_request(request_id,submission_id)
    VALUES($1::uuid,$2::uuid) ON CONFLICT(request_id) DO NOTHING`,
    [requestId, id],
  );
  // 위 INSERT에서 동시 커밋을 기다렸을 수 있다. 새 문장에서 읽고 다르면 시작 자체를 롤백한다.
  const [saved] = await tx.query<{ submission_id: string | null }>(
    "SELECT submission_id FROM concept_blank_scan_start_request WHERE request_id=$1::uuid",
    [requestId],
  );
  if (!saved?.submission_id) throw cancelledStart();
  if (saved.submission_id !== id)
    throw new ScanAccessError(
      "같은 요청으로 다른 제출을 만들 수 없습니다.",
      409,
    );
}
export async function checkCancelledStart(
  tx: ScanSql,
  requestId: string,
  assignmentId?: string,
) {
  if (!assignmentId) {
    // 옛 지면은 배정 표 도입 전에도 열려야 한다.
    const [table] = await tx.query<{ ready: boolean }>(
      "SELECT to_regclass('public.concept_blank_scan_start_request') IS NOT NULL AS ready",
    );
    if (!table.ready) return;
  }
  const [saved] = await tx.query<{ submission_id: string | null }>(
    "SELECT submission_id FROM concept_blank_scan_start_request WHERE request_id=$1::uuid",
    [requestId],
  );
  if (saved?.submission_id === null) throw cancelledStart();
  if (saved && !assignmentId)
    throw new ScanAccessError(
      "같은 요청으로 다른 제출을 만들 수 없습니다.",
      409,
    );
}
export async function touchScanStart(tx: ScanSql, id: string) {
  await tx.query(
    `UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp()
    WHERE id=$1::uuid AND assignment_id IS NOT NULL AND state='capturing'`,
    [id],
  );
}

/** 부모를 FOR UPDATE로 잠근 뒤 별도 문장에서 검사한다. 저장한 사진·채점 이력은 거두지 않는다. */
export async function removeEmptyScanStart(
  tx: ScanSql,
  id: string,
  reason: "cancel" | "expire",
) {
  await expirePhotoAttempt(tx, id);
  const rows = await tx.query(
    `DELETE FROM concept_blank_scan_submission s
    WHERE s.id=$1::uuid AND s.assignment_id IS NOT NULL
      AND s.state='capturing' AND s.job_id IS NULL AND s.graded_at IS NULL
      AND ($2::int IS NULL OR s.updated_at < clock_timestamp()-$2::int*interval '1 minute')
      AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_photo_attempt a WHERE a.submission_id=s.id)
      AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_photo p WHERE p.submission_id=s.id)
      AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_name_capture n WHERE n.submission_id=s.id)
      AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_grade g WHERE g.submission_id=s.id)
      AND NOT EXISTS (SELECT 1 FROM concept_blank_scan_submission_context c WHERE c.submission_id=s.id)
    RETURNING s.id`,
    [id, reason === "expire" ? EMPTY_CAPTURE_MINUTES : null],
  );
  return rows.length === 1;
}

type AssignmentLookup = { except: string } | "start" | "race";
/** 같은 부를 열 때는 기존 제출만 이어 연다. 주인 변경·동시 시작의 승자도 지우지 않는다. */
async function reservedSubmissions(
  sql: ScanSql,
  a: ScanAssignment,
  studentId: string,
  mode: AssignmentLookup | "name",
) {
  const except = typeof mode === "object" ? mode.except : null;
  const rows = await sql.query<{
    id: string;
    student_id: string;
    assignment_id: string;
    state: string;
  }>(
    `SELECT id,student_id,assignment_id,state
   FROM concept_blank_scan_submission WHERE print_batch_id=$1::uuid
   AND (assignment_id=$2::uuid OR student_id=$3::uuid) AND id IS DISTINCT FROM $4::uuid
   ORDER BY id${except ? "" : " FOR UPDATE"}`,
    [a.batchId, a.id, studentId, except],
  );
  const [prior] = rows;
  if (except || !prior) return rows;
  if (rows.length === 1 && prior.student_id === studentId) {
    if (prior.assignment_id === a.id) return rows;
    if (
      mode !== "race" &&
      (await removeEmptyScanStart(sql, prior.id, "expire"))
    )
      return [];
  }
  if (rows.some((row) => row.state === "capturing"))
    throw new ScanCaptureBusyError();
  return rows;
}

export async function blocksAssignmentCapture(
  sql: ScanSql,
  a: ScanAssignment,
  studentId: string,
) {
  return (await reservedSubmissions(sql, a, studentId, "name")).length > 0;
}

/** 같은 부의 재개만 허용한다. 사진이 있는 다른 부·문제의 제출에는 접근하지 않는다. */
export async function existingAssignmentSubmission(
  sql: ScanSql,
  a: ScanAssignment,
  studentId: string,
  mode: AssignmentLookup,
) {
  const rows = await reservedSubmissions(sql, a, studentId, mode);
  if (rows.some((r) => r.assignment_id !== a.id || r.student_id !== studentId))
    throw new ScanAccessError(
      "이미 제출한 부 또는 학생입니다. 기존 답안을 확인해 주세요.",
      409,
    );
  return rows[0]?.id;
}
