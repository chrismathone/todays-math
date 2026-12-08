import "server-only";

import { db } from "@/lib/db";
import { describeError } from "@/lib/errorLog/withErrorLog";
import { recordErrorLog } from "@/lib/errorLog/record";

import { examAnalysisActor, examForbidden } from "./access.server";
import {
  callClaude,
  ExamClaudeError,
  type ExamClaudeRequest,
  type ExamClaudeResult,
} from "./claudeTransport";
import { readFileHashes, type InsightPaper } from "./examIdentity";
import {
  runInsightBranch,
  runInsightCron,
  type InsightBranchStore,
  type InsightCronResult,
} from "./insightCron";
import { EXAM_ANALYSIS_NO_BRANCH_MESSAGE } from "./gate";
import { examBranchIdOfKey } from "./noBranch";
import {
  createTrendHandlers,
  TRENDS_SUBJECT,
  type TrendReadStore,
  type TrendViewer,
} from "./trendHandlers";
import {
  TREND_INSIGHT_JSON_SCHEMA,
  type InsightTextModel,
} from "./trendInsight";
import {
  claimInsightBranch,
  listAnalyzedBranches,
  listBranchPaperStates,
  listSchoolTrendRows,
  loadBranchName,
  loadInsightMarks,
  loadInsightRow,
  loadInsightRows,
  loadSchoolRowIds,
  releaseInsightBranch,
  removeTrendRows,
  upsertTrendRow,
  type TrendDatabase,
  type TrendSql,
} from "./trendTableSql";
import { sumExamUsage, type ExamAnalysisUsageRecord } from "./usage";

/**
 * 기출분석 «학교 경향»을 운영에 잇는 곳 — ea-core 의 바탕(관문 `examAnalysisActor` · 시험지 표 · Claude 공용 전송)에
 * 학교 경향의 속(`trendHandlers` · `insightCron`)을 꽂는다. 라우트 파일은 이것을 부르고 `withErrorLog` 를 두른다.
 *
 * - 읽기: 시험지 · 분석은 Prisma, 학교 경향 표(`mathlab_exam_school_trend`)는 SQL(`trendTableSql` — 마이그레이션 없음).
 * - 지점: 원장 · 강사는 자기 지점. 최고관리자(범위 `{}`)는 지점을 고른다(«지점 없음» `none` 포함). 지점 없는 일반 계정은 403.
 * - AI: 배치만 부른다(cron) — 화면의 요청은 저장된 글을 읽기만 한다.
 * - «지점 없음»(원장님 2026-12-08): cron 은 지점 칸이 빈 시험지도 한 갈래(`none`)로 돈다 — 최고관리자가 «지점 없음»을
 *   골랐을 때 인사이트 · 학교별 목록이 비지 않게. 지점 하나와 같은 규칙(바뀌었을 때만 · 임대 · 3분 조용) · 같은 값.
 */

type RawClient = {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>;
};

const bindSql = (client: RawClient): TrendSql => ({
  query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
    client.$queryRawUnsafe<T[]>(sql, ...values),
});

/** 학교 경향 표의 SQL — 트랜잭션은 임대를 잡고 풀 때만(짧게 · AI 를 부르는 동안 열어 두지 않는다) */
function trendDatabase(): TrendDatabase {
  return {
    ...bindSql(db),
    transaction: (run) =>
      db.$transaction((tx) => run(bindSql(tx)), {
        maxWait: 5_000,
        timeout: 10_000,
      }),
  };
}

/**
 * 이 지점 · 과목의 시험지 전부 — 해시는 올리기 라우트가 적은 `exam_scope.fileSha256` 을 읽는다(두 벌 두지 않는다).
 * `branchKey` 는 지점 id 또는 `none`(«지점 없음» — 지점 칸이 빈 시험지만 · 원장님 2026-12-08).
 */
export async function loadTrendPapers(
  branchKey: string,
  subject: string = TRENDS_SUBJECT,
): Promise<InsightPaper[]> {
  const rows = await db.mathlabExamPaper.findMany({
    where: {
      branchId: examBranchIdOfKey(branchKey),
      subject: subject as "MATH",
    },
    select: {
      id: true,
      subject: true,
      grade: true,
      category: true,
      schoolId: true,
      schoolName: true,
      examScope: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, totalQuestions: true },
      },
    },
  });
  return rows.map((row) => {
    const latest = row.analyses[0];
    return {
      id: row.id,
      subject: row.subject,
      grade: row.grade,
      category: row.category,
      schoolId: row.schoolId,
      schoolName: row.schoolName,
      examScope: row.examScope,
      fileHashes: readFileHashes(row.examScope),
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      latestAnalysisId: latest?.id ?? null,
      questionCount: latest?.totalQuestions ?? null,
    };
  });
}

/** 시험지 id → 가장 최근 분석의 문항 JSON */
export async function loadTrendQuestions(
  paperIds: readonly string[],
): Promise<Map<string, unknown>> {
  const out = new Map<string, unknown>();
  if (paperIds.length === 0) return out;
  const rows = await db.mathlabExamPaper.findMany({
    where: { id: { in: [...paperIds] } },
    select: {
      id: true,
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { questions: true },
      },
    },
  });
  for (const row of rows) {
    const latest = row.analyses[0];
    if (latest) out.set(row.id, latest.questions);
  }
  return out;
}

const readStore: TrendReadStore = {
  loadPapers: loadTrendPapers,
  loadQuestions: loadTrendQuestions,
  listSchoolTrendRows: (args) => listSchoolTrendRows(trendDatabase(), args),
  loadInsightRow: (id) => loadInsightRow(trendDatabase(), id),
  listAnalyzedBranches: (subject) =>
    listAnalyzedBranches(trendDatabase(), subject),
  branchName: (id) => loadBranchName(trendDatabase(), id),
};

/** 관문(ea-core)을 지난 사람의 지점 — 최고관리자는 고른다(지점이 없어도) · 지점 없는 일반 계정은 403 */
async function resolveTrendViewer(
  request: Request,
): Promise<TrendViewer | Response> {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  if (actor.scope === null)
    return examForbidden(EXAM_ANALYSIS_NO_BRANCH_MESSAGE);
  return actor.scope.branchId
    ? { branchId: actor.scope.branchId }
    : { allBranches: true };
}

export const trendHandlers = createTrendHandlers({
  resolveViewer: resolveTrendViewer,
  store: readStore,
});

type ClaudeCall = (request: ExamClaudeRequest) => Promise<ExamClaudeResult>;

/**
 * 인사이트 글 한 편을 받는 전송 — 공용 Claude 전송(기본 Sonnet 5.5 · effort low · 구조화 출력)을 감싸고,
 * 든 토큰 · 비용을 센다(실패한 호출도 상류가 센 만큼). 지점 하나를 돌 때마다 새로 만든다.
 */
export function insightModelWithUsage(call: ClaudeCall = callClaude): {
  callModel: InsightTextModel;
  usage(): ExamAnalysisUsageRecord | null;
} {
  const calls: Parameters<typeof sumExamUsage>[1][number][] = [];
  let model: string | null = null;
  const callModel: InsightTextModel = async (request) => {
    try {
      const result = await call({
        prompt: request.prompt,
        maxTokens: request.maxTokens,
        timeoutMs: request.timeoutMs,
        effort: "low",
        jsonSchema: TREND_INSIGHT_JSON_SCHEMA,
      });
      model = result.model;
      calls.push({ usage: result.usage, costNanoUsd: result.costNanoUsd });
      return result.text;
    } catch (error) {
      if (error instanceof ExamClaudeError && error.usage)
        calls.push({
          usage: error.usage,
          costNanoUsd: error.costNanoUsd ?? null,
        });
      throw error;
    }
  };
  return {
    callModel,
    usage: () =>
      calls.length ? sumExamUsage(model ?? "claude-sonnet-5-5", calls) : null,
  };
}

function branchStore(tdb: TrendDatabase): InsightBranchStore {
  return {
    loadPapers: loadTrendPapers,
    loadQuestions: loadTrendQuestions,
    loadInsightRows: (branchId, subject) =>
      loadInsightRows(tdb, branchId, subject),
    saveInsightRow: (record) => upsertTrendRow(tdb, record, new Date()),
    loadSchoolRowIds: (branchId, subject) =>
      loadSchoolRowIds(tdb, branchId, subject),
    saveSchoolRow: (row) => upsertTrendRow(tdb, row, new Date()),
    removeRows: (branchId, ids) => removeTrendRows(tdb, branchId, ids),
  };
}

export const INSIGHT_CRON_ROUTE = "/api/exam-analysis/trends/insights/cron";

/** cron 한 번 — 바뀐 지점만 · 지점마다 임대 · 지점에서 난 오류는 오류 기록에 남기고 다음 지점으로 */
export async function runTrendInsightCron(): Promise<InsightCronResult> {
  const tdb = trendDatabase();
  const store = branchStore(tdb);
  const now = () => new Date();
  const models = new Map<string, ReturnType<typeof insightModelWithUsage>>();
  const result = await runInsightCron({
    listBranchStates: () => listBranchPaperStates(tdb, TRENDS_SUBJECT),
    loadMarks: () => loadInsightMarks(tdb, TRENDS_SUBJECT),
    claim: (branchId, at, leaseUntil) =>
      claimInsightBranch(tdb, {
        branchId,
        subject: TRENDS_SUBJECT,
        now: at,
        leaseUntil,
      }),
    runBranch: async (branchId, shouldStop) => {
      const model = insightModelWithUsage();
      models.set(branchId, model);
      const run = await runInsightBranch({
        branchId,
        subject: TRENDS_SUBJECT,
        store,
        callModel: model.callModel,
        now,
        shouldStop,
      });
      return { ...run, usage: model.usage() };
    },
    // 지점이 중간에 던졌어도(AI 를 부른 뒤 저장 실패 등) 든 돈은 더한다
    release: (branchId, mark, usage) =>
      releaseInsightBranch(tdb, {
        branchId,
        subject: TRENDS_SUBJECT,
        mark,
        usage: usage ?? models.get(branchId)?.usage() ?? null,
        now: new Date(),
      }),
    now,
  });
  for (const { branchId, error } of result.errors)
    await recordErrorLog({
      source: "server",
      kind: "api-error",
      route: INSIGHT_CRON_ROUTE,
      method: "GET",
      status: 200,
      action: "exam-analysis-insight-cron",
      message: "학교 경향 인사이트 배치 — 지점 하나가 실패했습니다.",
      detail: describeError(error),
      context: { branchId },
    });
  return result;
}
