/**
 * 학교 경향 배치가 `mathlab_exam_school_trend` 에 쓰고 읽는 SQL — 마이그레이션 없이 있는 표를 쓴다
 * (검토서 §6 «저장» — 한 줄 = 한 칸).
 *
 * 줄은 셋이다. id 머리로 가른다.
 * - `school:{지점}:{과목}:{학년}:{학교}` — 학교 × 학년 집계(화면의 «학교별 출제 경향»)
 * - `insight:{지점}:{과목}:{학년|*}:{학교|*}` — 인사이트 칸(`period = 'ai-insight'`)
 * - `insight-mark:{지점}:{과목}` — cron 의 «마지막 확인»과 임대(`period = 'ai-insight'`)
 *
 * DB 는 `query` 하나(+ 트랜잭션)만 받는다 — 운영은 Prisma `$queryRawUnsafe`, 시험은 PGlite.
 * 🔴 파라미터마다 형을 붙인다 — Prisma 6 은 문자열을 TEXT, 정수를 INT8, null 을 UNKNOWN 으로 보내고
 * 문맥으로 형을 추론하게 두지 않는다(20 번 문서 2026-11-25). 시간은 ISO 글로 보내고 글로 받는다.
 *
 * «지점 없음»(원장님 2026-12-08): 지점 없는 최고관리자가 올린 시험지 묶음. 이 파일의 «지점»(`branchId` 인자 ·
 * `TrendRowWrite.branchId` · 돌려주는 `branchId`)은 **글자 열쇠**(지점 id 또는 `none`)이고, 칸(`branch_id`)에는
 * `examBranchIdOfKey` 로 바꿔 NULL 을 적는다. 지점 칸을 맞출 때는 `=` 가 아니라 `IS NOT DISTINCT FROM`
 * (NULL 끼리 같다 · NULL 과 지점은 다르다) — `=` 로 두면 «지점 없음» 줄이 하나도 안 고른다.
 */
import type { TrendBranchOption } from "@/contracts/examAnalysisTrends.contract";

import { INSIGHT_PERIOD } from "./insightBatch";
import {
  EXAM_NO_BRANCH_KEY,
  EXAM_NO_BRANCH_LABEL,
  examBranchIdOfKey,
} from "./noBranch";
import {
  addInsightUsage,
  insightMarkId,
  insightMarkRecord,
  insightRowPrefix,
  readInsightMark,
  type InsightMark,
} from "./insightRecords";
import type { BranchPaperState } from "./insightCron";
import { schoolTrendRowPrefix } from "./schoolTrendAggregate";
import type { ExamAnalysisUsageRecord } from "./usage";
import type { StoredTrendRow } from "./trendHandlers";

export interface TrendSql {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
}
export interface TrendDatabase extends TrendSql {
  transaction<T>(run: (tx: TrendSql) => Promise<T>): Promise<T>;
}

/** 표에 쓸 한 줄 — 학교별 줄 · 인사이트 칸 · 표시 줄이 같은 꼴 */
export interface TrendRowWrite {
  id: string;
  /** 글자 열쇠 — 지점 id 또는 `none`(«지점 없음» → 칸은 NULL) */
  branchId: string;
  subject: string;
  grade: string;
  period: string;
  schoolName: string | null;
  trendData: object;
  trendSummary: object | null;
  aiInsight?: string | null;
  sampleSize: number;
}

const TABLE = `"mathlab_exam_school_trend"`;
const SUBJECT = (n: number) => `$${n}::text::"mathlab_exam_subject"`;
/** 앱 시각(UTC ISO) → TIMESTAMP(3)(UTC 로 적는다 — Prisma 와 같다) */
const AT = (n: number) => `($${n}::timestamptz AT TIME ZONE 'UTC')`;
/** TIMESTAMP(3)(UTC) → ISO 글 — 드라이버마다 시간대 읽기가 달라 글로 받는다 */
const ISO = (col: string) => `to_char(${col}, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const json = (v: object | null) => (v == null ? null : JSON.stringify(v));

/** 지점 칸 = 이 열쇠의 지점(«지점 없음»이면 NULL) — `$n` 에는 `examBranchIdOfKey` 값을 넘긴다 */
const SAME_BRANCH = (col: string, n: number) =>
  `${col} IS NOT DISTINCT FROM $${n}::uuid`;
/** 지점 칸 → 글자 열쇠(NULL 이면 `none`) — 상수는 형을 붙인 글로 박는다(파라미터 아님) */
const BRANCH_KEY = (col: string) =>
  `coalesce(${col}::text, '${EXAM_NO_BRANCH_KEY}'::text)`;

/** 같은 id 면 덮는다(다른 지점의 줄은 덮지 않는다 — «지점 없음»과 지점도 서로 덮지 않는다) */
export async function upsertTrendRow(
  db: TrendSql,
  row: TrendRowWrite,
  now: Date,
): Promise<void> {
  await db.query(
    `INSERT INTO ${TABLE}
       ("id", "branch_id", "subject", "grade", "period", "school_name",
        "trend_data", "trend_summary", "ai_insight", "sample_size", "updated_at")
     VALUES ($1::text, $2::uuid, ${SUBJECT(3)}, $4::text, $5::text, $6::text,
             $7::jsonb, $8::jsonb, $9::text, $10::int, ${AT(11)})
     ON CONFLICT ("id") DO UPDATE SET
       "grade" = EXCLUDED."grade",
       "period" = EXCLUDED."period",
       "school_name" = EXCLUDED."school_name",
       "trend_data" = EXCLUDED."trend_data",
       "trend_summary" = EXCLUDED."trend_summary",
       "ai_insight" = EXCLUDED."ai_insight",
       "sample_size" = EXCLUDED."sample_size",
       "updated_at" = EXCLUDED."updated_at"
     WHERE ${TABLE}."branch_id" IS NOT DISTINCT FROM EXCLUDED."branch_id"
     RETURNING "id"`,
    [
      row.id,
      examBranchIdOfKey(row.branchId),
      row.subject,
      row.grade,
      row.period,
      row.schoolName,
      json(row.trendData),
      json(row.trendSummary),
      row.aiInsight ?? null,
      row.sampleSize,
      now.toISOString(),
    ],
  );
}

/** id 가 이 머리로 시작하는 줄(이 지점 · 과목) */
async function rowsWithPrefix<T extends object>(
  db: TrendSql,
  columns: string,
  branchId: string,
  subject: string,
  prefix: string,
): Promise<T[]> {
  return db.query<T>(
    `SELECT ${columns} FROM ${TABLE}
      WHERE ${SAME_BRANCH(`"branch_id"`, 1)} AND "subject" = ${SUBJECT(2)}
        AND starts_with("id", $3::text)
      ORDER BY "id"`,
    [examBranchIdOfKey(branchId), subject, prefix],
  );
}

export function loadInsightRows(
  db: TrendSql,
  branchId: string,
  subject: string,
): Promise<{ id: string; trendSummary: unknown }[]> {
  return rowsWithPrefix(
    db,
    `"id", "trend_summary" AS "trendSummary"`,
    branchId,
    subject,
    insightRowPrefix(branchId, subject),
  );
}

export async function loadSchoolRowIds(
  db: TrendSql,
  branchId: string,
  subject: string,
): Promise<string[]> {
  const rows = await rowsWithPrefix<{ id: string }>(
    db,
    `"id"`,
    branchId,
    subject,
    schoolTrendRowPrefix(branchId, subject),
  );
  return rows.map((r) => r.id);
}

/**
 * 학교별 경향 목록 — 원본 where(지점 · 과목 · 학년 · 학교명 «포함») · updated_at 내림차순 · 50줄.
 * `excludePeriod` 줄(인사이트 칸 · 표시 줄)은 뺀다. «포함»은 `strpos` 라 `%` · `_` 가 글자 그대로다.
 */
export function listSchoolTrendRows(
  db: TrendSql,
  args: {
    branchId: string;
    subject: string;
    schoolName?: string;
    grade?: string;
    excludePeriod: string;
  },
): Promise<StoredTrendRow[]> {
  return db.query<StoredTrendRow>(
    `SELECT "id", "school_name" AS "schoolName", "grade", "period",
            "sample_size" AS "sampleSize", "trend_data" AS "trendData",
            "trend_summary" AS "trendSummary"
       FROM ${TABLE}
      WHERE ${SAME_BRANCH(`"branch_id"`, 1)} AND "subject" = ${SUBJECT(2)}
        AND "period" <> $3::text
        AND ($4::text IS NULL OR strpos(coalesce("school_name", ''), $4::text) > 0)
        AND ($5::text IS NULL OR "grade" = $5::text)
      ORDER BY "updated_at" DESC, "id"
      LIMIT 50`,
    [
      examBranchIdOfKey(args.branchId),
      args.subject,
      args.excludePeriod,
      args.schoolName ? args.schoolName : null,
      args.grade ? args.grade : null,
    ],
  );
}

export async function loadInsightRow(
  db: TrendSql,
  id: string,
): Promise<{
  aiInsight: string | null;
  trendSummary: unknown;
  sampleSize: number;
} | null> {
  const rows = await db.query<{
    aiInsight: string | null;
    trendSummary: unknown;
    sampleSize: number;
  }>(
    `SELECT "ai_insight" AS "aiInsight", "trend_summary" AS "trendSummary",
            "sample_size" AS "sampleSize"
       FROM ${TABLE}
      WHERE "id" = $1::text AND "period" = $2::text`,
    [id, INSIGHT_PERIOD],
  );
  return rows[0] ?? null;
}

/** 이 지점의 줄만 지운다 */
export async function removeTrendRows(
  db: TrendSql,
  branchId: string,
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) return;
  await db.query(
    `DELETE FROM ${TABLE}
      WHERE ${SAME_BRANCH(`"branch_id"`, 1)} AND "id" = ANY($2::text[])
      RETURNING "id"`,
    [examBranchIdOfKey(branchId), [...ids]],
  );
}

/* ───────────── 최고관리자의 지점 고르기 ───────────── */

/**
 * 분석이 끝난 시험지가 있는 지점 — 가장 최근에 분석이 끝난 지점부터(그 첫째가 최고관리자의 처음 값).
 * 분석 중 · 실패한 시험지는 세지도 차례에 넣지도 않는다. 지점 칸이 빈 시험지는 «지점 없음» 한 줄(`none`).
 */
export async function listAnalyzedBranches(
  db: TrendSql,
  subject: string,
): Promise<TrendBranchOption[]> {
  const rows = await db.query<{
    id: string | null;
    name: string | null;
    paperCount: number;
  }>(
    `SELECT p."branch_id"::text AS "id", max(b."name") AS "name",
            count(*)::int AS "paperCount"
       FROM "mathlab_exam_paper" p
       LEFT JOIN "branch" b ON b."id" = p."branch_id"
      WHERE p."subject" = ${SUBJECT(1)}
        AND p."status" = $2::text::"mathlab_exam_paper_status"
        AND (p."branch_id" IS NULL OR b."id" IS NOT NULL)
      GROUP BY p."branch_id"
      ORDER BY max(p."updated_at") DESC, max(b."name"), p."branch_id"`,
    [subject, "COMPLETED"],
  );
  return rows.map((r) =>
    r.id === null
      ? {
          id: EXAM_NO_BRANCH_KEY,
          name: EXAM_NO_BRANCH_LABEL,
          paperCount: r.paperCount,
        }
      : { id: r.id, name: r.name ?? "", paperCount: r.paperCount },
  );
}

/** 지점 이름 — «지점 없음»(`none`)은 그 이름, 없는 지점은 null */
export async function loadBranchName(
  db: TrendSql,
  branchId: string,
): Promise<string | null> {
  if (branchId === EXAM_NO_BRANCH_KEY) return EXAM_NO_BRANCH_LABEL;
  const [row] = await db.query<{ name: string }>(
    `SELECT "name" FROM "branch" WHERE "id" = $1::uuid`,
    [branchId],
  );
  return row?.name ?? null;
}

/* ───────────── cron ───────────── */

const MARK_PREFIX = "insight-mark:";

/**
 * 지점마다 시험지 수와 가장 늦은 변경 시각 — 시험지가 다 지워져도 표시 줄이 있는 지점은 0장으로 나온다
 * (그래야 남은 인사이트 칸 · 학교별 줄을 걷는다). 지점 칸이 빈 시험지 · 표시 줄은 «지점 없음»(`none`) 한 갈래.
 */
export async function listBranchPaperStates(
  db: TrendSql,
  subject: string,
): Promise<BranchPaperState[]> {
  const rows = await db.query<{
    branchId: string;
    paperCount: number;
    lastPaperUpdatedAt: string | null;
  }>(
    `WITH p AS (
       SELECT ${BRANCH_KEY(`"branch_id"`)} AS "key", count(*)::int AS n,
              max("updated_at") AS last
         FROM "mathlab_exam_paper"
        WHERE "subject" = ${SUBJECT(1)}
        GROUP BY 1
     ), m AS (
       SELECT DISTINCT ${BRANCH_KEY(`"branch_id"`)} AS "key" FROM ${TABLE}
        WHERE "subject" = ${SUBJECT(1)} AND "period" = $2::text
          AND starts_with("id", $3::text)
     )
     SELECT b."key" AS "branchId",
            coalesce(p.n, 0)::int AS "paperCount",
            ${ISO("p.last")} AS "lastPaperUpdatedAt"
       FROM (SELECT "key" FROM p UNION SELECT "key" FROM m) b
       LEFT JOIN p ON p."key" = b."key"
      ORDER BY 1`,
    [subject, INSIGHT_PERIOD, MARK_PREFIX],
  );
  return rows.map((r) => ({
    branchId: r.branchId,
    paperCount: r.paperCount,
    lastPaperUpdatedAt: r.lastPaperUpdatedAt
      ? new Date(r.lastPaperUpdatedAt)
      : null,
  }));
}

/** 지점 열쇠(지점 id · `none`) → 표시 줄(읽을 수 없는 줄은 없는 것으로 — 다음에 다시 돈다) */
export async function loadInsightMarks(
  db: TrendSql,
  subject: string,
): Promise<Map<string, InsightMark>> {
  const rows = await db.query<{ branchId: string; trendData: unknown }>(
    `SELECT ${BRANCH_KEY(`"branch_id"`)} AS "branchId", "trend_data" AS "trendData"
       FROM ${TABLE}
      WHERE "subject" = ${SUBJECT(1)} AND "period" = $2::text
        AND "id" = $3::text || ${BRANCH_KEY(`"branch_id"`)} || ':' || $1::text`,
    [subject, INSIGHT_PERIOD, MARK_PREFIX],
  );
  const marks = new Map<string, InsightMark>();
  for (const r of rows) {
    const mark = readInsightMark(r.trendData);
    if (mark) marks.set(r.branchId, mark);
  }
  return marks;
}

/**
 * 지점을 잡는다 — 짧은 트랜잭션에서 지점 열쇠로 `pg_try_advisory_xact_lock` 을 얻고, 표시 줄의 임대가
 * 비었거나 지났으면 `leaseUntil` 을 적는다. AI 호출은 이 트랜잭션 밖에서 한다(연결을 오래 붙들지 않는다).
 * 처음 보는 지점은 판이 빈 표시 줄을 둔다 — 끝까지 못 돌면 다음 cron 이 다시 돈다.
 */
export function claimInsightBranch(
  db: TrendDatabase,
  args: { branchId: string; subject: string; now: Date; leaseUntil: Date },
): Promise<boolean> {
  const id = insightMarkId(args.branchId, args.subject);
  return db.transaction(async (tx) => {
    const [lock] = await tx.query<{ got: boolean }>(
      `SELECT pg_try_advisory_xact_lock(hashtextextended($1::text, 0)) AS "got"`,
      [id],
    );
    if (!lock?.got) return false;
    const [row] = await tx.query<{ trendData: unknown }>(
      `SELECT "trend_data" AS "trendData" FROM ${TABLE}
        WHERE "id" = $1::text FOR UPDATE`,
      [id],
    );
    const mark = row ? readInsightMark(row.trendData) : null;
    if (mark?.leaseUntil && Date.parse(mark.leaseUntil) > args.now.getTime())
      return false;
    const next: InsightMark = {
      ...(mark ?? {
        version: "",
        paperCount: 0,
        lastPaperUpdatedAt: null,
        retry: false,
        checkedAt: args.now.toISOString(),
      }),
      leaseUntil: args.leaseUntil.toISOString(),
    };
    await upsertTrendRow(
      tx,
      insightMarkRecord(args.branchId, args.subject, next),
      args.now,
    );
    return true;
  });
}

const usageField = (usage: ExamAnalysisUsageRecord | null) =>
  usage ? { usage } : {};

/**
 * 임대를 푼다 — mark 가 있으면 «마지막 확인»을 바꾸고, null 이면 앞의 확인을 둔 채 임대만 푼다.
 * 그 실행의 AI 사용량은 표시 줄의 누계에 더한다(짧은 트랜잭션 — 임대를 쥔 쪽만 부른다).
 */
export function releaseInsightBranch(
  db: TrendDatabase,
  args: {
    branchId: string;
    subject: string;
    mark: InsightMark | null;
    usage?: ExamAnalysisUsageRecord | null;
    now: Date;
  },
): Promise<void> {
  const id = insightMarkId(args.branchId, args.subject);
  return db.transaction(async (tx) => {
    const [row] = await tx.query<{ trendData: unknown }>(
      `SELECT "trend_data" AS "trendData" FROM ${TABLE}
        WHERE "id" = $1::text FOR UPDATE`,
      [id],
    );
    const stored = row ? readInsightMark(row.trendData) : null;
    const base = args.mark ?? stored;
    if (!base) return;
    await upsertTrendRow(
      tx,
      insightMarkRecord(args.branchId, args.subject, {
        ...base,
        leaseUntil: null,
        ...usageField(addInsightUsage(stored?.usage, args.usage)),
      }),
      args.now,
    );
  });
}
