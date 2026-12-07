/**
 * 기출분석 AI 사용량 — 토큰과 비용(나노달러 정수).
 *
 * 상한은 두지 않는다(이 갈래의 지시 — mathlab 의 요금제 · 이용권 관문은 옮기지 않는다). 기록만 한다:
 * 기본 분석은 분석 행의 `summary.usage` 에, 다른 호출부는 각자 저장하는 자리에 이 꼴로 둔다.
 * 앱에 AI 호출을 두루 적는 공용 표가 없고(개념 백지 사진 채점의 표 둘은 그 기능의 예약 · 상한 전용이다),
 * 이 갈래는 마이그레이션을 만들지 않는다.
 *
 * 값표는 개념 백지 사진 채점과 같은 2026-11-03 값(USD / 백만 토큰)이다. 캐시 읽기 · 쓰기도 입력값으로 센다
 * (보수적으로 — 지금은 캐시를 쓰지 않는다).
 */

export const EXAM_TOKEN_PRICES = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
} as const;

export interface ExamClaudeUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
}

/** 값표에 없는 모델이거나 수가 이상하면 null — 모르는 값을 0 으로 지어내지 않는다. */
export function examTokenCostNanoUsd(
  model: string,
  usage: ExamClaudeUsage,
): number | null {
  const rate = (
    EXAM_TOKEN_PRICES as Record<string, { input: number; output: number }>
  )[model];
  if (!rate) return null;
  const counts = [
    usage.inputTokens,
    usage.outputTokens,
    usage.cacheReadInputTokens,
    usage.cacheCreationInputTokens,
  ];
  if (counts.some((n) => !Number.isSafeInteger(n) || n < 0)) return null;
  const cost =
    (usage.inputTokens +
      usage.cacheReadInputTokens +
      usage.cacheCreationInputTokens) *
      Math.round(rate.input * 1000) +
    usage.outputTokens * Math.round(rate.output * 1000);
  return Number.isSafeInteger(cost) ? cost : null;
}

/** 분석 한 번에 든 것 — 재시도까지 합친다. `summary.usage` 에 이 꼴로 저장한다. */
export interface ExamAnalysisUsageRecord {
  model: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  /** 하나라도 값을 모르면 null */
  costNanoUsd: number | null;
  /** 사람이 읽는 값(USD) — 소수 넷째 자리 */
  costUsd: number | null;
}

export function sumExamUsage(
  model: string,
  calls: readonly { usage: ExamClaudeUsage; costNanoUsd: number | null }[],
): ExamAnalysisUsageRecord {
  const total = (key: keyof ExamClaudeUsage) =>
    calls.reduce((s, c) => s + c.usage[key], 0);
  const cost = calls.every((c) => c.costNanoUsd !== null)
    ? calls.reduce((s, c) => s + (c.costNanoUsd ?? 0), 0)
    : null;
  return {
    model,
    calls: calls.length,
    inputTokens: total("inputTokens"),
    outputTokens: total("outputTokens"),
    cacheReadInputTokens: total("cacheReadInputTokens"),
    cacheCreationInputTokens: total("cacheCreationInputTokens"),
    costNanoUsd: cost,
    costUsd: cost === null ? null : Math.round(cost / 100_000) / 10_000,
  };
}
