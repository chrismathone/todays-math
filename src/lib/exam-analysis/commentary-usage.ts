/**
 * 총평 · 확장 분석 · 블로그 글이 든 AI 사용량을 **분석 행 `summary.usage` 에 더한다**(리드 2026-12-07).
 *
 * 기본 분석이 남긴 `summary.usage`(`ExamAnalysisUsageRecord`, ea-core `usage.ts`)에 호출 수 · 토큰 · 비용을 더한다.
 * 상한은 없다 — 기록만 한다. 재분석은 새 분석 행을 만들므로 그 행의 사용량은 그 분석 이후의 것이다.
 * 값을 모르는 호출이 하나라도 섞이면 비용은 null(모르는 값을 0 으로 지어내지 않는다 — usage.ts 와 같은 원칙).
 */
import {
  sumExamUsage,
  type ExamAnalysisUsageRecord,
  type ExamClaudeUsage,
} from "./usage";

export interface ExamCallUsage {
  usage: ExamClaudeUsage;
  costNanoUsd: number | null;
}

const COUNT_KEYS = [
  "calls",
  "inputTokens",
  "outputTokens",
  "cacheReadInputTokens",
  "cacheCreationInputTokens",
] as const;

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** 저장된 사용량이 온전한 꼴인지 — 깨졌으면 null(지어내 더하지 않는다) */
function readUsageRecord(raw: unknown): ExamAnalysisUsageRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.model !== "string") return null;
  if (!COUNT_KEYS.every((k) => isCount(r[k]))) return null;
  if (r.costNanoUsd !== null && !isCount(r.costNanoUsd)) return null;
  return r as unknown as ExamAnalysisUsageRecord;
}

export function addUsageToSummary(
  summary: unknown,
  model: string,
  calls: readonly ExamCallUsage[],
): Record<string, unknown> {
  const base =
    summary && typeof summary === "object" && !Array.isArray(summary)
      ? (summary as Record<string, unknown>)
      : {};
  const added = sumExamUsage(model, calls);
  const prev = readUsageRecord(base.usage);
  if (!prev) return { ...base, usage: added };
  const cost =
    prev.costNanoUsd === null || added.costNanoUsd === null
      ? null
      : prev.costNanoUsd + added.costNanoUsd;
  const merged: ExamAnalysisUsageRecord = {
    model: prev.model,
    calls: prev.calls + added.calls,
    inputTokens: prev.inputTokens + added.inputTokens,
    outputTokens: prev.outputTokens + added.outputTokens,
    cacheReadInputTokens:
      prev.cacheReadInputTokens + added.cacheReadInputTokens,
    cacheCreationInputTokens:
      prev.cacheCreationInputTokens + added.cacheCreationInputTokens,
    costNanoUsd: cost,
    costUsd: cost === null ? null : Math.round(cost / 100_000) / 10_000,
  };
  return { ...base, usage: merged };
}
