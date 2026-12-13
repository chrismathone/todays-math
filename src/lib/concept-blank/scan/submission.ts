import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  scanCorrectionInputSchema,
  scanOverrideInputSchema,
  scanPhotoInputSchema,
  scanStartInputSchema,
  scanSubmissionViewSchema,
  type ScanSubmissionView,
  type ScanCorrectionInput,
  type ScanOverrideInput,
  type ScanPhotoInput,
  type ScanStartInput,
} from "@/contracts/conceptBlankScanApi.contract";
import {
  SCAN_PUBLISHED_STATES,
  scanReadTagsOf,
  type ScanSubmissionState,
} from "@/contracts/conceptBlankScan.contract";
import {
  scanSheetSpotPagesSchema,
  type ScanIssuedLayout,
} from "@/contracts/conceptBlankScanIssued.contract";
import {
  SCAN_CORNERS_MISSING,
  scanRegistrationSchema,
} from "@/contracts/conceptBlankScanPhoto.contract";
import { scanDatabaseError, type ScanDatabase, type ScanSql } from "./database";
import {
  ScanAccessError,
  scanSubmissionAccess,
  type ScanIdentity,
} from "./issuance";
import {
  checkCancelledStart,
  rememberScanStart,
  touchScanStart,
  existingAssignmentSubmission,
  loadScanAssignment,
  removeEmptyScanStart,
} from "./assignment";
import {
  beginPhotoAttempt,
  inspectWithDeadline,
  markPhotoUpload,
  confirmPhotoUpload,
  failPhotoAttempt,
} from "./photoAttempt";
import { inspectScanPhoto } from "./photo.server";
import { prepareScanPhoto } from "./flatten.server";
import type { ScanPhotoStorage } from "./storage.server";
import { toStudentScanSnapshot } from "./snapshot";
import {
  scanGradeUnit,
  scanManualReviewReason,
  scanModelRowMissing,
} from "./reviewCause";

export type ScanSubmissionRow = {
  assignment_id?: string | null;
  print_batch_id?: string | null;
  id: string;
  printed_sheet_id: string;
  student_id: string;
  written_name: string | null;
  written_name_status: "read" | "uncertain" | "unreadable" | "blank" | null;
  name_match_result: string | null;
  name_match_method: string | null;
  captured_student_id: string | null;
  captured_teacher_id: string | null;
  state: ScanSubmissionState;
  revision: number;
  job_id: string | null;
  job_kind: "read" | "grade" | null;
  job_started_at: Date | null;
  job_waiting: boolean;
  job_actor: (ScanIdentity & { markup?: boolean }) | null;
  last_error: string | null;
  graded_at: Date | null;
};
export type ScanPhotoRow = {
  id: string;
  submission_id: string;
  page_number: number;
  version: number;
  is_current: boolean;
  bucket: string;
  object_key: string;
  content_sha256: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  registration: unknown;
  created_at: Date;
  expires_at: Date;
  used_at: Date | null;
  delete_requested_at: Date | null;
  deleted_at: Date | null;
};
export type ScanReadRow = {
  id: string;
  photo_id: string;
  slot_id: string;
  status: "read" | "blank" | "uncertain" | "unreadable";
  text: string;
  /** 읽는 모델이 본 표지 — NULL 은 2026-12-07 표지 칸이 서기 전의 읽기 */
  tags: unknown;
};
export type ScanCorrectionRow = {
  id: string;
  read_id: string;
  slot_id: string;
  resolution: "text" | "blank" | "review";
  text: string;
  student_actor_id: string | null;
  teacher_actor_id: string | null;
  sequence: number;
  created_at: Date;
};
export type ScanGradeRow = {
  id: string;
  target_id: string;
  label: "correct" | "partial" | "incorrect" | "review";
  reason: string;
  directly_entered: boolean;
  origin: "rule" | "model" | "teacher";
  sequence: number;
  created_at: Date;
  evidence: { readIds: string[]; correctionIds: string[] };
  /** 자동 채점이 판정을 돌려주지 않음 — NULL 은 2026-12-07 칸이 서기 전의 판정 */
  model_row_missing: boolean | null;
};
export const SCAN_UNUSED_PHOTO_DAYS = 7;
export const SCAN_USED_PHOTO_DAYS = 30;
export const scanPublished = (row: Pick<ScanSubmissionRow, "state">) =>
  SCAN_PUBLISHED_STATES.includes(row.state);
export const scanPhotoAvailable = (photo: ScanPhotoRow, now = new Date()) =>
  !photo.deleted_at && !photo.delete_requested_at && photo.expires_at > now;
export function assertScanRevision(row: ScanSubmissionRow, revision: number) {
  if (row.revision !== revision)
    throw new ScanAccessError(
      "다른 요청에서 답안이 바뀌었습니다. 최신 상태를 다시 확인해 주세요.",
      409,
    );
}
export function assertScanEditable(row: ScanSubmissionRow) {
  if (scanPublished(row))
    throw new ScanAccessError(
      "이미 공개된 답안은 학생이 고칠 수 없습니다. 교사에게 확인을 요청해 주세요.",
      409,
    );
  if (row.job_id)
    throw new ScanAccessError("읽기·채점 중에는 답안을 고칠 수 없습니다.", 409);
}

/** Call with lock=true only inside a transaction. Every mutation locks this same parent. */
export async function loadScanSubmission(
  actor: ScanIdentity,
  id: string,
  sql: ScanSql,
  lock = false,
) {
  const [row] = await sql
    .query<ScanSubmissionRow>(
      `SELECT * FROM concept_blank_scan_submission WHERE id=$1::uuid${lock ? " FOR UPDATE" : ""}`,
      [z.uuid().parse(id)],
    )
    .catch(scanDatabaseError);
  if (!row) throw new ScanAccessError("답안을 찾을 수 없습니다.", 404);
  const access = await scanSubmissionAccess(
    actor,
    row.printed_sheet_id,
    row.student_id,
    sql,
    row.assignment_id,
  );
  return { row, ...access };
}
export async function scanEvidence(sql: ScanSql, submissionId: string) {
  const photos = await sql.query<ScanPhotoRow>(
    `SELECT * FROM concept_blank_scan_photo WHERE submission_id=$1::uuid AND is_current ORDER BY page_number`,
    [submissionId],
  );
  const readings = await sql.query<ScanReadRow>(
    `SELECT r.* FROM concept_blank_scan_read r JOIN concept_blank_scan_photo p ON p.id=r.photo_id WHERE r.submission_id=$1::uuid AND p.is_current ORDER BY p.page_number,r.slot_id`,
    [submissionId],
  );
  const corrections = await sql.query<ScanCorrectionRow>(
    `SELECT c.* FROM concept_blank_scan_correction c JOIN concept_blank_scan_read r ON r.id=c.read_id JOIN concept_blank_scan_photo p ON p.id=r.photo_id WHERE c.submission_id=$1::uuid AND p.is_current ORDER BY c.sequence`,
    [submissionId],
  );
  const grades = await sql.query<ScanGradeRow>(
    `SELECT * FROM concept_blank_scan_grade WHERE submission_id=$1::uuid ORDER BY sequence,created_at,id`,
    [submissionId],
  );
  return { photos, readings, corrections, grades };
}

/** 수동 중단은 촬영을 시작한 교사와 배정 부가 모두 일치해야 한다. */
export async function cancelEmptyAssignedSubmission(
  actor: ScanIdentity,
  id: string,
  assignmentId: string,
  db: ScanDatabase,
) {
  if (actor.kind !== "teacher")
    throw new ScanAccessError("촬영을 시작한 교사만 중단할 수 있습니다.");
  return db
    .transaction(async (tx) => {
      const { row, assignment } = await loadScanSubmission(actor, id, tx, true);
      if (
        row.captured_teacher_id !== actor.id ||
        assignment?.kind !== "assigned" ||
        assignment.id !== assignmentId
      )
        throw new ScanAccessError("촬영한 교사와 배정 지면을 확인해 주세요.");
      if (!(await removeEmptyScanStart(tx, id, "cancel")))
        throw new ScanAccessError(
          "사진을 확인 중이거나 저장한 사진이 있습니다. 같은 지면에서 답안을 확인해 주세요.",
          409,
        );
      return { id };
    })
    .catch(scanDatabaseError);
}

export async function beginScanSubmission(
  actor: ScanIdentity,
  input: ScanStartInput,
  db: ScanDatabase,
) {
  const parsed = scanStartInputSchema.parse(input);
  return db
    .transaction(async (tx) => {
      const assignment = parsed.assignmentId
        ? await loadScanAssignment(tx, parsed.assignmentId)
        : null;
      if (
        assignment &&
        (assignment.printedSheetId !== parsed.printedSheetId ||
          (assignment.studentId &&
            parsed.studentId &&
            parsed.studentId !== assignment.studentId))
      )
        throw new ScanAccessError(
          "배정된 학생지를 확인해 주세요. 여분은 첫 쪽 이름을 읽고 연결합니다.",
        );
      // 교사는 여분에서 이름 확인을 건너뛰어 새 제출을 시작할 수 없다. 기존 부는 열람 검사 후 재개한다.
      const readSpare =
        assignment?.kind === "spare" && actor.kind === "teacher";
      const [held] = readSpare
        ? await tx.query<{ student_id: string }>(
            "SELECT student_id FROM concept_blank_scan_submission WHERE assignment_id=$1::uuid FOR UPDATE",
            [assignment.id],
          )
        : [];
      if (
        readSpare &&
        (!held || (parsed.studentId && parsed.studentId !== held.student_id))
      )
        throw new ScanAccessError("여분은 첫 쪽 이름을 읽고 연결합니다.");
      const studentId =
        assignment?.studentId ??
        held?.student_id ??
        parsed.studentId ??
        (actor.kind === "student" ? actor.id : undefined);
      if (!studentId)
        throw new ScanAccessError("촬영 전에 학생을 골라 주세요.", 400);
      await scanSubmissionAccess(
        actor,
        parsed.printedSheetId,
        studentId,
        tx,
        parsed.assignmentId,
      );
      await checkCancelledStart(tx, parsed.requestId, parsed.assignmentId);
      const opened = async (id: string) => {
        if (assignment) {
          await rememberScanStart(tx, parsed.requestId, id);
          await touchScanStart(tx, id);
        }
        return { id };
      };
      const existing = (mode: "start" | "race") =>
        assignment
          ? existingAssignmentSubmission(tx, assignment, studentId, mode)
          : existingScanSubmission(tx, parsed.printedSheetId, studentId);
      const byRequest = () =>
        tx.query<ScanSubmissionRow>(
          `SELECT * FROM concept_blank_scan_submission WHERE request_id=$1::uuid FOR UPDATE`,
          [parsed.requestId],
        );
      let [row] = await byRequest();
      if (!row) {
        // 사진 유무와 관계없이 같은 부는 이어 열고, 다른 부의 빈 촬영은 만료를 검사한다.
        const current = await existing("start");
        if (current) return opened(current);
        if (readSpare)
          throw new ScanAccessError("여분은 첫 쪽 이름을 읽고 연결합니다.");
        await tx.query(
          `INSERT INTO concept_blank_scan_submission (id,printed_sheet_id,student_id,captured_student_id,captured_teacher_id,request_id${assignment ? ",assignment_id,print_batch_id,name_match_method" : ""}) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid${assignment ? ",$7::uuid,$8::uuid,$9::text" : ""}) ON CONFLICT DO NOTHING`,
          [
            randomUUID(),
            parsed.printedSheetId,
            studentId,
            actor.kind === "student" ? actor.id : null,
            actor.kind === "teacher" ? actor.id : null,
            parsed.requestId,
            ...(assignment
              ? [
                  assignment.id,
                  assignment.batchId,
                  assignment.kind === "assigned"
                    ? "assigned-qr"
                    : "student-account",
                ]
              : []),
          ],
        );
        [row] = await byRequest();
        if (!row) {
          // 같은 순간 다른 요청이 먼저 만들었다 — 그 제출을 연다.
          const raced = await existing("race");
          if (raced) return opened(raced);
        }
      }
      if (
        !row ||
        row.printed_sheet_id !== parsed.printedSheetId ||
        (row.assignment_id ?? null) !== (parsed.assignmentId ?? null) ||
        row.student_id !== studentId ||
        // 배정지는 위에서 현재 부와 학생의 열람 권한을 확인했다. 촬영자와 취소 권한은 바꾸지 않는다.
        (!assignment &&
          (actor.kind === "student"
            ? row.captured_student_id
            : row.captured_teacher_id) !== actor.id)
      )
        throw new ScanAccessError(
          "같은 요청으로 다른 제출을 만들 수 없습니다.",
          409,
        );
      return opened(row.id);
    })
    .catch(scanDatabaseError);
}

/** 이 시험지 · 이 학생의 제출(하나뿐이다 — DB 유일 색인 `cb_scan_sheet_student`). */
export async function existingScanSubmission(
  sql: ScanSql,
  printedSheetId: string,
  studentId: string,
  except?: string,
) {
  const [row] = await sql.query<{ id: string }>(
    `SELECT id FROM concept_blank_scan_submission WHERE printed_sheet_id=$1::uuid AND student_id=$2::uuid${except ? " AND id<>$3::uuid" : ""}`,
    except ? [printedSheetId, studentId, except] : [printedSheetId, studentId],
  );
  return row?.id;
}

export const SCAN_ALREADY_SUBMITTED =
  "이 학생은 이 시험지를 이미 제출했습니다. 기존 답안에서 확인해 주세요.";

/**
 * 문항 번호를 인쇄한 자리 — 발행 때 잰 것, 없으면(2026-12-04 20:09 전 발행) 곁 표에 다시 재어 적은 것.
 * 둘 다 없으면 빈 목록 — 사진 위 ○·△·× 는 첫 답 칸 곁에 쓴다.
 */
async function questionSpots(
  sql: ScanSql,
  printedSheetId: string,
  layout: ScanIssuedLayout,
) {
  const students = layout.pages.filter((page) => page.part === "student");
  const measuredLater = students.some((page) => !page.questions?.length)
    ? await sql
        .query<{ pages: unknown }>(
          `SELECT pages FROM concept_blank_printed_sheet_spot WHERE printed_sheet_id=$1::uuid`,
          [printedSheetId],
        )
        .then(([row]) => (row ? scanSheetSpotPagesSchema.parse(row.pages) : []))
    : [];
  return students.flatMap((page) =>
    (page.questions?.length
      ? page.questions
      : (measuredLater.find((p) => p.number === page.number)?.questions ?? [])
    ).flatMap((q) =>
      q.number
        ? [{ page: page.number, questionId: q.questionId, ...q.number }]
        : [],
    ),
  );
}

/** 값의 칸 몇을 뺀 얕은 복사 — 새 칸을 모르는 옛 화면의 응답을 지을 때 쓴다. */
export const scanWithoutKeys = <T extends object, K extends keyof T>(
  value: T,
  keys: readonly K[],
) =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([key]) => !(keys as readonly PropertyKey[]).includes(key),
    ),
  ) as Omit<T, K>;

/**
 * 새 칸(읽기 표지 · 판정 응답 없음 · 교사 확인 문항)을 묻지 않은 화면에는 그 전 꼴 그대로 — 그 전 판 화면의 계약은 모르는 칸을
 * 거절해서 배포 전에 열어 둔 탭이 «새로고침» 오류로 막힌다(Codex 검토 · `SCAN_REVIEW_BASIS_HEADER`).
 */
export function scanViewForClient(
  view: ScanSubmissionView,
  basis: boolean,
): ScanSubmissionView {
  if (basis) return view;
  return {
    ...view,
    readings: view.readings.map((read) => scanWithoutKeys(read, ["tags"])),
    grades: view.grades.map((grade) =>
      scanWithoutKeys(grade, ["modelRowMissing", "manualReview"]),
    ),
  };
}

export async function getScanSubmission(
  actor: ScanIdentity,
  id: string,
  db: ScanDatabase,
  now = new Date(),
) {
  return db
    .transaction(async (tx) => {
      const { row, issue, student } = await loadScanSubmission(
        actor,
        id,
        tx,
        true,
      );
      const evidence = await scanEvidence(tx, id);
      if (
        row.assignment_id &&
        row.state === "capturing" &&
        !evidence.photos.length
      )
        await touchScanStart(tx, id);
      const spots = await questionSpots(tx, issue.id, issue.layout);
      const targets = new Map(
        issue.snapshot.pages.flatMap((page) =>
          page.targets.map((target) => [target.id, { page, target }] as const),
        ),
      );
      return scanSubmissionViewSchema.parse({
        id: row.id,
        printedSheetId: issue.id,
        ...(row.name_match_method === "assigned-qr"
          ? { studentLinkMethod: "assigned-qr" }
          : {}),
        ...(row.assignment_id ? { assignmentId: row.assignment_id } : {}),
        student: {
          id: student.id,
          name: student.name,
          className: student.className,
        },
        writtenName: row.written_name_status
          ? {
              text: row.written_name ?? "",
              status: row.written_name_status,
              result: row.name_match_result ?? "none",
              method:
                row.name_match_method ??
                (row.captured_student_id
                  ? "student-account"
                  : "teacher-selected"),
            }
          : null,
        canChangeStudent:
          actor.kind === "teacher" &&
          row.name_match_method !== "assigned-qr" &&
          !row.captured_student_id &&
          !scanPublished(row),
        role: actor.kind,
        state: row.state,
        revision: row.revision,
        job: row.job_id
          ? {
              kind: row.job_kind,
              startedAt: row.job_started_at!.toISOString(),
              waiting: row.job_waiting,
            }
          : null,
        lastError: row.last_error,
        snapshot: toStudentScanSnapshot(issue.snapshot),
        questionSpots: spots,
        photos: evidence.photos.map((p) => ({
          id: p.id,
          page: p.page_number,
          version: p.version,
          width: p.width,
          height: p.height,
          registration: scanRegistrationSchema.parse(p.registration),
          available: scanPhotoAvailable(p, now),
          expiresAt: p.expires_at.toISOString(),
        })),
        readings: evidence.readings.map((r) => ({
          id: r.id,
          photoId: r.photo_id,
          slotId: r.slot_id,
          status: r.status,
          text: r.text,
          tags: r.tags == null ? null : scanReadTagsOf(r.tags),
        })),
        corrections: evidence.corrections.map((c) => ({
          id: c.id,
          readId: c.read_id,
          slotId: c.slot_id,
          resolution: c.resolution,
          text: c.text,
          directlyEntered: true,
          by: c.student_actor_id ? "student" : "teacher",
          sequence: c.sequence,
          at: c.created_at.toISOString(),
        })),
        grades: scanPublished(row)
          ? evidence.grades.map((g) => {
              const found = targets.get(g.target_id);
              if (!found)
                throw new Error("저장된 판정 대상을 확인해야 합니다.");
              const { page, target } = found;
              const unit = scanGradeUnit(page, target);
              return {
                id: g.id,
                targetId: g.target_id,
                page: page.number,
                questionId: target.questionId,
                slotIds: target.slotIds,
                unit,
                label: g.label,
                reason: g.reason,
                directlyEntered: g.directly_entered,
                origin: g.origin,
                modelRowMissing: scanModelRowMissing(g),
                manualReview:
                  scanManualReviewReason(page, target) !== undefined,
                sequence: g.sequence,
                at: g.created_at.toISOString(),
              };
            })
          : [],
      });
    })
    .catch(scanDatabaseError);
}

export async function addScanPhoto(
  actor: ScanIdentity,
  id: string,
  input: ScanPhotoInput,
  deps: {
    db: ScanDatabase;
    storage: ScanPhotoStorage;
    origin: string;
    now?: () => Date;
  },
) {
  const parsed = scanPhotoInputSchema.parse(input),
    now = deps.now?.() ?? new Date();
  const photoId = randomUUID();
  const initial = await deps.db
    .transaction(async (tx) => {
      const data = await loadScanSubmission(actor, id, tx, true);
      assertScanRevision(data.row, parsed.revision);
      assertScanEditable(data.row);
      if (data.assignment) {
        await beginPhotoAttempt(tx, id, photoId);
        await touchScanStart(tx, id);
      }
      return data;
    })
    .catch(scanDatabaseError);
  const assigned = !!initial.assignment;
  let transfer: { bucket: string; key: string } | undefined;
  const inspect = async () => {
    const inspected = await inspectScanPhoto(parsed.imageDataUrl, {
      printedSheetId: initial.issue.id,
      assignmentId: initial.row.assignment_id ?? undefined,
      pageCount: initial.issue.snapshot.pageCount,
      origin: deps.origin,
      layout: initial.issue.layout,
    });
    const page = initial.issue.layout.pages.find(
      (p) => p.part === "student" && p.number === inspected.qr.page,
    )!;
    const prepared = await prepareScanPhoto(inspected, page);
    const registration = prepared.registration;
    // 네 모서리 표식이 다 찍힌 사진만 받는다 — 아니면 다시 찍게 한다(원장님 2026-12-03).
    if (registration.status !== "matched")
      throw new ScanAccessError(SCAN_CORNERS_MISSING, 400);

    return { prepared, inspected };
  };
  try {
    const { prepared, inspected } = await (assigned
      ? inspectWithDeadline(inspect)
      : inspect());
    const registration = prepared.registration;
    const objectKey = `${initial.issue.userId}/${id}/${photoId}`;
    const writePhoto = async (tx: ScanSql) => {
      const [version] = await tx.query<{ next: number }>(
        `SELECT COALESCE(MAX(version),0)+1 AS next FROM concept_blank_scan_photo WHERE submission_id=$1::uuid AND page_number=$2::int`,
        [id, inspected.qr.page],
      );
      await tx.query(
        `INSERT INTO concept_blank_scan_photo(id,submission_id,page_number,version,is_current,bucket,object_key,content_sha256,mime_type,width,height,registration,created_at,expires_at) VALUES($1::uuid,$2::uuid,$3::int,$4::int,false,$5::text,$6::text,$7::text,$8::text,$9::int,$10::int,$11::jsonb,$12::timestamptz,$13::timestamptz)`,
        [
          photoId,
          id,
          inspected.qr.page,
          version.next,
          deps.storage.bucket,
          objectKey,
          prepared.hash,
          prepared.mime,
          prepared.width,
          prepared.height,
          JSON.stringify(registration),
          now.toISOString(),
          new Date(
            now.getTime() + SCAN_UNUSED_PHOTO_DAYS * 86400_000,
          ).toISOString(),
        ],
      );
    };
    const stagedRevision = await deps.db
      .transaction(async (tx) => {
        const { row } = await loadScanSubmission(actor, id, tx, true);
        assertScanRevision(row, parsed.revision);
        assertScanEditable(row);
        if (assigned) {
          await markPhotoUpload(
            tx,
            id,
            photoId,
            deps.storage.bucket,
            objectKey,
          );
          return row.revision;
        }
        // 옛 지면은 새 표가 없어도 전송 전에 기존 방식으로 정리 대상을 남긴다.
        await writePhoto(tx);
        await tx.query(
          "UPDATE concept_blank_scan_submission SET revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid",
          [id],
        );
        return row.revision + 1;
      })
      .catch(scanDatabaseError);
    if (assigned) transfer = { bucket: deps.storage.bucket, key: objectKey };
    await deps.storage.upload(objectKey, prepared.bytes, prepared.mime);
    await deps.db
      .transaction(async (tx) => {
        const { row } = await loadScanSubmission(actor, id, tx, true);
        assertScanRevision(row, stagedRevision);
        assertScanEditable(row);
        if (assigned) {
          await confirmPhotoUpload(tx, id, photoId);
          await writePhoto(tx);
        }
        await tx.query(
          `UPDATE concept_blank_scan_photo SET is_current=false WHERE submission_id=$1::uuid AND page_number=$2::int AND is_current`,
          [id, inspected.qr.page],
        );
        await tx.query(
          `UPDATE concept_blank_scan_photo SET is_current=true WHERE id=$1::uuid`,
          [photoId],
        );
        if (inspected.qr.page === 1)
          await tx.query(
            `UPDATE concept_blank_scan_submission SET written_name=NULL,written_name_status=NULL,name_match_result=NULL WHERE id=$1::uuid`,
            [id],
          );
        await tx.query(
          `UPDATE concept_blank_scan_submission SET state='capturing',revision=revision+1,last_error=NULL,updated_at=clock_timestamp() WHERE id=$1::uuid`,
          [id],
        );
      })
      .catch(scanDatabaseError);

    return { photoId, page: inspected.qr.page };
  } catch (error) {
    if (assigned)
      await failPhotoAttempt(deps.db, id, photoId, transfer).catch(
        scanDatabaseError,
      );
    throw error;
  }
}

export async function correctScanAnswer(
  actor: ScanIdentity,
  id: string,
  input: ScanCorrectionInput,
  db: ScanDatabase,
) {
  const parsed = scanCorrectionInputSchema.parse(input);
  return db
    .transaction(async (tx) => {
      const { row } = await loadScanSubmission(actor, id, tx, true);
      assertScanRevision(row, parsed.revision);
      assertScanEditable(row);
      if (row.state !== "checking")
        throw new ScanAccessError(
          "사진 읽기를 마친 뒤 답을 확인해 주세요.",
          409,
        );
      const evidence = await scanEvidence(tx, id);
      if (
        !evidence.readings.some(
          (r) => r.id === parsed.readId && r.slot_id === parsed.slotId,
        )
      )
        throw new ScanAccessError(
          "현재 사진의 읽은 답이 아닙니다. 최신 상태를 확인해 주세요.",
          409,
        );
      const [sequence] = await tx.query<{ next: number }>(
        `SELECT COALESCE(MAX(sequence),0)+1 AS next FROM concept_blank_scan_correction WHERE submission_id=$1::uuid`,
        [id],
      );
      await tx.query(
        `INSERT INTO concept_blank_scan_correction(id,submission_id,read_id,slot_id,resolution,text,directly_entered,student_actor_id,teacher_actor_id,sequence) VALUES($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text,$6::text,true,$7::uuid,$8::uuid,$9::int)`,
        [
          randomUUID(),
          id,
          parsed.readId,
          parsed.slotId,
          parsed.resolution,
          parsed.text,
          actor.kind === "student" ? actor.id : null,
          actor.kind === "teacher" ? actor.id : null,
          sequence.next,
        ],
      );
      await tx.query(
        `UPDATE concept_blank_scan_submission SET revision=revision+1,last_error=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid`,
        [id],
      );
      return { revision: row.revision + 1 };
    })
    .catch(scanDatabaseError);
}

export async function overrideScanGrade(
  actor: ScanIdentity,
  id: string,
  input: ScanOverrideInput,
  db: ScanDatabase,
) {
  if (actor.kind !== "teacher")
    throw new ScanAccessError("공개 뒤에는 교사만 판정을 고칠 수 있습니다.");
  const parsed = scanOverrideInputSchema.parse(input);
  return db
    .transaction(async (tx) => {
      const { row, issue } = await loadScanSubmission(actor, id, tx, true);
      assertScanRevision(row, parsed.revision);
      if (!scanPublished(row))
        throw new ScanAccessError("공개된 판정만 고칠 수 있습니다.", 409);
      if (
        !issue.snapshot.pages.some((p) =>
          p.targets.some((t) => t.id === parsed.targetId),
        )
      )
        throw new ScanAccessError("이 지면의 판정 대상이 아닙니다.", 400);
      const [previous] = await tx.query<ScanGradeRow>(
        `SELECT * FROM concept_blank_scan_grade WHERE submission_id=$1::uuid AND target_id=$2::text ORDER BY sequence DESC LIMIT 1`,
        [id, parsed.targetId],
      );
      if (!previous)
        throw new ScanAccessError("처음 판정을 확인한 뒤 고쳐 주세요.", 409);
      await tx.query(
        `INSERT INTO concept_blank_scan_grade(id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,teacher_id) VALUES($1::uuid,$2::uuid,$3::text,$4::int,$5::text,$6::text,$7::boolean,$8::jsonb,'teacher',$9::uuid)`,
        [
          randomUUID(),
          id,
          parsed.targetId,
          previous.sequence + 1,
          parsed.label,
          parsed.reason,
          previous.directly_entered,
          JSON.stringify(previous.evidence),
          actor.id,
        ],
      );
      await tx.query(
        `UPDATE concept_blank_scan_submission SET state='teacher-corrected',revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid`,
        [id],
      );
      return { revision: row.revision + 1 };
    })
    .catch(scanDatabaseError);
}
