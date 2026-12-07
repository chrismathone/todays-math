/**
 * 기출분석 «학교 경향» 탭의 읽기 라우트 속 — mathlab `api/exam-analysis/trends` GET · `trends/insights` 를 옮겼다.
 *
 * 누가 어느 지점을 보는지(권한 · 메뉴 관문)와 DB 는 인자로 받는다 — B 걸음에서 ea-core 의 바탕
 * (강사 · 원장 · 최고관리자 · 같은 지점 강사끼리 봄)과 Prisma 로 채운다. 라우트 파일은 `withErrorLog` 를 두른다.
 *
 * - 대시보드: 지점의 시험지 전부로 같은 시험을 가른 뒤 거르고, 거른 대표의 문항만 읽어 그 자리에서 집계한다.
 * - 학교별 경향 목록: 배치가 집계해 둔 줄. 🔴 `period = 'ai-insight'` 줄(인사이트 칸 · 지점 표시 줄)은 뺀다 —
 *   저장소가 거르고, 여기서 한 번 더 거른다.
 * - 인사이트: 배치가 만들어 둔 칸을 읽기만 한다(누를 때마다 AI 를 부르지 않는다).
 */
import {
  schoolTrendListResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
  trendInsightsQuerySchema,
  trendsQuerySchema,
  type TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";
import { jsonOk, validationError } from "@/lib/apiResponse";

import { insightScopeForFilter, type InsightPaper } from "./examIdentity";
import { INSIGHT_PERIOD, insightRowId } from "./insightBatch";
import { insightViewOf } from "./insightRecords";
import { schoolTrendCardOf } from "./schoolTrendAggregate";
import { buildTrendDashboard, selectTrendPapers } from "./trendDashboard";

/** 오늘의수학 기출분석은 수학만 */
export const TRENDS_SUBJECT = "MATH";

export interface TrendViewer {
  /** 이 사람이 보는 지점 */
  branchId: string;
}

export interface StoredTrendRow {
  id: string;
  schoolName: string | null;
  grade: string;
  period: string;
  sampleSize: number;
  trendData: unknown;
  trendSummary: unknown;
}

export interface TrendReadStore {
  /** 이 지점 · 과목의 시험지 전부(분석 중인 것 포함 — 같은 시험 가르기는 분석이 끝난 것만 본다) */
  loadPapers(branchId: string, subject: string): Promise<InsightPaper[]>;
  /** 시험지 id → 가장 최근 분석의 questions JSON */
  loadQuestions(paperIds: string[]): Promise<Map<string, unknown>>;
  /** 원본 where(지점 · 과목 · 학년 · 학교명 포함) · updated_at 내림차순 · 50줄 — `excludePeriod` 줄은 빼고 */
  listSchoolTrendRows(args: {
    branchId: string;
    subject: string;
    schoolName?: string;
    grade?: string;
    excludePeriod: string;
  }): Promise<StoredTrendRow[]>;
  loadInsightRow(id: string): Promise<{
    aiInsight: string | null;
    trendSummary: unknown;
    sampleSize: number;
  } | null>;
}

export interface TrendHandlerDeps {
  /** 권한 · 메뉴 관문을 지난 사람의 지점 — 막히면 그 응답(401 · 403)을 돌려준다 */
  resolveViewer(request: Request): Promise<TrendViewer | Response>;
  store: TrendReadStore;
}

const queryOf = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams.entries());

export function createTrendHandlers(deps: TrendHandlerDeps) {
  const { store } = deps;

  async function getTrends(request: Request): Promise<Response> {
    const viewer = await deps.resolveViewer(request);
    if (viewer instanceof Response) return viewer;
    const parsed = trendsQuerySchema.safeParse(queryOf(request));
    if (!parsed.success) return validationError(parsed.error);
    const { mode, grade = "", schoolName = "" } = parsed.data;

    if (mode === "dashboard") {
      const papers = await store.loadPapers(viewer.branchId, TRENDS_SUBJECT);
      const { shown, duplicatesSkipped } = selectTrendPapers({
        papers,
        grade,
        schoolSearch: schoolName,
      });
      const questions = shown.length
        ? await store.loadQuestions(shown.map((p) => p.id))
        : new Map<string, unknown>();
      const dashboard = buildTrendDashboard(
        shown.map((p) => questions.get(p.id) ?? null),
      );
      return jsonOk(trendDashboardResponseSchema, {
        data: { ...dashboard, duplicatesSkipped },
      });
    }

    const rows = await store.listSchoolTrendRows({
      branchId: viewer.branchId,
      subject: TRENDS_SUBJECT,
      ...(schoolName ? { schoolName } : {}),
      ...(grade ? { grade } : {}),
      excludePeriod: INSIGHT_PERIOD,
    });
    return jsonOk(schoolTrendListResponseSchema, {
      data: rows
        .filter((r) => r.period !== INSIGHT_PERIOD)
        .map(schoolTrendCardOf),
    });
  }

  async function getInsights(request: Request): Promise<Response> {
    const viewer = await deps.resolveViewer(request);
    if (viewer instanceof Response) return viewer;
    const parsed = trendInsightsQuerySchema.safeParse(queryOf(request));
    if (!parsed.success) return validationError(parsed.error);
    const { grade = "", schoolName = "" } = parsed.data;

    const papers = await store.loadPapers(viewer.branchId, TRENDS_SUBJECT);
    const { representatives } = selectTrendPapers({
      papers,
      grade: "",
      schoolSearch: "",
    });
    const scope = insightScopeForFilter({
      representatives,
      grade,
      schoolSearch: schoolName,
    });

    let data: TrendInsightState;
    if (scope.kind !== "scope") {
      data = scope;
    } else {
      const row = await store.loadInsightRow(
        insightRowId(viewer.branchId, TRENDS_SUBJECT, scope),
      );
      const view = row ? insightViewOf(row) : null;
      data = view
        ? {
            kind: "scope",
            insight: view.insight,
            sampleSize: view.sampleSize,
            duplicatesSkipped: view.duplicatesSkipped,
            generatedAt: view.generatedAt,
          }
        : {
            kind: "scope",
            insight: null,
            sampleSize: 0,
            duplicatesSkipped: 0,
            generatedAt: null,
          };
    }
    return jsonOk(trendInsightResponseSchema, { data });
  }

  return { getTrends, getInsights };
}
