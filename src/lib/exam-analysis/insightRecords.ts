/**
 * 학교 경향 인사이트 칸과 지점 표시 줄의 저장 꼴 — 마이그레이션 없이 `mathlab_exam_school_trend` 를 쓴다
 * (검토서 §6 «저장»). 순수 함수: 어댑터가 이 꼴 그대로 upsert 하고, 읽은 줄을 여기로 넘긴다.
 *
 * - 인사이트 칸: id `insight:{지점}:{과목}:{학년|*}:{학교|*}` · `period = 'ai-insight'` ·
 *   `ai_insight` = 글(JSON) · `trend_summary` = 지문 · 출처(ai/rule) · 실패 횟수 · 시험지 id · 사본 수 ·
 *   `sample_size` = 대표 수.
 * - 지점 표시 줄(mark): id `insight-mark:{지점}:{과목}` · 같은 period — cron 의 «마지막 확인»과 임대(lease).
 *   인사이트 칸의 id 머리(`insight:`)에 안 걸려 배치가 지우지 않는다.
 * 🔴 학교별 경향 목록(trends GET)은 `period = 'ai-insight'` 줄을 빼고 읽는다(둘 다 이 period 다).
 */
import type { ExamAnalysisUsageRecord } from "./usage";
import {
  INSIGHT_PERIOD,
  INSIGHT_VERSION,
  type InsightRowWrite,
  type StoredInsightRow,
} from "./insightBatch";
import { trendInsightSchema, type TrendInsight } from "./trendInsight";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** 이 지점 · 과목의 인사이트 칸이 갖는 id 머리(`insightRowId` 와 같은 꼴) */
export function insightRowPrefix(branchId: string, subject: string) {
  return `insight:${branchId}:${subject}:`;
}

export function insightMarkId(branchId: string, subject: string) {
  return `insight-mark:${branchId}:${subject}`;
}

/** `mathlab_exam_school_trend` 에 쓸 칸(Prisma 필드 이름) */
export interface TrendTableRecord {
  id: string;
  branchId: string;
  subject: string;
  grade: string;
  period: string;
  schoolName: string | null;
  trendData: Record<string, unknown>;
  trendSummary: Record<string, unknown>;
  aiInsight: string | null;
  sampleSize: number;
}

export interface InsightRecord extends TrendTableRecord {
  aiInsight: string;
}

export function insightRowRecord(
  write: InsightRowWrite<TrendInsight>,
): InsightRecord {
  return {
    id: write.id,
    branchId: write.branchId,
    subject: write.subject,
    grade: write.grade,
    period: INSIGHT_PERIOD,
    schoolName: write.schoolName,
    trendData: { kind: "ai-insight", version: INSIGHT_VERSION },
    trendSummary: {
      version: INSIGHT_VERSION,
      fingerprint: write.fingerprint,
      source: write.source,
      aiAttempts: write.aiAttempts,
      paperIds: write.paperIds,
      duplicatesSkipped: write.duplicatesSkipped,
      schoolKey: write.schoolKey,
      generatedAt: write.generatedAt.toISOString(),
    },
    aiInsight: JSON.stringify(write.insight),
    sampleSize: write.sampleSize,
  };
}

const sourceOf = (v: unknown) => (v === "ai" || v === "rule" ? v : null);

/** 저장된 칸 → 배치가 보는 것. 모양이 깨지면 지문 없음(다시 만든다) */
export function storedInsightRowOf(row: {
  id: string;
  trendSummary: unknown;
}): StoredInsightRow {
  const s = isRecord(row.trendSummary) ? row.trendSummary : {};
  return {
    id: row.id,
    fingerprint: typeof s.fingerprint === "string" ? s.fingerprint : null,
    source: sourceOf(s.source),
    aiAttempts:
      typeof s.aiAttempts === "number" && Number.isInteger(s.aiAttempts)
        ? s.aiAttempts
        : 0,
  };
}

export interface InsightView {
  insight: TrendInsight;
  /** 센 시험지 수(대표) — «시험지 N장 기준» */
  sampleSize: number;
  duplicatesSkipped: number;
  source: "ai" | "rule" | null;
  /** 만든 시각(ISO) — «갱신 시각» */
  generatedAt: string | null;
}

/** 저장된 칸 → 화면이 보는 것. 글이 깨졌으면 null */
export function insightViewOf(row: {
  aiInsight: string | null;
  trendSummary: unknown;
  sampleSize: number;
}): InsightView | null {
  if (!row.aiInsight) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.aiInsight);
  } catch {
    return null;
  }
  const insight = trendInsightSchema.safeParse(parsed);
  if (!insight.success) return null;
  const s = isRecord(row.trendSummary) ? row.trendSummary : {};
  return {
    insight: insight.data,
    sampleSize: row.sampleSize,
    duplicatesSkipped:
      typeof s.duplicatesSkipped === "number" ? s.duplicatesSkipped : 0,
    source: sourceOf(s.source),
    generatedAt: typeof s.generatedAt === "string" ? s.generatedAt : null,
  };
}

/** cron 의 «마지막 확인» — 그때의 시험지 수 · 마지막 변경 시각 · 다시 해 볼 칸 · 임대 기한 */
export interface InsightMark {
  version: string;
  paperCount: number;
  /** 확인할 때 본 시험지의 가장 늦은 updated_at(ISO) — 시험지가 없으면 null */
  lastPaperUpdatedAt: string | null;
  /** AI 가 실패해 다시 해 볼 칸이 남았다 */
  retry: boolean;
  checkedAt: string;
  /** 다른 cron 실행이 이 지점을 돌고 있으면 그 기한(ISO) */
  leaseUntil: string | null;
  /**
   * 이 지점의 인사이트 AI 사용량 누계(토큰 · 비용) — 기본 분석이 분석 행 `summary.usage` 에 두듯
   * 배치는 지점 표시 줄에 둔다(`usage.ts` 의 꼴). 풀 때마다 그 실행의 사용량을 더한다.
   */
  usage?: ExamAnalysisUsageRecord | null;
}

const MARK_KIND = "insight-mark";

export function insightMarkRecord(
  branchId: string,
  subject: string,
  mark: InsightMark,
): TrendTableRecord {
  return {
    id: insightMarkId(branchId, subject),
    branchId,
    subject,
    grade: "",
    period: INSIGHT_PERIOD,
    schoolName: null,
    trendData: { kind: MARK_KIND, ...mark },
    trendSummary: {},
    aiInsight: null,
    sampleSize: 0,
  };
}

const isoOrNull = (v: unknown) =>
  typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null;

export function readInsightMark(trendData: unknown): InsightMark | null {
  if (!isRecord(trendData) || trendData.kind !== MARK_KIND) return null;
  const t = trendData;
  if (
    typeof t.version !== "string" ||
    typeof t.paperCount !== "number" ||
    typeof t.checkedAt !== "string"
  )
    return null;
  return {
    version: t.version,
    paperCount: t.paperCount,
    lastPaperUpdatedAt: isoOrNull(t.lastPaperUpdatedAt),
    retry: t.retry === true,
    checkedAt: t.checkedAt,
    leaseUntil: isoOrNull(t.leaseUntil),
    ...withUsage(readUsage(t.usage)),
  };
}

/** 사용량이 있을 때만 칸을 둔다 */
const withUsage = (usage: ExamAnalysisUsageRecord | null) =>
  usage ? { usage } : {};

const nonNegInt = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

function readUsage(v: unknown): ExamAnalysisUsageRecord | null {
  if (!isRecord(v) || typeof v.model !== "string") return null;
  const counts = [
    v.calls,
    v.inputTokens,
    v.outputTokens,
    v.cacheReadInputTokens,
    v.cacheCreationInputTokens,
  ];
  if (!counts.every(nonNegInt)) return null;
  const cost = nonNegInt(v.costNanoUsd) ? v.costNanoUsd : null;
  return {
    model: v.model,
    calls: v.calls as number,
    inputTokens: v.inputTokens as number,
    outputTokens: v.outputTokens as number,
    cacheReadInputTokens: v.cacheReadInputTokens as number,
    cacheCreationInputTokens: v.cacheCreationInputTokens as number,
    costNanoUsd: cost,
    costUsd: cost === null ? null : Math.round(cost / 100_000) / 10_000,
  };
}

/** 사용량 누계 — 값을 모르는 비용이 한 번이라도 섞이면 비용은 null(모르는 값을 0 으로 지어내지 않는다) */
export function addInsightUsage(
  total: ExamAnalysisUsageRecord | null | undefined,
  more: ExamAnalysisUsageRecord | null | undefined,
): ExamAnalysisUsageRecord | null {
  if (!more) return total ?? null;
  if (!total) return more;
  const cost =
    total.costNanoUsd !== null && more.costNanoUsd !== null
      ? total.costNanoUsd + more.costNanoUsd
      : null;
  return {
    model: more.model,
    calls: total.calls + more.calls,
    inputTokens: total.inputTokens + more.inputTokens,
    outputTokens: total.outputTokens + more.outputTokens,
    cacheReadInputTokens:
      total.cacheReadInputTokens + more.cacheReadInputTokens,
    cacheCreationInputTokens:
      total.cacheCreationInputTokens + more.cacheCreationInputTokens,
    costNanoUsd: cost,
    costUsd: cost === null ? null : Math.round(cost / 100_000) / 10_000,
  };
}
