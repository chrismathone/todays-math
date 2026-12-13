import "server-only";
import { z } from "zod";
import { withinOwnerScope, type ScopeViewer } from "@/lib/ownerScope";
import { kstRelationshipDay } from "@/lib/eywa/relationPolicy";
import type { ScanSql } from "./database";
import { scanTeacher } from "./issuance";

const LINK_METHODS = new Set([
  "assigned-qr",
  "name-exact",
  "teacher-picked",
  "teacher-selected",
  "student-account",
]);

type SubmissionRow = {
  student_id: string;
  captured_teacher_id: string | null;
  captured_student_id: string | null;
  name_match_method: string | null;
  issuer_id: string;
  sheet_branch_id: string | null;
  is_test: boolean;
  school_level: string | null;
  school_grade: number | null;
  student_branch_id: string | null;
  eywa_binding_id: string | null;
  eywa_student_id: string | null;
  source_epoch: string | null;
};
type ClassRow = {
  id: string;
  name: string;
  grade: string;
  branch_id: string | null;
  user_id: string;
  eywa_class_id: string | null;
  enrollment_id: string | null;
};

export type ScanClassBasis = "single" | "local" | "ambiguous" | "none";

/** 연결 방식 — 화면의 이름 줄(`submission.ts` writtenName.method)과 같은 규칙. */
export function scanLinkMethod(row: {
  name_match_method: string | null;
  captured_student_id: string | null;
}): string {
  if (row.name_match_method && LINK_METHODS.has(row.name_match_method))
    return row.name_match_method;
  return row.captured_student_id ? "student-account" : "teacher-selected";
}

/**
 * 그때 반 — 발행 교사(촬영 교사가 있으면 그 교사도)의 범위에 들고 발행 지점에 속한 «지금 다니는 반»이 하나면 그 반.
 * 여럿이면 고르지 않는다(ambiguous) — 에이와 대표 반 · 가나다순 첫 반은 그때 수업의 증거가 아니다(Codex 협의 (나)).
 */
export function pickScanClass(
  rows: readonly ClassRow[],
  input: {
    managed: boolean;
    sheetBranchId: string | null;
    scopes: readonly ScopeViewer[];
  },
): { basis: ScanClassBasis; row: ClassRow | null } {
  const fits = new Map<string, ClassRow>();
  for (const row of rows) {
    if (input.sheetBranchId && row.branch_id !== input.sheetBranchId) continue;
    if (
      !input.scopes.every((viewer) =>
        withinOwnerScope(viewer, row.user_id, row.branch_id),
      )
    )
      continue;
    if (!fits.has(row.id)) fits.set(row.id, row);
  }
  const found = [...fits.values()];
  if (found.length === 1)
    return { basis: input.managed ? "single" : "local", row: found[0] };
  return { basis: found.length ? "ambiguous" : "none", row: null };
}

/**
 * 답안을 처음 공개하는 트랜잭션에서 그때의 학생 · 반 · 지점 · 에이와 연결을 한 번 적는다(원장님 2026-12-07
 * «채점 기록이 학생에게 남을 수 있게 · 가능한 모든 팩터들로»). 이미 있으면 그대로 둔다 — 다시 채점 · 교사 수정 ·
 * 반 이동 · 동기화가 그때 값을 바꾸지 않는다(표도 UPDATE 를 거절한다).
 */
export async function recordScanSubmissionContext(
  sql: ScanSql,
  submissionId: string,
): Promise<void> {
  const [row] = await sql.query<SubmissionRow>(
    `SELECT s.student_id,s.captured_teacher_id,s.captured_student_id,s.name_match_method,
            p.user_id AS issuer_id,p.branch_id AS sheet_branch_id,
            st.is_test,st.school_level,st.school_grade,st.branch_id AS student_branch_id,
            st.eywa_binding_id,st.eywa_student_id,b.source_epoch
       FROM concept_blank_scan_submission s
       JOIN concept_blank_printed_sheet p ON p.id=s.printed_sheet_id
       JOIN student st ON st.id=s.student_id
       LEFT JOIN eywa_binding b ON b.id=st.eywa_binding_id
      WHERE s.id=$1::uuid`,
    [z.uuid().parse(submissionId)],
  );
  if (!row) throw new Error("맥락을 적을 답안이 없습니다.");
  const managed = row.eywa_binding_id !== null;
  // 수강 규칙은 `scanStudentClassesSql` 과 같다(휴원 포함 · 끝난 수강 · 전출 제외). 테스트 학생도 적는다 — is_test 로 가린다.
  const classes = await sql.query<ClassRow>(
    `SELECT c.id,c.name,c.grade,c.branch_id,c.user_id,c.eywa_class_id,NULL::uuid AS enrollment_id
       FROM student s JOIN "class" c ON c.id=s.class_id
      WHERE s.id=$1::uuid AND s.eywa_binding_id IS NULL AND s.eywa_withdrawn_at IS NULL
     UNION ALL
     SELECT c.id,c.name,c.grade,c.branch_id,c.user_id,c.eywa_class_id,e.id
       FROM student s JOIN student_enrollment e ON e.student_id=s.id JOIN "class" c ON c.id=e.class_id
      WHERE s.id=$1::uuid AND s.eywa_binding_id IS NOT NULL AND s.eywa_withdrawn_at IS NULL
        AND e.ended_at IS NULL AND e.starts_on <= $2::date
        AND (e.ends_on IS NULL OR (NOT e.is_transferred AND e.ends_on >= $2::date) OR (e.is_transferred AND e.ends_on > $2::date))
      ORDER BY 1,7`,
    [row.student_id, kstRelationshipDay()],
  );
  const scopes = [await scanTeacher(sql, row.issuer_id)];
  if (row.captured_teacher_id && row.captured_teacher_id !== row.issuer_id)
    scopes.push(await scanTeacher(sql, row.captured_teacher_id));
  const picked = pickScanClass(classes, {
    managed,
    sheetBranchId: row.sheet_branch_id,
    scopes,
  });
  const c = picked.row;
  await sql.query(
    `INSERT INTO concept_blank_scan_submission_context(
       submission_id,student_id,student_link_method,context_basis,is_test,school_level,school_grade,
       student_branch_id,eywa_binding_id,eywa_source_epoch,eywa_student_id,
       class_basis,class_id,class_name,class_grade,class_branch_id,class_owner_id,eywa_class_id,enrollment_id)
     VALUES($1::uuid,$2::uuid,$3::text,'recorded',$4::boolean,$5::text,$6::int,$7::uuid,$8::uuid,$9::uuid,$10::uuid,
            $11::text,$12::uuid,$13::text,$14::text,$15::uuid,$16::uuid,$17::uuid,$18::uuid)
     ON CONFLICT (submission_id) DO NOTHING`,
    [
      submissionId,
      row.student_id,
      scanLinkMethod(row),
      row.is_test,
      row.school_level,
      row.school_grade,
      row.student_branch_id,
      row.eywa_binding_id,
      row.source_epoch,
      row.eywa_student_id,
      picked.basis,
      c?.id ?? null,
      c?.name ?? null,
      c?.grade ?? null,
      c?.branch_id ?? null,
      c?.user_id ?? null,
      c?.eywa_class_id ?? null,
      c?.enrollment_id ?? null,
    ],
  );
}
