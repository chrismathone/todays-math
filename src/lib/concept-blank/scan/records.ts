import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  scanSnapshotSchema,
  type ScanClassification,
  type ScanPage,
  type ScanTarget,
} from "@/contracts/conceptBlankScan.contract";
import {
  scanRecordsQuerySchema,
  type scanRecordChoicesQuerySchema,
  type ScanRecordChoices,
  type ScanRecordRow,
  type ScanRecordsPage,
  type ScanRecordsQuery,
} from "@/contracts/conceptBlankScanRecords.contract";
import { kstRelationshipDay } from "@/lib/eywa/relationPolicy";
import type { ScopeViewer } from "@/lib/ownerScope";
import { getConceptBlankBankForSections } from "../bank/runtime";
import { deriveScanClassification } from "./classification";
import type { ScanSql } from "./database";
import {
  ScanAccessError,
  scanStudentClassesSql,
  scanTeacher,
  scanTeachers,
  type ScanIdentity,
} from "./issuance";
import {
  SCAN_PUBLISHED_STATES,
  type ScanGradeRow,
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
  const candidates = await sql.query<{ user_id: string }>(
    `SELECT DISTINCT p.user_id FROM concept_blank_printed_sheet p
      WHERE ${withinScope(VIEWER, "p.user_id", "p.branch_id")}
        AND ($5::uuid IS NULL OR p.id=$5::uuid)`,
    [...viewerValues(viewer), sheetId ?? null],
  );
  const issuers = await scanTeachers(
    sql,
    candidates.map((row) => row.user_id),
  );
  return [...viewerValues(viewer), JSON.stringify(issuers)];
}

// This is the same issuer + viewer intersection used by detail. The class filter
// belongs inside the shared-class lookup, before choosing a representative class.
const SCOPED_SHEETS = `issuers AS (
  SELECT * FROM jsonb_to_recordset($5::jsonb)
    AS i(id uuid, "branchId" uuid, "isAdmin" boolean, "isSuperAdmin" boolean)
), sheets AS (
  SELECT p.id,p.user_id,p.snapshot,p.created_at,
    COALESCE(NULLIF(btrim(p.snapshot #>> '{selection,title}'), ''), '개념 백지') AS title
  FROM concept_blank_printed_sheet p JOIN issuers i ON i.id=p.user_id
  WHERE ${withinScope(VIEWER, "p.user_id", "p.branch_id")}
    AND ${withinScope(ISSUER, "p.user_id", "p.branch_id")}
)`;

function scopedRecords(studentPredicate = "TRUE") {
  return `${SCOPED_SHEETS}, current_classes AS (
    ${scanStudentClassesSql(
      `($7::uuid IS NULL OR c.id=$7::uuid)
        AND ${withinScope(VIEWER, "c.user_id", "c.branch_id")} AND ${studentPredicate}`,
      "$6::date",
    )}
  ), records AS (
    SELECT sub.id,sub.student_id,sub.created_at,sub.graded_at,sub.state,
      p.id AS sheet_id,p.title,p.snapshot,sc.name AS student_name,sc."className" AS class_name
    FROM concept_blank_scan_submission sub
    JOIN sheets p ON p.id=sub.printed_sheet_id
    JOIN issuers i ON i.id=p.user_id
    JOIN LATERAL (
      SELECT sc.name,sc."className" FROM current_classes sc
      WHERE sc.id=sub.student_id AND ${withinScope(ISSUER, 'sc."ownerId"', 'sc."branchId"')}
      ORDER BY sc."className",sc."classId"
      LIMIT 1
    ) sc ON TRUE
  )`;
}

// Keep the submitted timestamp unwrapped so Postgres can use the date-range index.
const IN_KST_PERIOD = `r.created_at >= ($9::date::timestamp AT TIME ZONE 'Asia/Seoul')
  AND r.created_at < (($10::date + 1)::timestamp AT TIME ZONE 'Asia/Seoul')`;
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
  sheet_id: string;
  title: string;
  student_id: string;
  student_name: string;
  class_name: string;
  context_class_basis:
    NonNullable<ScanRecordRow["student"]["classAtTime"]>["basis"] | null;
  context_class_name: string | null;
  created_at: Date;
  published: boolean;
  total: number;
  saved: number;
  viewable: number;
} & ScanRecordRow["verdicts"];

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
    `WITH ${scopedRecords("($8::uuid IS NULL OR s.id=$8::uuid)")}, page AS (
      SELECT r.* FROM records r
      WHERE ($8::uuid IS NULL OR r.student_id=$8::uuid)
        AND ($14::uuid IS NULL OR r.sheet_id=$14::uuid) AND ${IN_KST_PERIOD}
        AND ($11::timestamptz IS NULL OR (r.created_at,r.id) < ($11::timestamptz,$12::uuid))
      ORDER BY r.created_at DESC,r.id DESC LIMIT $13::integer
    )
    SELECT r.id,r.sheet_id,r.title,r.student_id,r.student_name,r.class_name,r.created_at,r.graded_at,r.state,
      ${PUBLISHED} AS published, (r.snapshot->>'pageCount')::int AS total, photos.*, verdicts.*,
      ctx.class_basis AS context_class_basis, ctx.class_name AS context_class_name
    FROM page r
    LEFT JOIN concept_blank_scan_submission_context ctx ON ctx.submission_id=r.id
    CROSS JOIN LATERAL (
      SELECT count(*)::int AS saved,
        count(*) FILTER (WHERE p.delete_requested_at IS NULL AND p.expires_at > statement_timestamp())::int AS viewable
      FROM concept_blank_scan_photo p
      WHERE p.submission_id=r.id AND p.is_current AND p.deleted_at IS NULL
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
    ) verdicts
    ORDER BY r.created_at DESC,r.id DESC`,
    [
      ...scope,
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
  const items = rows.slice(0, query.limit).map((row): ScanRecordRow => ({
    submissionId: row.id,
    printedSheetId: row.sheet_id,
    sheetTitle: row.title,
    student: {
      id: row.student_id,
      name: row.student_name,
      className: row.class_name,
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
  }));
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
        AND ($5::uuid IS NULL OR c.id=$5::uuid) AND strpos(lower(c.name),lower($6::text)) > 0
      ORDER BY c.name,c.id LIMIT 200`,
      [...viewerValues(viewer), classId, search],
    );
    return { items };
  }
  const scope = await recordsScope(sql, viewer);
  if (query.kind === "student") {
    const items = await sql.query<Choice>(
      `WITH ${scopedRecords()}
      SELECT r.student_id AS id,r.student_name AS label,min(r.class_name) AS detail
      FROM records r
      WHERE strpos(lower(r.student_name || ' ' || r.class_name),lower($8::text)) > 0
      GROUP BY r.student_id,r.student_name
      ORDER BY r.student_name,r.student_id LIMIT 200`,
      [...scope, kstRelationshipDay(), classId, search],
    );
    return { items };
  }
  const items = await sql.query<Choice>(
    `WITH ${SCOPED_SHEETS}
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
    [...scope, classId, search],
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
  classificationBasis: "frozen" | "legacy-bank" | "unconfirmed";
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
    `WITH ${scopedRecords("s.id=$8::uuid")}
    SELECT r.id,r.sheet_id,r.student_id,r.created_at,r.graded_at,r.snapshot,
      (SELECT jsonb_agg(to_jsonb(g)) FROM (${LATEST_GRADES}) g) AS grades
    FROM records r WHERE r.student_id=$8::uuid AND ${IN_KST_PERIOD} AND ${PUBLISHED}
      AND EXISTS (SELECT 1 FROM concept_blank_scan_grade g WHERE g.submission_id=r.id)
    ORDER BY r.created_at DESC,r.id DESC`,
    [
      ...scope,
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
    const needsFallback = snapshot.pages.some((page) =>
      page.targets.some(
        (target) => !target.classification && grades.has(target.id),
      ),
    );
    const legacy = needsFallback
      ? deriveScanClassification(
          snapshot,
          getConceptBlankBankForSections(snapshot.selection.sections),
        )
      : undefined;
    return snapshot.pages.flatMap((page) =>
      page.targets.flatMap((target): ScanTargetResult[] => {
        const grade = grades.get(target.id);
        if (!grade) return [];
        const classification =
          target.classification ?? legacy?.get(target.id) ?? null;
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
            classification,
            classificationBasis: target.classification
              ? "frozen"
              : classification
                ? "legacy-bank"
                : "unconfirmed",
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
