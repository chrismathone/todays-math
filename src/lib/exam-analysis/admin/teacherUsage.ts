import type { Prisma } from "@prisma/client";

/**
 * 강사 사용 현황 · 활동 로그 — mathlab `api/exam-analysis/teacher-usage` (+`[teacherId]/log`).
 * 원본은 원장이 «자기 지점»을 봤다. 관리 콘솔(최고관리자)은 **지점을 골라** 본다(원장님 2026-12-07).
 * mathlab 의 «강사(TEACHER)» = 오늘의수학 `branchRole = teacher`.
 * «아이디»는 오늘의수학의 로그인 칸인 이메일이다.
 */

/** 활동 로그의 끝(원본 `events.slice(0, 500)`) */
export const TEACHER_LOG_LIMIT = 500;
/** 활동 로그가 갈래(분석 · 총평/글 · 복사)마다 읽는 줄 수(원본 take 200) */
export const TEACHER_LOG_SOURCE_TAKE = 200;

/** 총평 · 블로그 글의 `agentType` */
export const COMMENTARY_AGENT = "commentary";
export const ARTICLE_AGENT = "blog-article";

export function teacherUsageWhere(branchId: string): Prisma.UserWhereInput {
  return { branchId, branchRole: "teacher", deletedAt: null };
}

export interface TeacherAccountRow {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  /** 이름 고치기(`/api/admin/users/[id]` PATCH)의 `expectedUpdatedAt` */
  updatedAt: Date;
}

/** `mathlabExamAnalysis.groupBy({ by: ['analyzedBy'], _count: { _all }, _max: { analyzedAt } })` 한 줄 */
export interface AnalyzeAggRow {
  analyzedBy: string | null;
  _count: { _all: number };
  _max: { analyzedAt: Date | null };
}
/** `mathlabExamAnalysisExtension.groupBy({ by: ['lastRunBy', 'agentType'], … })` 한 줄 */
export interface ExtensionAggRow {
  lastRunBy: string | null;
  agentType: string;
  _count: { _all: number };
  _max: { lastRunAt: Date | null };
}

export interface TeacherUsageRow {
  id: string;
  username: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  stats: {
    analyzeCount: number;
    commentaryCount: number;
    articleCount: number;
    otherCount: number;
    totalActions: number;
    lastActivity: string | null;
  };
}

const latest = (a: Date | null, b: Date | null) =>
  !a ? b : !b ? a : a.getTime() >= b.getTime() ? a : b;

export function buildTeacherUsageRows(
  teachers: readonly TeacherAccountRow[],
  analyzeAgg: readonly AnalyzeAggRow[],
  extensionAgg: readonly ExtensionAggRow[],
): TeacherUsageRow[] {
  const analyze = new Map<string, { count: number; last: Date | null }>();
  for (const row of analyzeAgg)
    if (row.analyzedBy)
      analyze.set(row.analyzedBy, {
        count: row._count._all,
        last: row._max.analyzedAt,
      });

  const ext = new Map<
    string,
    { commentary: number; article: number; other: number; last: Date | null }
  >();
  for (const row of extensionAgg) {
    if (!row.lastRunBy) continue;
    const cur = ext.get(row.lastRunBy) ?? {
      commentary: 0,
      article: 0,
      other: 0,
      last: null,
    };
    if (row.agentType === COMMENTARY_AGENT) cur.commentary += row._count._all;
    else if (row.agentType === ARTICLE_AGENT) cur.article += row._count._all;
    else cur.other += row._count._all;
    cur.last = latest(cur.last, row._max.lastRunAt);
    ext.set(row.lastRunBy, cur);
  }

  return teachers.map((t) => {
    const a = analyze.get(t.id);
    const e = ext.get(t.id);
    const analyzeCount = a?.count ?? 0;
    const commentaryCount = e?.commentary ?? 0;
    const articleCount = e?.article ?? 0;
    const otherCount = e?.other ?? 0;
    const last = latest(a?.last ?? null, e?.last ?? null);
    return {
      id: t.id,
      username: t.email,
      name: t.name,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      stats: {
        analyzeCount,
        commentaryCount,
        articleCount,
        otherCount,
        totalActions:
          analyzeCount + commentaryCount + articleCount + otherCount,
        lastActivity: last ? last.toISOString() : null,
      },
    };
  });
}

export type ActivityType = "analyze" | "commentary" | "article" | "copy";
export interface ActivityPaper {
  id: string;
  title: string;
  schoolName: string | null;
}
export interface ActivityEvent {
  type: ActivityType;
  timestamp: string;
  examPaper: ActivityPaper | null;
}

export interface ActivitySources {
  /** `analyzedBy = 강사` 인 분석 */
  analyses: readonly {
    analyzedAt: Date | null;
    examPaper: ActivityPaper | null;
  }[];
  /** `lastRunBy = 강사` 인 총평 · 블로그 글 */
  extensions: readonly {
    agentType: string;
    lastRunAt: Date | null;
    analysis: { examPaper: ActivityPaper | null } | null;
  }[];
  /** 블로그 글 복사 */
  copies: readonly { copiedAt: Date; examPaper: ActivityPaper | null }[];
}

/** 넷을 합쳐 최신부터 · `TEACHER_LOG_LIMIT` 건까지 */
export function buildActivityEvents(src: ActivitySources): ActivityEvent[] {
  const events: ActivityEvent[] = [];
  for (const a of src.analyses)
    if (a.analyzedAt)
      events.push({
        type: "analyze",
        timestamp: a.analyzedAt.toISOString(),
        examPaper: a.examPaper,
      });
  for (const e of src.extensions)
    if (e.lastRunAt)
      events.push({
        type: e.agentType === COMMENTARY_AGENT ? "commentary" : "article",
        timestamp: e.lastRunAt.toISOString(),
        examPaper: e.analysis?.examPaper ?? null,
      });
  for (const c of src.copies)
    events.push({
      type: "copy",
      timestamp: c.copiedAt.toISOString(),
      examPaper: c.examPaper,
    });
  events.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  return events.slice(0, TEACHER_LOG_LIMIT);
}
