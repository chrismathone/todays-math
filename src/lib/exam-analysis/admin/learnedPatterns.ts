import type { Prisma } from "@prisma/client";

import { boolParam, pageQuery, subjectParam } from "./listQuery";

/**
 * 학습 패턴 — mathlab `api/exam-analysis/learned-patterns` (+`[id]`).
 * 플랫폼 전역(지점 없음) — 쓰기는 최고관리자만. «패턴 학습 실행»은 대기 피드백을 유형별로 세어,
 * 3건 이상인 유형마다 패턴 하나를 만들고 대기 피드백을 모두 «처리됨»으로 돌린다(원본 규칙 그대로).
 */

/** 패턴을 만드는 최소 피드백 수 */
export const PATTERN_MIN_FEEDBACK = 3;

/** 원본 getConfidenceFromCount */
export function patternConfidence(count: number): number {
  if (count >= 10) return 0.7;
  if (count >= 5) return 0.6;
  return 0.5;
}

/** 원본의 if 세 갈래 차례 그대로 — 유형 → 패턴 · 설명 */
const PATTERN_RULES = [
  {
    feedbackType: "wrong_topic",
    patternType: "topic_review",
    describe: (n: number) =>
      `${n}건의 토픽 오분류 피드백이 감지됨. 토픽 분류 기준 재검토 필요.`,
  },
  {
    feedbackType: "wrong_difficulty",
    patternType: "difficulty_adjust",
    describe: (n: number) =>
      `${n}건의 난이도 오분류 피드백이 감지됨. 난이도 기준 조정 필요.`,
  },
  {
    feedbackType: "wrong_recognition",
    patternType: "type_correction",
    describe: (n: number) =>
      `${n}건의 인식 오류 피드백이 감지됨. 문항 인식 정확도 개선 필요.`,
  },
] as const;

export interface PatternPlan {
  creates: Prisma.MathlabLearnedPatternCreateInput[];
  patternTypes: string[];
  /** «처리됨»으로 돌릴 피드백 — 패턴이 안 생긴 유형의 것도 포함(원본 그대로) */
  processedIds: string[];
}

export function planPatternsFromFeedback(
  feedbacks: readonly { id: string; feedbackType: string }[],
): PatternPlan {
  const counts = new Map<string, number>();
  for (const fb of feedbacks)
    counts.set(fb.feedbackType, (counts.get(fb.feedbackType) ?? 0) + 1);
  const creates: Prisma.MathlabLearnedPatternCreateInput[] = [];
  const patternTypes: string[] = [];
  for (const rule of PATTERN_RULES) {
    const count = counts.get(rule.feedbackType) ?? 0;
    if (count < PATTERN_MIN_FEEDBACK) continue;
    const confidence = patternConfidence(count);
    creates.push({
      subject: "MATH",
      patternType: rule.patternType,
      description: rule.describe(count),
      confidence,
      sourceCount: count,
      rule: { feedbackType: rule.feedbackType, sampleCount: count },
      isAutoApplied: confidence >= 0.7,
      isActive: true,
    });
    patternTypes.push(rule.patternType);
  }
  return { creates, patternTypes, processedIds: feedbacks.map((f) => f.id) };
}

/** 원본 POST 응답 `data` */
export function patternAnalyzeResponse(plan: PatternPlan) {
  if (plan.processedIds.length === 0)
    return {
      patternsCreated: 0,
      feedbacksProcessed: 0,
      message: "처리할 피드백이 없습니다",
    };
  return {
    patternsCreated: plan.creates.length,
    feedbacksProcessed: plan.processedIds.length,
    patterns: plan.patternTypes,
  };
}

/** GET — 과목 · 켜짐으로 거르고 신뢰도 높은 차례 */
export function learnedPatternListQuery(params: URLSearchParams) {
  const where: Prisma.MathlabLearnedPatternWhereInput = {};
  const subject = subjectParam(params.get("subject"));
  const isActive = boolParam(params.get("isActive"));
  if (subject) where.subject = subject;
  if (isActive !== undefined) where.isActive = isActive;
  return {
    where,
    orderBy: { confidence: "desc" } as const,
    ...pageQuery(params),
  };
}
