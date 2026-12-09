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
 * - 지점: 원장 · 강사는 자기 지점. 최고관리자는 지점이 없어 `branch` 로 고른다 — 고르지 않았으면 가장 최근에
 *   분석이 끝난 시험지의 지점(리드 2026-12-07). 🔴 `branch` 는 최고관리자일 때만 읽는다.
 * - «지점 없음»(원장님 2026-12-08): 지점 없는 최고관리자가 올린 시험지는 한 묶음이다. 여기서 «지점»은 글자 열쇠
 *   (`examBranchKeyOf` — 지점 id 또는 `none`)이고, 칸으로 바꾸는 것은 저장소(Prisma · `trendTableSql`)가 한다.
 */
import { z } from "zod";

import {
  schoolTrendListResponseSchema,
  trendBranchKeySchema,
  trendBranchesQuerySchema,
  trendBranchesResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
  trendInsightsQuerySchema,
  trendsQuerySchema,
  type TrendBranchOption,
  type TrendBranches,
  type TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";
import { jsonOk, validationError } from "@/lib/apiResponse";

import { insightScopeForFilter, type InsightPaper } from "./examIdentity";
import { INSIGHT_PERIOD, insightRowId } from "./insightBatch";
import { insightViewOf } from "./insightRecords";
import { schoolTrendCardOf } from "./schoolTrendAggregate";
import {
  buildTrendDashboard,
  emptyTrendDashboard,
  selectTrendPapers,
} from "./trendDashboard";

/** 수학 «기출분석»의 학교 경향 — 영어(오늘 영어 «기출분석» · 2026-12-08)는 영어 라우트가 `subject` 로 넘긴다 */
export const TRENDS_SUBJECT = "MATH";
export type TrendSubject = "MATH" | "ENGLISH";

/** 관문을 지난 사람 — 지점 사람은 그 지점, 최고관리자는 모든 지점(고른다) */
export type TrendViewer = { branchId: string } | { allBranches: true };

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
  /** 분석이 끝난 시험지가 있는 지점 — 가장 최근에 분석이 끝난 지점부터 */
  listAnalyzedBranches(subject: string): Promise<TrendBranchOption[]>;
  branchName(branchId: string): Promise<string | null>;
}

export interface TrendHandlerDeps {
  /** 권한 · 메뉴 관문을 지난 사람의 지점 — 막히면 그 응답(401 · 403)을 돌려준다 */
  resolveViewer(request: Request): Promise<TrendViewer | Response>;
  store: TrendReadStore;
  /**
   * 이 라우트가 보는 과목(기본 수학). 🔴 한 라우트는 한 과목만 — 영어 경향은 `/api/exam-analysis/english/trends/**` 가
   * `ENGLISH` 로 만든 처리기를 쓴다. 시험지 · 지점 목록 · 학교별 줄 · 인사이트 칸이 모두 이 과목으로만 묻는다.
   */
  subject?: TrendSubject;
}

const queryOf = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams.entries());

/** 최고관리자가 고른 지점 — uuid 또는 «지점 없음»(`none` — 지점 없는 최고관리자가 올린 시험지 · 원장님 2026-12-08) */
const branchIdSchema = z.object({ branch: trendBranchKeySchema });
const isBranchId = (v: string | undefined): v is string =>
  branchIdSchema.safeParse({ branch: v }).success;

export function createTrendHandlers(deps: TrendHandlerDeps) {
  const { store } = deps;
  const subject: TrendSubject = deps.subject ?? TRENDS_SUBJECT;

  /**
   * 이 요청이 보는 지점 — null 이면 볼 지점이 없다(최고관리자 · 분석된 시험지 없음).
   * 🔴 `branch` 는 최고관리자일 때만 읽는다 — 다른 사람 것은 모양도 따지지 않고 버린다.
   */
  async function branchOf(
    viewer: TrendViewer,
    branch: string | undefined,
  ): Promise<string | null | Response> {
    if ("branchId" in viewer) return viewer.branchId;
    if (branch !== undefined && branch !== "") {
      const asked = branchIdSchema.safeParse({ branch });
      return asked.success ? asked.data.branch : validationError(asked.error);
    }
    const [latest] = await store.listAnalyzedBranches(subject);
    return latest?.id ?? null;
  }

  async function getTrends(request: Request): Promise<Response> {
    const viewer = await deps.resolveViewer(request);
    if (viewer instanceof Response) return viewer;
    const parsed = trendsQuerySchema.safeParse(queryOf(request));
    if (!parsed.success) return validationError(parsed.error);
    const { mode, grade = "", schoolName = "" } = parsed.data;
    const branchId = await branchOf(viewer, parsed.data.branch);
    if (branchId instanceof Response) return branchId;

    if (mode === "dashboard") {
      if (branchId === null)
        return jsonOk(trendDashboardResponseSchema, {
          data: { ...emptyTrendDashboard(), duplicatesSkipped: 0 },
        });
      const papers = await store.loadPapers(branchId, subject);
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
        subject,
      );
      return jsonOk(trendDashboardResponseSchema, {
        data: { ...dashboard, duplicatesSkipped },
      });
    }

    if (branchId === null)
      return jsonOk(schoolTrendListResponseSchema, { data: [] });
    const rows = await store.listSchoolTrendRows({
      branchId,
      subject,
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
    const branchId = await branchOf(viewer, parsed.data.branch);
    if (branchId instanceof Response) return branchId;
    if (branchId === null)
      return jsonOk(trendInsightResponseSchema, { data: { kind: "none" } });

    const papers = await store.loadPapers(branchId, subject);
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
        insightRowId(branchId, subject, scope),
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

  /**
   * 어느 지점을 보나 — 원장 · 강사는 자기 지점(고르기 없음). 최고관리자는 고를 목록과 지금 지점:
   * 주소의 `branch` 가 있는 지점이면 그것(분석된 시험지가 없어도), 아니면 가장 최근에 분석이 끝난 지점.
   */
  async function getBranches(request: Request): Promise<Response> {
    const viewer = await deps.resolveViewer(request);
    if (viewer instanceof Response) return viewer;
    const parsed = trendBranchesQuerySchema.safeParse(queryOf(request));
    if (!parsed.success) return validationError(parsed.error);

    let data: TrendBranches;
    if ("branchId" in viewer) {
      data = {
        canPick: false,
        current: {
          id: viewer.branchId,
          name: (await store.branchName(viewer.branchId)) ?? "",
        },
        options: [],
      };
    } else {
      const options = await store.listAnalyzedBranches(subject);
      const asked = parsed.data.branch;
      const picked = isBranchId(asked)
        ? (options.find((o) => o.id === asked) ??
          (await store
            .branchName(asked)
            .then((name) =>
              name === null ? null : { id: asked, name, paperCount: 0 },
            )))
        : null;
      const current = picked ?? options[0] ?? null;
      data = {
        canPick: true,
        current: current ? { id: current.id, name: current.name } : null,
        options,
      };
    }
    return jsonOk(trendBranchesResponseSchema, { data });
  }

  return { getTrends, getInsights, getBranches };
}
