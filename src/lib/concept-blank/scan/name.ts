import "server-only";
import type { ScanWrittenName } from "@/contracts/conceptBlankScanName.contract";
import { existingAssignmentSubmission } from "./assignment";
import { scanAssignStudentSchema } from "@/contracts/conceptBlankScanName.contract";
import {
  scanIssueStudents,
  scanSubmissionAccess,
  ScanAccessError,
  type ScanIdentity,
} from "./issuance";
import {
  assertScanEditable,
  assertScanRevision,
  existingScanSubmission,
  loadScanSubmission,
  SCAN_ALREADY_SUBMITTED,
} from "./submission";
import type { ScanDatabase, ScanSql } from "./database";
/** Only canonical Unicode composition and whitespace. No fuzzy/phonetic/case matching. */
export const normalizeScanName = (s: string) =>
  s.normalize("NFC").replace(/\s/gu, "");
/** 명단의 구분 꼬리(«김재윤A» · «김민정2» · «이서연(중2)»)를 뗀 이름 — 고르기 창의 위 순서에만 쓴다(자동 연결은 정확히 같을 때만). */
export const looseScanName = (s: string) => {
  const key = normalizeScanName(s);
  const bare = key.replace(/(?:\([^)]*\)|[A-Za-z0-9_.-])+$/u, "");
  return bare.length >= 2 ? bare : key;
};
/** 한글 음절을 초성·중성·종성 낱자로 푼다 — 손글씨를 잘못 읽는 일은 대개 받침·모음 한 획이다. */
const jamo = (s: string) =>
  [...s].flatMap((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return [ch];
    const parts = [
      `i${Math.floor(code / 588)}`,
      `m${Math.floor((code % 588) / 28)}`,
    ];
    return code % 28 ? [...parts, `f${code % 28}`] : parts;
  });
/** 낱자 단위 편집 거리. */
export function scanNameDistance(a: string, b: string) {
  const x = jamo(normalizeScanName(a)),
    y = jamo(normalizeScanName(b));
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const row = [i];
    for (let j = 1; j <= y.length; j++)
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1),
      );
    prev = row;
  }
  return prev[y.length];
}
/**
 * 읽은 이름과 명단 이름이 «한두 획» 다른가 — 고르기 창의 권하기에만 쓴다(자동 연결은 정확히 같을 때만).
 * 글자 수가 같아야 하고, 두 글자 이름은 낱자 하나 · 세 글자 이상은 둘까지. 같은 이름은 «비슷함»이 아니다.
 */
export function similarScanName(written: string, roster: string) {
  const a = normalizeScanName(written),
    b = looseScanName(roster);
  if (!a || a === b || [...a].length !== [...b].length) return false;
  const d = scanNameDistance(a, b);
  return d > 0 && d <= ([...a].length <= 2 ? 1 : 2);
}
export function matchWrittenScanName(
  name: ScanWrittenName,
  students: readonly { id: string; name: string }[],
) {
  const key = normalizeScanName(name.text);
  const matches = key
    ? students.filter((s) => normalizeScanName(s.name) === key)
    : [];
  const result =
    name.status !== "read" || !matches.length
      ? "none"
      : matches.length === 1
        ? "matched"
        : "ambiguous";
  return {
    result,
    studentId: result === "matched" ? matches[0].id : null,
    candidateIds: matches.map((s) => s.id),
  } as const;
}
export const scanNameCandidates = scanIssueStudents;
export async function saveScanWrittenName(
  actor: ScanIdentity,
  id: string,
  name: ScanWrittenName,
  tx: ScanSql,
) {
  const { row, student } = await loadScanSubmission(actor, id, tx, true);
  if (row.name_match_method === "assigned-qr")
    throw new ScanAccessError("배정지는 손글씨 이름을 읽지 않습니다.");
  const candidates = await scanNameCandidates(
    actor,
    row.printed_sheet_id,
    tx,
    row.assignment_id,
  );
  const result =
    name.status !== "read"
      ? "none"
      : normalizeScanName(name.text) === normalizeScanName(student.name)
        ? matchWrittenScanName(name, candidates).result
        : "mismatch";
  await tx.query(
    `UPDATE concept_blank_scan_submission SET written_name=$2::text,written_name_status=$3::text,name_match_result=$4::text,name_match_method=COALESCE(name_match_method,$5::text) WHERE id=$1::uuid`,
    [
      id,
      name.text,
      name.status,
      result,
      row.captured_student_id ? "student-account" : "teacher-selected",
    ],
  );
}
export async function changeScanStudent(
  actor: ScanIdentity,
  id: string,
  input: { studentId: string; revision: number },
  db: ScanDatabase,
) {
  const parsed = scanAssignStudentSchema.parse(input);
  if (actor.kind !== "teacher")
    throw new ScanAccessError("교사만 답안 주인을 바꿀 수 있습니다.");
  return db.transaction(async (tx) => {
    const { row, assignment } = await loadScanSubmission(actor, id, tx, true);
    if (assignment?.studentId)
      throw new ScanAccessError(
        "배정된 학생을 바꿀 수 없습니다. 본인 지면이나 여분을 사용해 주세요.",
      );
    assertScanRevision(row, parsed.revision);
    assertScanEditable(row);
    if (row.captured_student_id)
      throw new ScanAccessError(
        "학생 계정으로 제출한 답안의 주인은 바꿀 수 없습니다.",
      );
    await scanSubmissionAccess(
      actor,
      row.printed_sheet_id,
      parsed.studentId,
      tx,
      row.assignment_id,
    );
    if (assignment)
      await existingAssignmentSubmission(tx, assignment, parsed.studentId, {
        except: id,
      });
    if (
      await existingScanSubmission(
        tx,
        row.printed_sheet_id,
        parsed.studentId,
        id,
      )
    )
      throw new ScanAccessError(SCAN_ALREADY_SUBMITTED, 409);
    await tx.query(
      `UPDATE concept_blank_scan_submission SET student_id=$2::uuid,name_match_method='teacher-picked',revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid`,
      [id, parsed.studentId],
    );
    if (row.written_name_status)
      await saveScanWrittenName(
        actor,
        id,
        { text: row.written_name ?? "", status: row.written_name_status },
        tx,
      );
    return { revision: row.revision + 1 };
  });
}
