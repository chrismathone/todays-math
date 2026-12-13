import "server-only";
import type { EywaBinding } from "@prisma/client";
import {
  SCAN_PUBLISHED_STATES,
  scanSnapshotSchema,
  type ScanPage,
  type ScanSnapshot,
  type ScanTarget,
} from "@/contracts/conceptBlankScan.contract";
import {
  CONCEPT_BLANK_RECORDS_VERSION,
  eywaConceptBlankRecordDateSchema,
  type EywaConceptBlankRecordDay,
  type EywaConceptBlankRecordsDays,
  type EywaConceptBlankRecordRow,
  type EywaConceptBlankRecordTarget,
} from "@/contracts/eywaConceptBlankRecords.contract";
import { scanTargetSource } from "@/lib/concept-blank/scan/classification";
import { scanDatabase } from "@/lib/concept-blank/scan/database.server";
import { scanPublishedClassifications } from "@/lib/concept-blank/scan/publishedClassification";
import {
  SCAN_NO_MODEL_ROW_REASON,
  scanManualReviewReason,
  scanModelRowMissingSql,
  scanReviewCauses,
  scanSlotNumbers,
} from "@/lib/concept-blank/scan/reviewCause";
import type {
  ScanCorrectionRow,
  ScanGradeRow,
  ScanReadRow,
} from "@/lib/concept-blank/scan/submission";
import { EywaAccessError } from "./managedPolicy";
import {
  requireActiveBinding,
  RESULT_WINDOW_MAX_DAYS,
} from "./managedTestResults";
import { sha256 } from "./sync-contract";

type FeedBinding = Pick<EywaBinding, "id" | "tenantId" | "targetBranchId">;
type FeedGrade = Pick<
  ScanGradeRow,
  "target_id" | "sequence" | "label" | "origin"
> & {
  created_at: string;
  model_row_missing: boolean;
};
type FeedRead = Pick<ScanReadRow, "slot_id" | "status"> & {
  resolution: ScanCorrectionRow["resolution"] | null;
};
type FeedSubmission = {
  submission_id: string;
  source_student_id: string;
  source_class_id: string | null;
  student_link_method: string;
  class_basis: EywaConceptBlankRecordRow["classBasis"];
  submitted_at: Date;
  first_published_at: Date;
  date: string;
  snapshot: unknown;
  grades: FeedGrade[];
  readings: FeedRead[];
};

// One statement reads scope, submissions and verdicts from the same DB snapshot.
// A live binding with no submissions produces a null lateral row. A lost binding produces no row.
const FEED_SQL = `SELECT r.*
  FROM eywa_binding b
  LEFT JOIN LATERAL (
    SELECT s.id AS submission_id, st.eywa_student_id AS source_student_id,
           CASE WHEN ctx.class_basis='single' AND ctx.eywa_source_epoch=b.source_epoch
                THEN ctx.eywa_class_id END AS source_class_id,
           ctx.class_basis, ctx.student_link_method, s.created_at AS submitted_at, s.graded_at AS first_published_at,
           to_char(s.created_at AT TIME ZONE 'Asia/Seoul','YYYY-MM-DD') AS date,
           p.snapshot, grades.rows AS grades,
           CASE WHEN grades.has_slot_review THEN (
             SELECT COALESCE(jsonb_agg(to_jsonb(current_read)), '[]'::jsonb)
             FROM (
               SELECT rd.slot_id,rd.status,(
                 SELECT c.resolution FROM concept_blank_scan_correction c
                 WHERE c.submission_id=s.id AND c.read_id=rd.id
                 ORDER BY c.sequence DESC LIMIT 1
               ) AS resolution
               FROM concept_blank_scan_read rd
               JOIN concept_blank_scan_photo ph ON ph.id=rd.photo_id AND ph.is_current
               WHERE rd.submission_id=s.id
             ) current_read
           ) ELSE '[]'::jsonb END AS readings
      FROM concept_blank_scan_submission s
      JOIN concept_blank_printed_sheet p ON p.id=s.printed_sheet_id AND p.branch_id=b.target_branch_id
      JOIN student st ON st.id=s.student_id AND st.branch_id=b.target_branch_id AND st.eywa_binding_id=b.id
      JOIN concept_blank_scan_submission_context ctx
        ON ctx.submission_id=s.id AND ctx.student_id=s.student_id
        AND ctx.context_basis='recorded' AND ctx.eywa_binding_id=b.id
        AND ctx.eywa_student_id=st.eywa_student_id AND ctx.is_test IS NOT TRUE
      CROSS JOIN LATERAL (
        SELECT COALESCE(jsonb_agg(to_jsonb(latest)), '[]'::jsonb) AS rows,
               bool_or(latest.label='review' AND latest.origin<>'teacher') AS has_slot_review
        FROM (
          SELECT DISTINCT ON (g.target_id) g.target_id,g.sequence,g.label,g.origin,g.created_at,
                 ${scanModelRowMissingSql("g", "$6::text")} AS model_row_missing
            FROM concept_blank_scan_grade g WHERE g.submission_id=s.id
            ORDER BY g.target_id,g.sequence DESC
        ) latest
      ) grades
     WHERE st.eywa_student_id IS NOT NULL AND st.is_test IS FALSE
       AND s.state IN (${SCAN_PUBLISHED_STATES.map((state) => `'${state}'`).join(",")})
       AND s.created_at >= ($4::date::timestamp AT TIME ZONE 'Asia/Seoul')
       AND s.created_at < (($5::date + 1)::timestamp AT TIME ZONE 'Asia/Seoul')
  ) r ON TRUE
 WHERE b.id=$1::uuid AND b.tenant_id=$2::uuid AND b.target_branch_id=$3::uuid
   AND b.retired_at IS NULL AND b.enabled AND b.healthy AND b.mode='active'
   AND b.lease_expires_at > (statement_timestamp() AT TIME ZONE 'UTC')
 ORDER BY r.submission_id`;

function scanLevels(snapshot: ScanSnapshot) {
  const picks = new Map(
    snapshot.selection.pick?.map((pick) => [
      `${pick.form}:${pick.entryKind}:${pick.entryId}`,
      pick,
    ]),
  );
  return (
    page: ScanPage,
    question: ScanPage["questions"][number],
    target: ScanTarget,
  ): Pick<EywaConceptBlankRecordTarget, "level" | "levelBasis"> => {
    if (target.level) return { level: target.level, levelBasis: "frozen" };
    const identity = scanTargetSource(page.form, question, target);
    if (identity) {
      const pick = picks.get(
        `${page.form}:${identity.source}:${identity.rowId}`,
      );
      const section =
        page.form === "recall"
          ? question.sourceId
          : (question.figure?.section ?? target.classification?.section);
      if (pick && (!section || section === pick.blankSectionKey))
        return { level: pick.level, levelBasis: "picked" };
    }
    if (page.form === "figure" && question.figure)
      return { level: question.figure.level, levelBasis: "frozen" };
    return { level: null, levelBasis: "unknown" };
  };
}

function projectSubmission(row: FeedSubmission): EywaConceptBlankRecordRow {
  const snapshot = scanSnapshotSchema.parse(row.snapshot);
  const classify = scanPublishedClassifications(snapshot);
  const levelOf = scanLevels(snapshot);
  const numbers = scanSlotNumbers(snapshot.pages);
  const reads = new Map(row.readings.map((read) => [read.slot_id, read]));
  const grades = new Map(row.grades.map((grade) => [grade.target_id, grade]));
  const targets: EywaConceptBlankRecordTarget[] = [];
  for (const page of snapshot.pages) {
    const questions = new Map(
      page.questions.map((question) => [question.id, question]),
    );
    for (const target of page.targets) {
      const grade = grades.get(target.id);
      if (!grade) continue;
      const question = questions.get(target.questionId)!;
      const { classification, classificationBasis } = classify(target);
      const causes = scanReviewCauses(
        {
          label: grade.label,
          origin: grade.origin,
          slotIds: target.slotIds,
          modelRowMissing: grade.model_row_missing,
          manual: scanManualReviewReason(page, target) !== undefined,
        },
        (slotId) => reads.get(slotId),
      );
      const slotsByCause = new Map<(typeof causes)[number]["code"], number[]>();
      for (const { code, slotId } of causes) {
        const slots = slotId === null ? target.slotIds : [slotId];
        const found = slotsByCause.get(code) ?? [];
        found.push(...slots.map((id) => numbers.get(id)!));
        slotsByCause.set(code, found);
      }
      targets.push({
        targetId: target.id,
        page: page.number,
        questionNumber: question.number,
        form: page.form,
        targetKind: target.kind,
        section: classification?.section ?? null,
        conceptId: classification?.conceptId ?? null,
        classificationBasis,
        ...levelOf(page, question, target),
        label: grade.label,
        origin: grade.origin,
        sequence: grade.sequence,
        gradedAt: new Date(grade.created_at).toISOString(),
        reviewCause: [...slotsByCause].map(([code, slotNumbers]) => ({
          code,
          slotNumbers: slotNumbers.sort((a, b) => a - b),
        })),
      });
    }
  }
  if (targets.length !== grades.size)
    throw new Error("저장된 판정 대상을 확인해야 합니다.");
  targets.sort(
    (a, b) =>
      a.page - b.page ||
      a.questionNumber - b.questionNumber ||
      (a.targetId < b.targetId ? -1 : a.targetId > b.targetId ? 1 : 0),
  );
  return {
    submissionId: row.submission_id,
    sourceStudentId: row.source_student_id,
    sourceClassId: row.source_class_id,
    classBasis: row.class_basis,
    ...(row.student_link_method === "assigned-qr"
      ? { studentLinkMethod: "assigned-qr" as const }
      : {}),
    submittedAt: row.submitted_at.toISOString(),
    firstPublishedAt: row.first_published_at.toISOString(),
    sheetCode: snapshot.sheetCode,
    targets,
  };
}

const dateText = (date: Date) => date.toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

function parseDate(value: string | null) {
  const result = eywaConceptBlankRecordDateSchema.safeParse(value);
  if (!result.success) throw new EywaAccessError("invalid_date");
  return new Date(`${result.data}T00:00:00.000Z`);
}

async function loadDays(binding: FeedBinding, from: string, to: string) {
  await requireActiveBinding(binding.id);
  const results = await scanDatabase.query<
    FeedSubmission | { submission_id: null }
  >(FEED_SQL, [
    binding.id,
    binding.tenantId,
    binding.targetBranchId,
    from,
    to,
    SCAN_NO_MODEL_ROW_REASON,
  ]);
  if (!results.length) throw new EywaAccessError("binding_inactive");
  const byDay = new Map<string, EywaConceptBlankRecordRow[]>();
  for (const row of results) {
    if (row.submission_id === null) continue;
    const day = byDay.get(row.date) ?? [];
    day.push(projectSubmission(row));
    byDay.set(row.date, day);
  }
  return byDay;
}

function dayFingerprint(
  bindingId: string,
  date: string,
  rows: EywaConceptBlankRecordRow[],
) {
  // Object literal order, explicit nulls and sorted rows/targets define the v1 JSON bytes.
  const payload = {
    schemaVersion: CONCEPT_BLANK_RECORDS_VERSION,
    bindingId,
    date,
    rows,
  } as const;
  return { date, count: rows.length, sha256: sha256(JSON.stringify(payload)) };
}

export async function conceptBlankRecordDays(
  binding: FeedBinding,
  fromText: string | null,
  toText: string | null,
): Promise<EywaConceptBlankRecordsDays> {
  const from = parseDate(fromText);
  const to = parseDate(toText);
  const span = (to.getTime() - from.getTime()) / DAY_MS;
  if (span < 0 || span >= RESULT_WINDOW_MAX_DAYS)
    throw new EywaAccessError("invalid_window");
  const byDay = await loadDays(binding, dateText(from), dateText(to));
  const days = Array.from({ length: span + 1 }, (_, offset) => {
    const date = dateText(new Date(from.getTime() + offset * DAY_MS));
    return dayFingerprint(binding.id, date, byDay.get(date) ?? []);
  });
  return {
    schemaVersion: CONCEPT_BLANK_RECORDS_VERSION,
    bindingId: binding.id,
    from: dateText(from),
    to: dateText(to),
    days,
  };
}

export async function conceptBlankRecordDay(
  binding: FeedBinding,
  requestedDate: string,
): Promise<EywaConceptBlankRecordDay> {
  const date = dateText(parseDate(requestedDate));
  const byDay = await loadDays(binding, date, date);
  const rows = byDay.get(date) ?? [];
  return {
    schemaVersion: CONCEPT_BLANK_RECORDS_VERSION,
    bindingId: binding.id,
    ...dayFingerprint(binding.id, date, rows),
    rows,
  };
}
