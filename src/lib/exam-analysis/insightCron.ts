/**
 * 학교 경향 인사이트 배치를 운영에 잇는 속 — 5분 cron · 지점 하나 돌기(인사이트 칸 + 학교별 집계).
 *
 * 검토서 §6 «이식 때 이을 것»:
 * ① 5분 cron — 시험지 `updated_at` 이 그 지점 인사이트의 «마지막 확인»보다 늦은 지점만 돈다.
 *    지점마다 `pg_try_advisory_xact_lock` 으로 잡는다. AI 를 부르는 동안 트랜잭션을 열어 두지 않도록,
 *    잠금은 «임대»(지점 표시 줄의 `leaseUntil`)를 적는 짧은 트랜잭션에만 쓴다 — `claim` 이 그 일이다.
 * ② `generate` = Claude(전송은 부르는 쪽) · `fallback` = mathlab 규칙 기반 글(네 영역 라벨).
 * ④ 학교별 집계(mathlab «데이터 집계»)도 같은 차례에.
 *
 * DB · 전송 · 시각은 밖에서 넣는다 — 이 파일은 운영 DB 도 유료 API 도 모른다.
 */
import type { ExamAnalysisUsageRecord } from "./usage";
import { dedupeExams, type InsightPaper } from "./examIdentity";
import {
  INSIGHT_VERSION,
  runInsightBatch,
  type InsightBatchResult,
} from "./insightBatch";
import {
  insightRowRecord,
  storedInsightRowOf,
  type InsightMark,
  type InsightRecord,
} from "./insightRecords";
import {
  buildSchoolTrendRows,
  schoolTrendPeriod,
  type SchoolTrendRow,
} from "./schoolTrendAggregate";
import { buildTrendDashboard, type TrendDashboard } from "./trendDashboard";
import {
  describeInsightRange,
  generateTrendInsight,
  insightInputOf,
  ruleBasedInsight,
  type InsightTextModel,
} from "./trendInsight";

export type { InsightMark } from "./insightRecords";

/** 다른 실행이 지점을 잡고 있다고 보는 기한 — 함수 실행 상한(300초)보다 길게 */
export const INSIGHT_CRON_LEASE_MS = 6 * 60 * 1000;
/** 한 번의 cron 이 새 일을 시작하는 시간 — 그 뒤 AI 한 번(최대 60초)이 끝나도 300초 안 */
export const INSIGHT_CRON_BUDGET_MS = 200 * 1000;

/** 지점의 시험지 상태 — `GROUP BY branch_id` 한 번으로 읽는다 */
export interface BranchPaperState {
  /** 지점 열쇠 — 지점 id 또는 `none`(지점 칸이 빈 «지점 없음» 시험지 한 갈래 · 원장님 2026-12-08) */
  branchId: string;
  paperCount: number;
  lastPaperUpdatedAt: Date | null;
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** 시험지가 마지막 확인 뒤에 바뀐 지점인가(지움 · 판 바뀜 · 다시 해 볼 칸 포함) */
export function insightBranchDue(
  state: BranchPaperState | undefined,
  mark: InsightMark | null,
  /** 표시 줄이 가져야 할 판 — AI 없이 도는 과목은 `insightMarkVersion(false)`(켜면 판이 달라져 다시 돈다) */
  version: string = INSIGHT_VERSION,
): boolean {
  if (!state) return !!mark && mark.paperCount > 0;
  if (!mark) return state.paperCount > 0;
  return (
    mark.version !== version ||
    mark.retry ||
    mark.paperCount !== state.paperCount ||
    mark.lastPaperUpdatedAt !== iso(state.lastPaperUpdatedAt)
  );
}

/** 표시 줄의 판 — AI 없이 돈 지점은 판을 달리 적어, AI 를 켜면 바뀐 시험지가 없어도 한 번 다시 돈다 */
export function insightMarkVersion(aiEnabled: boolean): string {
  return aiEnabled ? INSIGHT_VERSION : `${INSIGHT_VERSION}:rule`;
}

/** 지점 하나를 도는 데 쓰는 저장소 — B 걸음에서 Prisma(ea-core 의 읽기 층)로 채운다 */
export interface InsightBranchStore {
  /** 이 지점 · 과목의 시험지 전부(분석 중인 것 포함) */
  loadPapers(branchId: string, subject: string): Promise<InsightPaper[]>;
  /** 시험지 id → 가장 최근 분석의 questions JSON */
  loadQuestions(paperIds: string[]): Promise<Map<string, unknown>>;
  /** id 가 `insight:{지점}:{과목}:` 로 시작하는 줄 */
  loadInsightRows(
    branchId: string,
    subject: string,
  ): Promise<{ id: string; trendSummary: unknown }[]>;
  saveInsightRow(record: InsightRecord): Promise<void>;
  /** id 가 `school:{지점}:{과목}:` 로 시작하는 줄 */
  loadSchoolRowIds(branchId: string, subject: string): Promise<string[]>;
  saveSchoolRow(row: SchoolTrendRow): Promise<void>;
  /** 이 지점의 줄만 지운다 */
  removeRows(branchId: string, ids: string[]): Promise<void>;
}

export interface InsightBranchResult extends InsightBatchResult {
  /** 다시 집계한 학교별 줄 수 */
  schoolRows: number;
}

/**
 * 지점 하나를 한 번 돈다 — 인사이트 칸(`runInsightBatch`)과 학교별 집계.
 * 같은 지점을 둘이 동시에 돌리지 않게 막는 것은 부르는 쪽(cron 의 claim)의 일이다.
 */
export async function runInsightBranch(args: {
  branchId: string;
  subject: string;
  store: InsightBranchStore;
  /** 없으면 AI 를 부르지 않고 규칙 기반 글만 둔다(오늘 영어의 기본 · 2026-12-08) */
  callModel: InsightTextModel | null;
  now(): Date;
  shouldStop?(): boolean;
}): Promise<InsightBranchResult> {
  const { branchId, subject, store, callModel } = args;
  const papers = await store.loadPapers(branchId, subject);
  const byId = new Map(papers.map((p) => [p.id, p]));

  // 같은 묶음에 generate 가 실패하면 fallback 이 같은 집계를 다시 쓴다
  const built = new Map<
    string,
    Promise<{ dashboard: TrendDashboard; range: string }>
  >();
  const build = (paperIds: string[]) => {
    const key = paperIds.join(",");
    let hit = built.get(key);
    if (!hit) {
      hit = store.loadQuestions(paperIds).then((questions) => ({
        dashboard: buildTrendDashboard(
          paperIds.map((id) => questions.get(id) ?? null),
          subject,
        ),
        range: describeInsightRange(
          paperIds
            .map((id) => byId.get(id))
            .filter((p): p is InsightPaper => !!p),
        ),
      }));
      built.set(key, hit);
    }
    return hit;
  };

  const batch = await runInsightBatch({
    branchId,
    subject,
    loadPapers: async () => papers,
    loadRows: async () =>
      (await store.loadInsightRows(branchId, subject)).map(storedInsightRowOf),
    ...(callModel
      ? {
          generate: async (paperIds: string[]) => {
            const { dashboard, range } = await build(paperIds);
            return generateTrendInsight({
              input: insightInputOf(dashboard),
              range,
              callModel,
              subject,
            });
          },
        }
      : {}),
    fallback: async (paperIds) =>
      ruleBasedInsight(
        insightInputOf((await build(paperIds)).dashboard),
        subject,
      ),
    save: (write) => store.saveInsightRow(insightRowRecord(write)),
    remove: (ids) => store.removeRows(branchId, ids),
    now: args.now,
    shouldStop: args.shouldStop,
  });
  if (batch.status === "waiting") return { ...batch, schoolRows: 0 };

  // 학교별 집계 — 대표 시험지만, 학교 × 학년마다 한 줄. 없어진 묶음의 줄은 지운다
  const { representatives } = dedupeExams(papers);
  const questions = representatives.length
    ? await store.loadQuestions(representatives.map((p) => p.id))
    : new Map<string, unknown>();
  const rows = buildSchoolTrendRows({
    branchId,
    subject,
    period: schoolTrendPeriod(args.now()),
    papers: representatives.map((paper) => ({
      paper,
      questions: questions.get(paper.id) ?? null,
    })),
  });
  for (const row of rows) await store.saveSchoolRow(row);
  const live = new Set(rows.map((r) => r.id));
  const stale = (await store.loadSchoolRowIds(branchId, subject)).filter(
    (id) => !live.has(id),
  );
  if (stale.length) await store.removeRows(branchId, stale);
  return { ...batch, schoolRows: rows.length };
}

export type BranchOutcome =
  /** 다른 실행이 잡고 있다 */
  | "busy"
  /** 시험지가 막 바뀌어 조용해지기를 기다린다 */
  | "waiting"
  | "done"
  /** 시간이 다 되어 남긴 묶음이 있다 — 다음 cron 이 잇는다 */
  | "deferred"
  /** 이번 cron 의 시간 예산이 다 되어 시작하지 않았다 */
  | "later"
  | "error";

export interface InsightCronDeps {
  /** 시험지가 있는 지점마다 하나(이 과목) */
  listBranchStates(): Promise<BranchPaperState[]>;
  /** 지점 id → 표시 줄 */
  loadMarks(): Promise<Map<string, InsightMark>>;
  /**
   * 지점을 잡는다 — 짧은 트랜잭션에서 `pg_try_advisory_xact_lock` 을 얻고, 표시 줄의 임대가 비었거나
   * 지났으면 `leaseUntil` 을 적고 true. 잠금을 못 얻거나 임대 중이면 false.
   */
  claim(branchId: string, now: Date, leaseUntil: Date): Promise<boolean>;
  runBranch(
    branchId: string,
    shouldStop: () => boolean,
  ): Promise<InsightBranchRun>;
  /**
   * 임대를 푼다. mark 가 있으면 «마지막 확인»을 그것으로 바꾸고, null 이면 앞의 확인을 그대로 둔 채 임대만 푼다.
   * 그 실행의 AI 사용량(없거나 모르면 null)은 표시 줄의 누계에 더한다 — 끝까지 못 돈 실행도 돈은 들었다.
   */
  release(
    branchId: string,
    mark: InsightMark | null,
    usage: ExamAnalysisUsageRecord | null,
  ): Promise<void>;
  now(): Date;
  /** 표시 줄의 판(기본 `INSIGHT_VERSION`) — AI 없이 도는 과목은 `insightMarkVersion(false)` */
  version?: string;
  /** 이 cron 이 시작한 시각 — 한 번의 cron 이 과목을 이어 돌 때 시간 예산을 나눠 쓴다(기본: 지금) */
  startedAt?: number;
}

/** cron 이 지점 하나를 돈 결과 — 그 실행의 AI 사용량을 곁들인다(전송을 감싼 쪽이 센다) */
export type InsightBranchRun = InsightBranchResult & {
  usage?: ExamAnalysisUsageRecord | null;
};

export interface InsightCronBranch {
  branchId: string;
  outcome: BranchOutcome;
  result?: InsightBranchRun;
}

export interface InsightCronResult {
  branches: InsightCronBranch[];
  /** 지점에서 난 오류 — 다음 지점은 그대로 돈다. 부르는 쪽이 오류 기록에 남긴다 */
  errors: { branchId: string; error: unknown }[];
}

/** cron 한 번 — 바뀐 지점을 차례로, 시간 예산 안에서 */
export async function runInsightCron(
  deps: InsightCronDeps,
): Promise<InsightCronResult> {
  const started = deps.startedAt ?? deps.now().getTime();
  const version = deps.version ?? INSIGHT_VERSION;
  const overBudget = () =>
    deps.now().getTime() - started >= INSIGHT_CRON_BUDGET_MS;
  const [states, marks] = await Promise.all([
    deps.listBranchStates(),
    deps.loadMarks(),
  ]);
  const stateBy = new Map(states.map((s) => [s.branchId, s]));
  const branchIds = [
    ...new Set([...states.map((s) => s.branchId), ...marks.keys()]),
  ].filter((id) =>
    insightBranchDue(stateBy.get(id), marks.get(id) ?? null, version),
  );

  const result: InsightCronResult = { branches: [], errors: [] };
  for (const branchId of branchIds) {
    if (overBudget()) {
      result.branches.push({ branchId, outcome: "later" });
      continue;
    }
    const now = deps.now();
    const claimed = await deps.claim(
      branchId,
      now,
      new Date(now.getTime() + INSIGHT_CRON_LEASE_MS),
    );
    if (!claimed) {
      result.branches.push({ branchId, outcome: "busy" });
      continue;
    }
    const state = stateBy.get(branchId);
    let mark: InsightMark | null = null;
    let usage: ExamAnalysisUsageRecord | null = null;
    try {
      const run = await deps.runBranch(branchId, overBudget);
      usage = run.usage ?? null;
      const outcome: BranchOutcome =
        run.status === "waiting"
          ? "waiting"
          : run.deferred > 0
            ? "deferred"
            : "done";
      if (outcome === "done") {
        mark = {
          version,
          paperCount: state?.paperCount ?? 0,
          lastPaperUpdatedAt: iso(state?.lastPaperUpdatedAt ?? null),
          retry: run.retryPending,
          checkedAt: deps.now().toISOString(),
          leaseUntil: null,
        };
      }
      result.branches.push({ branchId, outcome, result: run });
    } catch (error) {
      result.errors.push({ branchId, error });
      result.branches.push({ branchId, outcome: "error" });
    } finally {
      await deps.release(branchId, mark, usage);
    }
  }
  return result;
}
