import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { OPERATIONAL_CLASS_SQL } from "@/lib/class/operationalClass";
import {
  SCAN_PUBLISHED_STATES,
  scanSnapshotSchema,
  type ScanClassification,
  type ScanPage,
  type ScanTarget,
} from "@/contracts/conceptBlankScan.contract";
import {
  scanRecordsQuerySchema,
  scanRecordSummarySchema,
  type scanRecordChoicesQuerySchema,
  type ScanRecordChoices,
  type ScanRecordRow,
  type ScanRecordsPage,
  type ScanRecordsQuery,
  type ScanRecordSummary,
  type ScanRecordSummaryTarget,
} from "@/contracts/conceptBlankScanRecords.contract";
import { kstRelationshipDay } from "@/lib/eywa/relationPolicy";
import type { ScopeViewer } from "@/lib/ownerScope";
import {
  scanPublishedClassifications,
  type ScanClassificationBasis,
} from "./publishedClassification";
import type { ScanSql } from "./database";
import { printClasses, printStudentRowsSql } from "./printAccess";
import {
  SCAN_NO_MODEL_ROW_REASON,
  scanGradeUnit,
  scanManualReviewReason,
  scanModelRowMissingSql,
  scanReviewCauses,
  scanSlotNumbers,
} from "./reviewCause";
import {
  ScanAccessError,
  scanStudentClassesSql,
  scanTeacher,
  scanTeachers,
  type ScanIdentity,
} from "./issuance";
import {
  scanWithoutKeys,
  type ScanCorrectionRow,
  type ScanGradeRow,
  type ScanReadRow,
  type ScanSubmissionRow,
} from "./submission";

type ChoicesQuery = z.infer<typeof scanRecordChoicesQuerySchema>;

async function recordsViewer(actor: ScanIdentity, sql: ScanSql) {
  if (actor.kind !== "teacher")
    throw new ScanAccessError("교사만 이 작업을 할 수 있습니다.");
  return scanTeacher(sql, actor.id);
}

const viewerValues = (viewer: ScopeViewer) =>
  [
    viewer.id,
    viewer.branchId ?? null,
    viewer.isAdmin === true,
    viewer.isSuperAdmin === true,
  ] as const;

const VIEWER = {
  id: "$1::uuid",
  branchId: "$2::uuid",
  isAdmin: "$3::boolean",
  isSuperAdmin: "$4::boolean",
};
const ISSUER = {
  id: "i.id",
  branchId: 'i."branchId"',
  isAdmin: 'i."isAdmin"',
  isSuperAdmin: 'i."isSuperAdmin"',
};

/** Set-based equivalent of withinOwnerScope. Tested against scanSubmissionAccess. */
function withinScope(scope: typeof VIEWER, owner: string, branch: string) {
  return `(${scope.isSuperAdmin}
    OR (${owner}=${scope.id} AND (${branch} IS NULL OR ${branch}=${scope.branchId}))
    OR (${scope.isAdmin} AND ${branch}=${scope.branchId}))`;
}

async function recordsScope(
  sql: ScanSql,
  viewer: ScopeViewer,
  sheetId?: string,
) {
  const candidates = await sql.query<{ user_id: string; assigned: boolean }>(
    `SELECT p.user_id,bool_or(p.layout ? 'printBatchId') AS assigned FROM concept_blank_printed_sheet p
      WHERE ${withinScope(VIEWER, "p.user_id", "p.branch_id")}
        AND ($5::uuid IS NULL OR p.id=$5::uuid) GROUP BY p.user_id`,
    [...viewerValues(viewer), sheetId ?? null],
  );
  const issuers = await scanTeachers(
    sql,
    candidates.map((row) => row.user_id),
  );
  // 구판 지면만 있는 동안에는 새 표·열을 참조하지 않는다. 권한 만료도 구판 조회까지 막지 않는다.
  const assigned = new Set(
    candidates.filter((c) => c.assigned).map((c) => c.user_id),
  );
  const scopes = new Map<string, string[]>();
  if (assigned.size) {
    const allowed = async (teacher: ScopeViewer) => {
      try {
        return (await printClasses(sql, teacher, { write: false })).map(
          (c) => c.id,
        );
      } catch (error) {
        if (error instanceof ScanAccessError) return [];
        throw error;
      }
    };
    const visible = new Set(await allowed(viewer));
    for (const issuer of issuers) {
      if (!assigned.has(issuer.id)) continue;
      const ids =
        issuer.id === viewer.id
          ? [...visible]
          : (await allowed(issuer)).filter((id) => visible.has(id));
      scopes.set(issuer.id, ids);
    }
  }
  const scoped = issuers.map((i) => ({
    ...i,
    printClasses: scopes.get(i.id) ?? [],
  }));
  return {
    values: [...viewerValues(viewer), JSON.stringify(scoped)],
    assigned: assigned.size > 0,
  };
}

type RecordScope = Awaited<ReturnType<typeof recordsScope>>;
function scopedSheets({ assigned }: RecordScope) {
  const batchJoin = assigned
    ? "LEFT JOIN concept_blank_print_batch b ON b.id=p.print_batch_id"
    : "";
  const allowed = assigned
    ? '(p.print_batch_id IS NULL OR b.class_id=ANY(i."printClasses"))'
    : "NOT (p.layout ? 'printBatchId')";
  return `issuers AS (
    SELECT * FROM jsonb_to_recordset($5::jsonb)
      AS i(id uuid, "branchId" uuid, "isAdmin" boolean, "isSuperAdmin" boolean, "printClasses" uuid[])
  ), sheets AS (
    SELECT p.id,p.user_id,p.snapshot,p.created_at,${SHEET_TITLE} AS title,
      ${assigned ? "b.class_id" : "NULL::uuid"} AS print_class_id
    FROM concept_blank_printed_sheet p JOIN issuers i ON i.id=p.user_id ${batchJoin}
    WHERE ${withinScope(VIEWER, "p.user_id", "p.branch_id")}
      AND ${withinScope(ISSUER, "p.user_id", "p.branch_id")}
      AND ${allowed}
  )`;
}

const SHEET_TITLE = `COALESCE(NULLIF(btrim(p.snapshot #>> '{selection,title}'), ''), '개념 백지')`;

function scopedRecords(
  scope: RecordScope,
  studentPredicate = "TRUE",
  submissionPredicate = "TRUE",
) {
  // Prefer the requested class so the list can filter full rows after resolving access.
  // 배정지는 그 반의 현재 수강생, 여분은 둘 다 열람할 수 있는 반의 현재 수강생이다.
  const eligible = scope.assigned
    ? `AND (p.print_class_id IS NULL OR (
    (sub.name_match_method IS DISTINCT FROM 'assigned-qr' OR sc."classId"=p.print_class_id)
    AND EXISTS (SELECT 1 FROM (${printStudentRowsSql('i."printClasses"', "$6::date")}) eligible
      WHERE eligible.id=sc.id AND eligible."classId"=sc."classId")
  ))`
    : "";
  return `${scopedSheets(scope)}, current_classes AS (
    ${scanStudentClassesSql(
      `${withinScope(VIEWER, "c.user_id", "c.branch_id")} AND ${studentPredicate}`,
      "$6::date",
    )}
  ), records AS (
    SELECT sub.id,sub.student_id,sub.created_at,sub.graded_at,sub.state,sub.name_match_method,
      p.id AS sheet_id,p.title,p.snapshot,
      sc.name AS student_name,sc."className" AS class_name,sc."classId" AS class_id
    FROM concept_blank_scan_submission sub
    JOIN sheets p ON p.id=sub.printed_sheet_id
    JOIN issuers i ON i.id=p.user_id
    JOIN LATERAL (
      SELECT sc.name,sc."className",sc."classId" FROM current_classes sc
      WHERE sc.id=sub.student_id AND ${withinScope(ISSUER, 'sc."ownerId"', 'sc."branchId"')}
      ${eligible}
      ORDER BY (sc."classId" IS NOT DISTINCT FROM $7::uuid) DESC,sc."className",sc."classId"
      LIMIT 1
    ) sc ON TRUE
    WHERE ${submissionPredicate}
  )`;
}

/** The list and student picker share this scope. Detail still uses scanSubmissionAccess. */
function listingRecords(
  scope: RecordScope,
  viewer: ScopeViewer,
  studentPredicate = "TRUE",
  submissionPredicate = "TRUE",
) {
  const managesBranch =
    viewer.isAdmin === true &&
    (viewer.branchRole === "owner" || viewer.branchRole === "manager");
  const summaryScope = {
    ...VIEWER,
    isAdmin: String(managesBranch),
    isSuperAdmin: "FALSE",
  };
  return `${scopedRecords(scope, studentPredicate, submissionPredicate)}, visible_records AS (
    SELECT r.id,r.student_id,r.created_at,r.graded_at,r.state,r.name_match_method,
      r.sheet_id,r.title,r.snapshot,r.student_name,r.class_name,'full' AS access,
      NULL::text AS roster_status
    FROM records r
    WHERE $7::uuid IS NULL OR r.class_id=$7::uuid
    UNION ALL
    SELECT sub.id,sub.student_id,sub.created_at,sub.graded_at,sub.state,sub.name_match_method,
      p.id,${SHEET_TITLE},p.snapshot,s.name,
      CASE WHEN sc."className" IS NOT NULL THEN sc."className"
           WHEN s.source_status='withdrawn' THEN '퇴원'
           WHEN s.eywa_withdrawn_at IS NOT NULL THEN '수학 수강 종료'
           ELSE '현재 반 없음' END,
      'summary',
      CASE WHEN sc."className" IS NOT NULL THEN NULL
           WHEN s.source_status='withdrawn' THEN 'withdrawn'
           WHEN s.eywa_withdrawn_at IS NOT NULL THEN 'math-ended'
           ELSE 'no-class' END
    FROM concept_blank_scan_submission sub
    JOIN concept_blank_printed_sheet p ON p.id=sub.printed_sheet_id
    JOIN student s ON s.id=sub.student_id AND s.branch_id=$2::uuid AND s.is_test IS FALSE
    JOIN concept_blank_scan_submission_context ctx
      ON ctx.submission_id=sub.id AND ctx.student_id=s.id AND ctx.context_basis='recorded'
      AND ctx.student_branch_id=s.branch_id AND ctx.is_test IS NOT TRUE
      AND ctx.eywa_binding_id IS NOT DISTINCT FROM s.eywa_binding_id
    LEFT JOIN eywa_binding b ON b.id=s.eywa_binding_id AND b.target_branch_id=s.branch_id
      AND b.retired_at IS NULL AND b.enabled AND b.healthy AND b.mode='active'
      AND b.lease_expires_at > (statement_timestamp() AT TIME ZONE 'UTC')
    LEFT JOIN LATERAL (
      SELECT sc."className" FROM current_classes sc
      WHERE sc.id=s.id AND ($7::uuid IS NULL OR sc."classId"=$7::uuid)
        AND s.source_status IS DISTINCT FROM 'withdrawn' AND s.eywa_withdrawn_at IS NULL
        AND ${withinScope(summaryScope, 'sc."ownerId"', 'sc."branchId"')}
      ORDER BY sc."className",sc."classId"
      LIMIT 1
    ) sc ON TRUE
    WHERE ${studentPredicate} AND ${submissionPredicate}
      AND ((s.eywa_binding_id IS NULL AND ctx.eywa_source_epoch IS NULL)
           OR ctx.eywa_source_epoch=b.source_epoch)
      AND (sc."className" IS NOT NULL OR (${managesBranch} AND $7::uuid IS NULL))
      -- A class filter can narrow full access, but cannot turn it into summary access.
      AND NOT EXISTS (SELECT 1 FROM records r WHERE r.id=sub.id)
  )`;
}

// Keep the submitted timestamp unwrapped so Postgres can use the date-range index.
const inKstPeriod = (alias: string) =>
  `${alias}.created_at >= ($9::date::timestamp AT TIME ZONE 'Asia/Seoul')
  AND ${alias}.created_at < (($10::date + 1)::timestamp AT TIME ZONE 'Asia/Seoul')`;
const PUBLISHED = `r.state IN (${SCAN_PUBLISHED_STATES.map((state) => `'${state}'`).join(",")})`;
const LATEST_GRADES = `SELECT DISTINCT ON (g.target_id)
    g.id,g.target_id,g.label,g.origin,g.directly_entered,g.sequence,g.created_at
  FROM concept_blank_scan_grade g
  WHERE g.submission_id=r.id AND ${PUBLISHED}
  ORDER BY g.target_id,g.sequence DESC`;

const cursorPosition = z.tuple([z.iso.datetime(), z.uuid()]);
const invalidCursor = () =>
  new ScanAccessError("목록의 다음 쪽을 다시 불러와 주세요.", 400);
/** 세 꼴(`all` · 옛 `student` · 옛 `sheet`)을 학생 · 지면 거르기 둘로 — 없으면 거르지 않는다. */
const queryFilters = (query: ScanRecordsQuery) => ({
  studentId: query.by === "sheet" ? undefined : query.studentId?.toLowerCase(),
  sheetId:
    query.by === "student" ? undefined : query.printedSheetId?.toLowerCase(),
});

function cursorSignature(
  viewerId: string,
  query: ScanRecordsQuery,
  body: string,
) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("채점 기록 커서 서명 설정이 없습니다.");
  const { studentId, sheetId } = queryFilters(query);
  const scope = [
    "concept-blank/scan/records/v2",
    viewerId,
    query.by,
    studentId ?? null,
    sheetId ?? null,
    query.classId?.toLowerCase() ?? null,
    query.from,
    query.to,
  ];
  return createHmac("sha256", secret)
    .update(JSON.stringify(scope))
    .update(".")
    .update(body)
    .digest();
}

function decodeCursor(viewerId: string, query: ScanRecordsQuery) {
  if (!query.cursor) return null;
  const match = /^([\w-]+)\.([\w-]{43})$/.exec(query.cursor);
  if (!match) throw invalidCursor();
  const [, body, encodedSignature] = match;
  const signature = cursorSignature(viewerId, query, body);
  const received = Buffer.from(encodedSignature, "base64url");
  if (
    !timingSafeEqual(signature, received) ||
    signature.toString("base64url") !== encodedSignature
  )
    throw invalidCursor();
  try {
    return cursorPosition.parse(
      JSON.parse(Buffer.from(body, "base64url").toString("utf8")),
    );
  } catch {
    throw invalidCursor();
  }
}

type ListedRecord = Pick<ScanSubmissionRow, "state" | "graded_at"> & {
  id: string;
  access: NonNullable<ScanRecordRow["access"]>;
  roster_status: NonNullable<ScanRecordRow["student"]["rosterStatus"]> | null;
  sheet_id: string;
  title: string;
  student_id: string;
  student_name: string;
  class_name: string;
  context_class_basis:
    NonNullable<ScanRecordRow["student"]["classAtTime"]>["basis"] | null;
  context_class_name: string | null;
  student_link_method: string | null;
  created_at: Date;
  published: boolean;
  total: number;
  saved: number;
  viewable: number;
} & ScanRecordRow["verdicts"];

// One list row. The summary detail reads the same columns for its header.
const RECORD_COLUMNS = `r.id,r.access,r.roster_status,r.sheet_id,r.title,r.student_id,r.student_name,r.class_name,r.created_at,r.graded_at,r.state,
      ${PUBLISHED} AS published, (r.snapshot->>'pageCount')::int AS total, photos.*, verdicts.*,
      COALESCE(ctx.student_link_method,r.name_match_method) AS student_link_method,
      ctx.class_basis AS context_class_basis, ctx.class_name AS context_class_name`;
const RECORD_FROM_PAGE = `FROM page r
    LEFT JOIN concept_blank_scan_submission_context ctx ON ctx.submission_id=r.id
      AND (r.access='full' OR ctx.class_branch_id IS NULL OR ctx.class_branch_id=$2::uuid)
    CROSS JOIN LATERAL (
      SELECT count(*)::int AS saved,
        count(*) FILTER (WHERE p.delete_requested_at IS NULL AND p.expires_at > statement_timestamp())::int AS viewable
      FROM concept_blank_scan_photo p
      WHERE r.access='full' AND p.submission_id=r.id AND p.is_current AND p.deleted_at IS NULL
    ) photos
    CROSS JOIN LATERAL (
      SELECT count(*) FILTER (WHERE g.label='correct')::int AS correct,
        count(*) FILTER (WHERE g.label='partial')::int AS partial,
        count(*) FILTER (WHERE g.label='incorrect')::int AS incorrect,
        count(*) FILTER (WHERE g.label='review')::int AS review,
        count(*) FILTER (WHERE g.label IS NULL)::int AS ungraded
      FROM jsonb_array_elements(r.snapshot->'pages') AS p(page)
      CROSS JOIN LATERAL jsonb_array_elements(p.page->'targets') AS t(target)
      LEFT JOIN (${LATEST_GRADES}) g ON g.target_id=t.target->>'id'
    ) verdicts`;

const recordRow = (row: ListedRecord): ScanRecordRow => ({
  submissionId: row.id,
  ...(row.student_link_method === "assigned-qr"
    ? { studentLinkMethod: "assigned-qr" as const }
    : {}),
  access: row.access,
  printedSheetId: row.sheet_id,
  sheetTitle: row.title,
  student: {
    id: row.student_id,
    name: row.student_name,
    className: row.class_name,
    ...(row.roster_status ? { rosterStatus: row.roster_status } : {}),
    classAtTime: row.context_class_basis
      ? { basis: row.context_class_basis, name: row.context_class_name }
      : null,
  },
  submittedAt: row.created_at.toISOString(),
  gradedAt: row.graded_at?.toISOString() ?? null,
  state: row.state,
  published: row.published,
  pages: { total: row.total, saved: row.saved, viewable: row.viewable },
  verdicts: {
    correct: row.correct,
    partial: row.partial,
    incorrect: row.incorrect,
    review: row.review,
    ungraded: row.ungraded,
  },
});

export async function listScanRecords(
  actor: ScanIdentity,
  query: ScanRecordsQuery,
  sql: ScanSql,
): Promise<ScanRecordsPage> {
  const viewer = await recordsViewer(actor, sql);
  const cursor = decodeCursor(viewer.id, query);
  const { studentId, sheetId } = queryFilters(query);
  const scope = await recordsScope(sql, viewer, sheetId);
  const rows = await sql.query<ListedRecord>(
    `WITH ${listingRecords(
      scope,
      viewer,
      "($8::uuid IS NULL OR s.id=$8::uuid)",
      `($8::uuid IS NULL OR sub.student_id=$8::uuid)
        AND ($14::uuid IS NULL OR sub.printed_sheet_id=$14::uuid) AND ${inKstPeriod("sub")}
        AND ($11::timestamptz IS NULL OR (sub.created_at,sub.id) < ($11::timestamptz,$12::uuid))`,
    )}, page AS (
      SELECT r.* FROM visible_records r
      ORDER BY r.created_at DESC,r.id DESC LIMIT $13::integer
    )
    SELECT ${RECORD_COLUMNS} ${RECORD_FROM_PAGE}
    ORDER BY r.created_at DESC,r.id DESC`,
    [
      ...scope.values,
      kstRelationshipDay(),
      query.classId ?? null,
      studentId ?? null,
      query.from,
      query.to,
      cursor?.[0] ?? null,
      cursor?.[1] ?? null,
      query.limit + 1,
      sheetId ?? null,
    ],
  );
  const items = rows.slice(0, query.limit).map(recordRow);
  const last = items.at(-1);
  if (!last || rows.length <= query.limit) return { items, nextCursor: null };
  const body = Buffer.from(
    JSON.stringify([last.submittedAt, last.submissionId]),
  ).toString("base64url");
  return {
    items,
    nextCursor: `${body}.${cursorSignature(viewer.id, query, body).toString("base64url")}`,
  };
}

type SummaryGrade = Pick<
  ScanGradeRow,
  "target_id" | "label" | "origin" | "directly_entered" | "sequence"
> & { created_at: string; model_row_missing: boolean };
type SummaryRead = Pick<ScanReadRow, "slot_id" | "status"> & {
  resolution: ScanCorrectionRow["resolution"] | null;
  tags: string[] | null;
};

/**
 * 요약 상세 — 목록에 보이는 답안(listingRecords 와 같은 판정)의 문항별 최신 공개 판정. 안 보이는 답안 · 공개 전 답안은 없는 답안과 같은 404.
 * 사진 · 읽은 글 · 직접 입력한 글 · 판정 글 · 첨삭은 읽지도 않는다 — «확인 필요»의 까닭은 읽은 상태 코드 · 읽기 표지와 칸 번호로만 짚는다.
 */
/** 표지를 묻지 않은 화면(그 전 판 — 엄격한 계약)에는 그 전 꼴 그대로(`scanViewForClient` 와 같은 까닭). */
export function scanSummaryForClient(
  summary: ScanRecordSummary,
  basis: boolean,
): ScanRecordSummary {
  if (basis) return summary;
  return {
    ...summary,
    targets: summary.targets.map((target) => ({
      ...target,
      reviewCauses: target.reviewCauses.map((cause) =>
        scanWithoutKeys(cause, ["marks"]),
      ),
    })),
  };
}

export async function scanRecordSummary(
  actor: ScanIdentity,
  submissionId: string,
  sql: ScanSql,
  { classId }: { classId?: string } = {},
): Promise<ScanRecordSummary> {
  const viewer = await recordsViewer(actor, sql);
  const id = z.uuid().safeParse(submissionId);
  const notFound = () => new ScanAccessError("답안을 찾을 수 없습니다.", 404);
  if (!id.success) throw notFound();
  const scope = await recordsScope(sql, viewer);
  const [row] = await sql.query<
    ListedRecord & {
      snapshot: unknown;
      grades: SummaryGrade[];
      readings: SummaryRead[];
    }
  >(
    `WITH ${listingRecords(
      scope,
      viewer,
      "s.id=(SELECT x.student_id FROM concept_blank_scan_submission x WHERE x.id=$8::uuid)",
      "sub.id=$8::uuid",
    )}, page AS (
      SELECT r.* FROM visible_records r WHERE r.id=$8::uuid AND ${PUBLISHED}
    )
    SELECT ${RECORD_COLUMNS}, r.snapshot,
      (SELECT COALESCE(jsonb_agg(to_jsonb(g)), '[]'::jsonb) FROM (
        SELECT DISTINCT ON (g.target_id) g.target_id,g.label,g.origin,g.directly_entered,g.sequence,g.created_at,
          ${scanModelRowMissingSql("g", "$9::text")} AS model_row_missing
        FROM concept_blank_scan_grade g WHERE g.submission_id=r.id
        ORDER BY g.target_id,g.sequence DESC
      ) g) AS grades,
      (SELECT COALESCE(jsonb_agg(to_jsonb(cr)), '[]'::jsonb) FROM (
        SELECT rd.slot_id,rd.status,rd.tags,(
          SELECT c.resolution FROM concept_blank_scan_correction c
          WHERE c.submission_id=r.id AND c.read_id=rd.id
          ORDER BY c.sequence DESC LIMIT 1
        ) AS resolution
        FROM concept_blank_scan_read rd
        JOIN concept_blank_scan_photo ph ON ph.id=rd.photo_id AND ph.is_current
        WHERE rd.submission_id=r.id
      ) cr) AS readings
    ${RECORD_FROM_PAGE}`,
    [
      ...scope.values,
      kstRelationshipDay(),
      classId?.toLowerCase() ?? null,
      id.data.toLowerCase(),
      SCAN_NO_MODEL_ROW_REASON,
    ],
  );
  if (!row) throw notFound();
  const snapshot = scanSnapshotSchema.parse(row.snapshot);
  const numbers = scanSlotNumbers(snapshot.pages);
  const reads = new Map(row.readings.map((read) => [read.slot_id, read]));
  const grades = new Map(row.grades.map((grade) => [grade.target_id, grade]));
  const targets = snapshot.pages.flatMap((page) => {
    const questions = new Map(page.questions.map((q) => [q.id, q]));
    const labels = new Map(page.slots.map((slot) => [slot.id, slot.label]));
    return page.targets.flatMap((target): ScanRecordSummaryTarget[] => {
      const grade = grades.get(target.id);
      if (!grade) return [];
      const question = questions.get(target.questionId)!;
      return [
        {
          targetId: target.id,
          page: page.number,
          questionNumber: question.number,
          prompt: question.prompt,
          unit: scanGradeUnit(page, target),
          slotNumbers: target.slotIds.map((slotId) => numbers.get(slotId)!),
          label: grade.label,
          origin: grade.origin,
          directlyEntered: grade.directly_entered,
          gradedAt: new Date(grade.created_at).toISOString(),
          reviewCauses: scanReviewCauses(
            {
              label: grade.label,
              origin: grade.origin,
              slotIds: target.slotIds,
              modelRowMissing: grade.model_row_missing,
              manual: scanManualReviewReason(page, target) !== undefined,
            },
            (slotId) => reads.get(slotId),
          ).map((cause) =>
            cause.slotId === null
              ? { code: cause.code, slot: null, marks: [] }
              : {
                  code: cause.code,
                  slot: {
                    number: numbers.get(cause.slotId)!,
                    label: labels.get(cause.slotId)!,
                  },
                  marks: cause.marks,
                },
          ),
        },
      ];
    });
  });
  if (targets.length !== grades.size)
    throw new Error("저장된 판정 대상을 확인해야 합니다.");
  // 차례는 발행 스냅숏 그대로(쪽 → 문항 → 목표) — 같은 칸을 나누는 목표(A 자유 서술의 개념들)도 발행한 차례로 선다.
  return scanRecordSummarySchema.parse({ record: recordRow(row), targets });
}

export async function scanRecordChoices(
  actor: ScanIdentity,
  query: ChoicesQuery,
  sql: ScanSql,
): Promise<ScanRecordChoices> {
  const viewer = await recordsViewer(actor, sql);
  const search = query.q.trim();
  if (search.includes("\0"))
    throw new ScanAccessError("검색어를 확인해 주세요.", 400);
  const classId = query.classId ?? null;
  type Choice = ScanRecordChoices["items"][number];
  if (query.kind === "class") {
    const items = await sql.query<Choice>(
      `SELECT c.id,c.name AS label,''::text AS detail FROM "class" c
      WHERE ${withinScope(VIEWER, "c.user_id", "c.branch_id")}
        AND ${OPERATIONAL_CLASS_SQL}
        AND ($5::uuid IS NULL OR c.id=$5::uuid) AND strpos(lower(c.name),lower($6::text)) > 0
      ORDER BY c.name,c.id LIMIT 200`,
      [...viewerValues(viewer), classId, search],
    );
    return { items };
  }
  const scope = await recordsScope(sql, viewer);
  if (query.kind === "student") {
    const items = await sql.query<Choice>(
      `WITH ${listingRecords(scope, viewer)}
      SELECT r.student_id AS id,r.student_name AS label,min(r.class_name) AS detail
      FROM visible_records r
      WHERE strpos(lower(r.student_name || ' ' || r.class_name),lower($8::text)) > 0
      GROUP BY r.student_id,r.student_name
      ORDER BY r.student_name,r.student_id LIMIT 200`,
      [...scope.values, kstRelationshipDay(), classId, search],
    );
    return { items };
  }
  const items = await sql.query<Choice>(
    `WITH ${scopedSheets(scope)}
    SELECT p.id,p.title AS label,
      to_char(p.created_at AT TIME ZONE 'Asia/Seoul','YYYY-MM-DD')
        || ' · ' || (p.snapshot->>'pageCount') || '쪽' AS detail
    FROM sheets p JOIN issuers i ON i.id=p.user_id
    WHERE strpos(lower(p.title),lower($7::text)) > 0
      AND ($6::uuid IS NULL OR EXISTS (
        SELECT 1 FROM "class" c WHERE c.id=$6::uuid
          AND ${withinScope(VIEWER, "c.user_id", "c.branch_id")}
          AND ${withinScope(ISSUER, "c.user_id", "c.branch_id")}
      ))
    ORDER BY p.created_at DESC,p.id DESC LIMIT 200`,
    [...scope.values, classId, search],
  );
  return { items };
}

export type ScanTargetResult = {
  studentId: string;
  printedSheetId: string;
  submissionId: string;
  submittedAt: string;
  gradedAt: string | null;
  page: number;
  form: ScanPage["form"];
  questionId: string;
  targetId: string;
  targetKind: ScanTarget["kind"];
  classification: ScanClassification | null;
  classificationBasis: ScanClassificationBasis;
  gradeId: string;
  sequence: number;
  label: ScanGradeRow["label"];
  origin: ScanGradeRow["origin"];
  directlyEntered: boolean;
  at: string;
};

/** A student's latest published verdict per issued target. No HTTP endpoint. */
export async function latestScanTargetResults(
  actor: ScanIdentity,
  input: { studentId: string; from: string; to: string },
  sql: ScanSql,
): Promise<ScanTargetResult[]> {
  const query = scanRecordsQuerySchema.parse({ ...input, by: "student" });
  const viewer = await recordsViewer(actor, sql);
  const scope = await recordsScope(sql, viewer);
  type LatestGrade = Omit<
    ScanGradeRow,
    "reason" | "evidence" | "created_at"
  > & { created_at: string };
  const rows = await sql.query<{
    id: string;
    sheet_id: string;
    student_id: string;
    created_at: Date;
    graded_at: Date | null;
    snapshot: unknown;
    grades: LatestGrade[];
  }>(
    `WITH ${scopedRecords(scope, "s.id=$8::uuid")}
    SELECT r.id,r.sheet_id,r.student_id,r.created_at,r.graded_at,r.snapshot,
      (SELECT jsonb_agg(to_jsonb(g)) FROM (${LATEST_GRADES}) g) AS grades
    FROM records r WHERE r.student_id=$8::uuid AND ${inKstPeriod("r")} AND ${PUBLISHED}
      AND EXISTS (SELECT 1 FROM concept_blank_scan_grade g WHERE g.submission_id=r.id)
    ORDER BY r.created_at DESC,r.id DESC`,
    [
      ...scope.values,
      kstRelationshipDay(),
      null,
      input.studentId,
      query.from,
      query.to,
    ],
  );
  return rows.flatMap((row) => {
    const snapshot = scanSnapshotSchema.parse(row.snapshot);
    const grades = new Map(row.grades.map((g) => [g.target_id, g]));
    const classify = scanPublishedClassifications(snapshot);
    return snapshot.pages.flatMap((page) =>
      page.targets.flatMap((target): ScanTargetResult[] => {
        const grade = grades.get(target.id);
        if (!grade) return [];
        return [
          {
            studentId: row.student_id,
            printedSheetId: row.sheet_id,
            submissionId: row.id,
            submittedAt: row.created_at.toISOString(),
            gradedAt: row.graded_at?.toISOString() ?? null,
            page: page.number,
            form: page.form,
            questionId: target.questionId,
            targetId: target.id,
            targetKind: target.kind,
            ...classify(target),
            gradeId: grade.id,
            sequence: grade.sequence,
            label: grade.label,
            origin: grade.origin,
            directlyEntered: grade.directly_entered,
            at: new Date(grade.created_at).toISOString(),
          },
        ];
      }),
    );
  });
}

/** 인쇄 묶음도 전체 채점 기록의 교사·반·공개 범위를 그대로 거친다. 사진과 답은 싣지 않는다. */
export async function printBatchSubmissionRows(
  actor: ScanIdentity,
  batchId: string,
  sql: ScanSql,
) {
  const viewer = await recordsViewer(actor, sql);
  const scope = await recordsScope(sql, viewer);
  const rows = await sql.query<ListedRecord>(
    `WITH ${listingRecords(scope, viewer, "TRUE", "sub.print_batch_id=$8::uuid")}, page AS (SELECT * FROM visible_records)
   SELECT ${RECORD_COLUMNS} ${RECORD_FROM_PAGE}`,
    [...scope.values, kstRelationshipDay(), null, batchId],
  );
  return rows.map(recordRow);
}
