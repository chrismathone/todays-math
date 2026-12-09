import { createHash } from "node:crypto";

import {
  byUpload,
  dedupeExams,
  schoolKeyOf,
  type InsightPaper,
  type ScopeKey,
} from "./examIdentity";

export {
  dedupeExams,
  examIdentityKey,
  insightScopeForFilter,
  normalizeSchoolName,
  readExamMeta,
  readFileHashes,
  type DedupeResult,
  type ExamMeta,
  type FilterScope,
  type InsightPaper,
  type ScopeKey,
} from "./examIdentity";

/**
 * 학교 경향 «AI 트렌드 인사이트»를 시험지 분석이 끝날 때마다 저절로 다시 만드는 배치의 속.
 *
 * 원장님 2026-12-07 «인사이트 생성을 새 시험지가 업로드될때마다 알아서 배치 돌릴 수 있도록해.
 * 중복시험지로 하지 않도록 알아서».
 *
 * mathlab 은 [인사이트 생성]을 누를 때마다 그 자리의 집계로 AI 를 불렀고 결과를 저장하지 않았다
 * (`api/exam-analysis/trends/insights` — `mathlab_exam_school_trend.ai_insight` 칸은 있었지만 쓰는 곳이 없었다).
 * 또 같은 시험을 여러 번 올리면(빈 시험지 + 학생 답안지들) 집계에 그 수만큼 들어갔다.
 *
 * 여기서는:
 * 1. **같은 시험은 한 장만 센다** — 학교 · 학년 · 과목 · 연도 · 학기 · 중간/기말 · 문항 수가 같거나
 *    올린 파일(sha256)이 같으면 같은 시험이다. 가장 먼저 올린 장이 대표다(나중에 온 사본이 대표를 바꾸지 않는다).
 * 2. **화면의 거르기 칸마다 하나** — 전체 · 학년 · 학교 · 학교×학년. 칸의 지문은 «대표 시험지와 그 최신 분석»의
 *    목록이라, 같은 시험이 또 와도 지문이 안 바뀌고 AI 를 부르지 않는다.
 * 3. **연달아 올리는 것을 한 번에 묶는다** — 지점의 시험지가 마지막으로 바뀐 뒤 `INSIGHT_SETTLE_MS` 를 기다린다.
 * 4. **시험지 묶음이 같은 칸은 AI 를 한 번만 부른다**(학년이 하나뿐인 학교의 «학교»와 «학교×학년» 등).
 * 5. AI 가 실패하면 mathlab 처럼 규칙 기반 글을 두고, `INSIGHT_MAX_AI_ATTEMPTS` 번까지 다음 배치에서 다시 해 본다.
 *
 * DB · AI · 시각은 밖에서 넣는다(`runInsightBatch` 의 deps). 저장 자리는 마이그레이션 없이
 * `mathlab_exam_school_trend` 한 줄 = 한 칸(`period = INSIGHT_PERIOD`) — 학교별 집계 줄(`period = YYYY-MM`)과 섞이지 않는다.
 */

/** `mathlab_exam_school_trend.period` 에 이 값으로 둔다 — 학교별 집계 줄(YYYY-MM)과 가른다 */
export const INSIGHT_PERIOD = "ai-insight";
/** 집계식 · 지시문을 바꾸면 올린다 — 모든 칸이 한 번 다시 만들어진다 */
export const INSIGHT_VERSION = "1";
/** 지점의 시험지가 마지막으로 바뀐 뒤 이만큼 조용해야 돈다 */
export const INSIGHT_SETTLE_MS = 3 * 60 * 1000;
/** AI 가 실패한 칸을 다음 배치에서 다시 해 보는 횟수의 끝 */
export const INSIGHT_MAX_AI_ATTEMPTS = 3;

export interface InsightScope extends ScopeKey {
  /** 화면에 쓸 학교 이름(그 학교의 첫 대표 시험지에 적힌 것) */
  schoolName: string | null;
  /** 대표 시험지 — 올린 차례 */
  papers: InsightPaper[];
  fingerprint: string;
}

function fingerprintOf(papers: readonly InsightPaper[]) {
  const body = papers
    .map((p) => `${p.id}:${p.latestAnalysisId}`)
    .sort()
    .join("\n");
  return createHash("sha256")
    .update(`v${INSIGHT_VERSION}\n${body}`)
    .digest("hex");
}

/** 대표 시험지로 화면의 거르기 칸(전체 · 학년 · 학교 · 학교×학년)을 만든다 */
export function insightScopes(
  representatives: readonly InsightPaper[],
): InsightScope[] {
  const map = new Map<
    string,
    { key: ScopeKey; schoolName: string | null; papers: InsightPaper[] }
  >();
  const add = (key: ScopeKey, schoolName: string | null, p: InsightPaper) => {
    const id = `${key.grade}\u0000${key.schoolKey ?? ""}`;
    const slot = map.get(id) ?? { key, schoolName, papers: [] };
    slot.papers.push(p);
    map.set(id, slot);
  };
  for (const p of [...representatives].sort(byUpload)) {
    const grade = p.grade.trim();
    const school = schoolKeyOf(p);
    add({ grade: "", schoolKey: null }, null, p);
    if (grade) add({ grade, schoolKey: null }, null, p);
    if (school) {
      add({ grade: "", schoolKey: school }, p.schoolName, p);
      if (grade) add({ grade, schoolKey: school }, p.schoolName, p);
    }
  }
  return [...map.values()].map(({ key, schoolName, papers }) => ({
    ...key,
    schoolName,
    papers,
    fingerprint: fingerprintOf(papers),
  }));
}

/** 한 칸 = `mathlab_exam_school_trend` 한 줄. id 를 정해 두어 다시 만들면 같은 줄을 덮는다 */
export function insightRowId(
  branchId: string,
  subject: string,
  scope: ScopeKey,
): string {
  return `insight:${branchId}:${subject}:${scope.grade || "*"}:${scope.schoolKey ?? "*"}`;
}

/** 저장된 칸 — 어댑터가 `trend_summary` 에서 읽어 넘긴다 */
export interface StoredInsightRow {
  id: string;
  fingerprint: string | null;
  source: "ai" | "rule" | null;
  /** 이 지문으로 AI 가 실패한 횟수 */
  aiAttempts: number;
}

export interface PlannedScope extends InsightScope {
  rowId: string;
  /** 같은 지문으로 앞서 AI 가 실패한 횟수 */
  priorAiAttempts: number;
}

export interface InsightJob {
  fingerprint: string;
  /** AI 에 넘길 대표 시험지 */
  papers: InsightPaper[];
  /** 이 결과를 저장할 칸들 */
  scopes: PlannedScope[];
}

export interface InsightPlan {
  status: "empty" | "waiting" | "ready";
  /** waiting 일 때 — 이 시각 뒤에 다시 */
  waitUntil?: Date;
  jobs: InsightJob[];
  keep: string[];
  remove: string[];
  representatives: InsightPaper[];
  duplicateOf: Record<string, string>;
}

export function planInsightRefresh(args: {
  branchId: string;
  subject: string;
  /** 이 지점 · 과목의 시험지 전부(분석 중인 것 포함 — 기다림을 재는 데 쓴다) */
  papers: readonly InsightPaper[];
  stored: readonly StoredInsightRow[];
  now: Date;
  /**
   * AI 를 부르나(기본 참). 거짓이면 규칙 기반 글 칸을 «AI 로 다시 해 볼 것»으로 보지 않는다 — 오늘 영어 «기출분석»은
   * 값이 드는 AI 를 기본으로 끄고 규칙 기반 글만 둔다(2026-12-08). 켜면 같은 칸이 AI 로 다시 만들어진다.
   */
  aiEnabled?: boolean;
}): InsightPlan {
  const { branchId, subject, papers, stored, now, aiEnabled = true } = args;
  const lastChange = papers.reduce(
    (m, p) => Math.max(m, p.updatedAt.getTime()),
    Number.NEGATIVE_INFINITY,
  );
  if (lastChange > now.getTime() - INSIGHT_SETTLE_MS) {
    return {
      status: "waiting",
      waitUntil: new Date(lastChange + INSIGHT_SETTLE_MS),
      jobs: [],
      keep: [],
      remove: [],
      representatives: [],
      duplicateOf: {},
    };
  }

  const { representatives, duplicateOf } = dedupeExams(papers);
  const scopes = insightScopes(representatives);
  const storedById = new Map(stored.map((r) => [r.id, r]));
  const live = new Set<string>();
  const keep: string[] = [];
  const jobs = new Map<string, InsightJob>();

  for (const scope of scopes) {
    const rowId = insightRowId(branchId, subject, scope);
    live.add(rowId);
    const row = storedById.get(rowId);
    const same = row?.fingerprint === scope.fingerprint;
    const priorAiAttempts = same ? (row?.aiAttempts ?? 0) : 0;
    const retry =
      aiEnabled &&
      same &&
      row?.source === "rule" &&
      priorAiAttempts < INSIGHT_MAX_AI_ATTEMPTS;
    if (same && !retry) {
      keep.push(rowId);
      continue;
    }
    const job = jobs.get(scope.fingerprint) ?? {
      fingerprint: scope.fingerprint,
      papers: scope.papers,
      scopes: [],
    };
    job.scopes.push({ ...scope, rowId, priorAiAttempts });
    jobs.set(scope.fingerprint, job);
  }

  return {
    status: representatives.length ? "ready" : "empty",
    jobs: [...jobs.values()],
    keep,
    remove: stored.map((r) => r.id).filter((id) => !live.has(id)),
    representatives,
    duplicateOf,
  };
}

export interface InsightRowWrite<TInsight> extends ScopeKey {
  id: string;
  branchId: string;
  subject: string;
  schoolName: string | null;
  fingerprint: string;
  source: "ai" | "rule";
  aiAttempts: number;
  /** 센 시험지 수(대표) */
  sampleSize: number;
  paperIds: string[];
  /** 이 칸의 대표에 붙어 걸러 낸 사본 수 */
  duplicatesSkipped: number;
  insight: TInsight;
  generatedAt: Date;
}

export interface InsightBatchDeps<TInsight> {
  branchId: string;
  subject: string;
  loadPapers(): Promise<InsightPaper[]>;
  loadRows(): Promise<StoredInsightRow[]>;
  /**
   * AI — 대표 시험지 id 로 집계해 부른다. 없으면 AI 를 부르지 않고 규칙 기반 글(`fallback`)만 둔다
   * (오늘 영어 «기출분석»의 기본 · 2026-12-08). 그때는 «AI 실패»가 아니라 다시 해 보지 않는다.
   */
  generate?(paperIds: string[]): Promise<TInsight>;
  /** 규칙 기반(mathlab 대체 경로) */
  fallback(paperIds: string[]): TInsight | Promise<TInsight>;
  save(write: InsightRowWrite<TInsight>): Promise<void>;
  remove(ids: string[]): Promise<void>;
  now(): Date;
  /**
   * 새 묶음을 시작하기 전에 묻는다 — true 면 남은 묶음을 이번에는 하지 않는다(함수 실행 시간 상한).
   * 이미 저장한 칸은 새 지문을 가져 다음 배치는 남은 것만 한다.
   */
  shouldStop?(): boolean;
}

export interface InsightBatchResult {
  status: InsightPlan["status"];
  waitUntil?: Date;
  aiCalls: number;
  ruleFallbacks: number;
  saved: number;
  removed: number;
  kept: number;
  /** 시간이 다 되어 시작하지 않은 묶음 수 — 0 이 아니면 이 지점을 다음 배치에서 이어서 돈다 */
  deferred: number;
  /** AI 가 실패해 규칙 기반 글로 두었고 아직 다시 해 볼 횟수가 남은 칸이 있다 */
  retryPending: boolean;
}

/** 한 지점 · 과목을 한 번 돈다. 같은 지점을 둘이 동시에 돌리지 않게 막는 것은 부르는 쪽(잠금)의 일이다 */
export async function runInsightBatch<TInsight>(
  deps: InsightBatchDeps<TInsight>,
): Promise<InsightBatchResult> {
  const [papers, stored] = await Promise.all([
    deps.loadPapers(),
    deps.loadRows(),
  ]);
  const plan = planInsightRefresh({
    branchId: deps.branchId,
    subject: deps.subject,
    papers,
    stored,
    now: deps.now(),
    aiEnabled: deps.generate !== undefined,
  });
  const result: InsightBatchResult = {
    status: plan.status,
    waitUntil: plan.waitUntil,
    aiCalls: 0,
    ruleFallbacks: 0,
    saved: 0,
    removed: 0,
    kept: plan.keep.length,
    deferred: 0,
    retryPending: false,
  };
  if (plan.status === "waiting") return result;

  const dupCount = new Map<string, number>();
  for (const rep of Object.values(plan.duplicateOf)) {
    dupCount.set(rep, (dupCount.get(rep) ?? 0) + 1);
  }

  for (const [index, job] of plan.jobs.entries()) {
    if (deps.shouldStop?.()) {
      result.deferred = plan.jobs.length - index;
      break;
    }
    const paperIds = job.papers.map((p) => p.id);
    let insight: TInsight;
    let ok = true;
    const ruleOnly = deps.generate === undefined;
    if (deps.generate) {
      result.aiCalls += 1;
      try {
        insight = await deps.generate(paperIds);
      } catch {
        ok = false;
        result.ruleFallbacks += 1;
        insight = await deps.fallback(paperIds);
      }
    } else {
      ok = false;
      insight = await deps.fallback(paperIds);
    }
    const generatedAt = deps.now();
    for (const scope of job.scopes) {
      const aiAttempts = ok || ruleOnly ? 0 : scope.priorAiAttempts + 1;
      if (!ok && !ruleOnly && aiAttempts < INSIGHT_MAX_AI_ATTEMPTS)
        result.retryPending = true;
      await deps.save({
        id: scope.rowId,
        branchId: deps.branchId,
        subject: deps.subject,
        grade: scope.grade,
        schoolKey: scope.schoolKey,
        schoolName: scope.schoolName,
        fingerprint: job.fingerprint,
        source: ok ? "ai" : "rule",
        aiAttempts,
        sampleSize: scope.papers.length,
        paperIds,
        duplicatesSkipped: scope.papers.reduce(
          (n, p) => n + (dupCount.get(p.id) ?? 0),
          0,
        ),
        insight,
        generatedAt,
      });
      result.saved += 1;
    }
  }

  if (plan.remove.length) {
    await deps.remove(plan.remove);
    result.removed = plan.remove.length;
  }
  return result;
}
