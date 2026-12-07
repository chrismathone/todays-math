import {
  CATEGORICAL_FIELDS,
  computeCategoricalStats,
  computeNumericStats,
  extractConfusionPairs,
  extractNumericPairs,
  NUMERIC_FIELDS,
  type AnalysisLike,
  type NumericBucket,
} from "../calibration";

/**
 * 분석 품질 지표 — mathlab `api/admin/evolution`(«교정 벤치마크 콘솔») 의 집계.
 * 플랫폼 전역 교정 신호를 네 층으로 본다(⚠️ 측정 전용 — 새 분석에 자동 반영하지 않는다):
 *  ① 측정 — 난이도 · 배점 · 단원 · 유형 · 능력 교정 편향
 *  ② 수집 — 수동 교정 · 피드백 · 패턴 · 레퍼런스
 *  ③ 참고 — 총평 · 블로그 재생성 · 복사 신호
 *  ④ 교정 이벤트 로그(append-only)
 * DB 읽기는 라우트가 한다. 여기는 읽은 줄을 원본 응답 모양으로 접는다.
 */

/** 훑는 분석본 수(원본 take 3000) */
export const EVOLUTION_TAKE = 3000;
/** 교정을 세는 필드(원본 ALL_FIELDS 차례) */
export const EVOLUTION_FIELDS = [
  "difficulty",
  "points",
  "topic",
  "question_type",
  "ability_domain",
] as const;
export const RECENT_CORRECTIONS_MAX = 25;

export interface EvolutionAnalysisRow {
  questions: unknown;
  grade: string | null;
  schoolName: string | null;
}

export interface RecentCorrection {
  field: string;
  ai: string;
  teacher: string;
  at: string | null;
  school: string | null;
}

export function scanCorrections(rows: readonly EvolutionAnalysisRow[]) {
  let totalQuestions = 0;
  let manualEditedCount = 0;
  const perFieldCorrected: Record<string, number> = {};
  const likes: AnalysisLike[] = [];
  const recentCorrections: RecentCorrection[] = [];
  for (const a of rows) {
    const qs = Array.isArray(a.questions) ? a.questions : [];
    likes.push({ questions: a.questions, grade: a.grade });
    totalQuestions += qs.length;
    for (const raw of qs) {
      const q = raw as Record<string, unknown>;
      if (q.manually_edited) manualEditedCount++;
      for (const f of EVOLUTION_FIELDS) {
        if (q[`ai_${f}`] == null) continue;
        perFieldCorrected[f] = (perFieldCorrected[f] ?? 0) + 1;
        if (recentCorrections.length < RECENT_CORRECTIONS_MAX)
          recentCorrections.push({
            field: f,
            ai: String(q[`ai_${f}`]),
            teacher: String(q[f]),
            at:
              typeof q.manually_edited_at === "string"
                ? q.manually_edited_at
                : null,
            school: a.schoolName,
          });
      }
    }
  }
  return {
    likes,
    totalQuestions,
    manualEditedCount,
    perFieldCorrected,
    recentCorrections,
  };
}

/** `mathlab_metadata_calibration` 한 줄(과목 MATH) */
export interface StoredCalibration {
  field: string;
  globalBias: number;
  bucketShifts: unknown;
  totalCorrections: number;
  updatedAt: Date;
}

const keyCount = (v: unknown) =>
  v && typeof v === "object" ? Object.keys(v).length : 0;

export interface NumericFieldSummary {
  field: string;
  applied: {
    globalBias: number;
    appliedBuckets: number;
    totalCorrections: number;
    updatedAt: string | null;
  };
  live: {
    globalBias: number;
    totalCorrections: number;
    buckets: NumericBucket[];
  };
  pendingDelta: number;
}

/** 수치형(난이도 · 배점) — 저장된 맵(적용)과 지금 누적(live) */
export function numericFieldSummaries(
  likes: readonly AnalysisLike[],
  totalQuestions: number,
  stored: readonly StoredCalibration[],
): NumericFieldSummary[] {
  const byField = new Map(stored.map((r) => [r.field, r]));
  return NUMERIC_FIELDS.map((cfg) => {
    const live = computeNumericStats(
      extractNumericPairs(likes, cfg),
      cfg,
      totalQuestions,
    );
    const row = byField.get(cfg.field);
    return {
      field: cfg.field,
      applied: {
        globalBias: row?.globalBias ?? 0,
        appliedBuckets: keyCount(row?.bucketShifts),
        totalCorrections: row?.totalCorrections ?? 0,
        updatedAt: row ? row.updatedAt.toISOString() : null,
      },
      live: {
        globalBias: live.globalBias,
        totalCorrections: live.totalCorrections,
        buckets: live.buckets.slice(0, 20),
      },
      pendingDelta: live.totalCorrections - (row?.totalCorrections ?? 0),
    };
  });
}

export interface CategoricalFieldSummary {
  field: string;
  ko: string;
  totalCorrections: number;
  appliedGroups: number;
  topConfusions: {
    ai: string;
    dominant: string;
    total: number;
    dominantFrac: number;
  }[];
}

/** 범주형(단원 · 유형 · 능력) — 혼동 TOP 8 */
export function categoricalFieldSummaries(
  likes: readonly AnalysisLike[],
  stored: readonly StoredCalibration[],
): CategoricalFieldSummary[] {
  const byField = new Map(stored.map((r) => [r.field, r]));
  return CATEGORICAL_FIELDS.map((cfg) => {
    const live = computeCategoricalStats(
      extractConfusionPairs(likes, cfg),
      cfg,
    );
    return {
      field: cfg.field,
      ko: cfg.ko,
      totalCorrections: live.totalCorrections,
      appliedGroups: keyCount(byField.get(cfg.field)?.bucketShifts),
      topConfusions: live.groups.slice(0, 8).map((g) => ({
        ai: g.ai,
        dominant: g.dominant,
        total: g.total,
        dominantFrac: g.dominantFrac,
      })),
    };
  });
}

/** `groupBy(... _count: { _all: true })` 줄 → { 값: 수 } */
export function countMap<K extends string>(
  rows: readonly ({ [key in K]: unknown } & { _count: { _all: number } })[],
  key: K,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) out[String(r[key])] = r._count._all;
  return out;
}

export interface PatternRow {
  patternType: string;
  description: string;
  confidence: number;
  sourceCount: number;
  isAutoApplied: boolean;
  isActive: boolean;
  rule: unknown;
  updatedAt: Date;
}

/** 패턴 규칙에 구체 보정값이 있는가 — 지금은 {feedbackType, sampleCount} 뿐이라 «빈 껍데기» 진단 */
export function patternDiagnostics(patterns: readonly PatternRow[]) {
  const list = patterns.map((p) => {
    const rule = (p.rule && typeof p.rule === "object" ? p.rule : {}) as Record<
      string,
      unknown
    >;
    return {
      patternType: p.patternType,
      description: p.description,
      confidence: p.confidence,
      sourceCount: p.sourceCount,
      isAutoApplied: p.isAutoApplied,
      isActive: p.isActive,
      hasConcreteRule: Object.keys(rule).some(
        (k) => !["feedbackType", "sampleCount"].includes(k),
      ),
      updatedAt: p.updatedAt.toISOString(),
    };
  });
  return {
    total: list.length,
    autoApplied: list.filter((p) => p.isAutoApplied && p.isActive).length,
    concreteRuleCount: list.filter((p) => p.hasConcreteRule).length,
    list,
  };
}

export interface CorrectionLogInput {
  total: number;
  perField: readonly { field: string; _count: { id: number } }[];
  patterns: readonly {
    field: string;
    aiValue: string | null;
    toValue: string | null;
    topic: string | null;
    _count: { id: number };
  }[];
  repeats: readonly {
    examPaperId: string;
    questionNumber: string;
    field: string;
    _count: { id: number };
  }[];
  recent: readonly {
    field: string;
    aiValue: string | null;
    fromValue: string | null;
    toValue: string | null;
    topic: string | null;
    aiDifficulty: string | null;
    questionNumber: string;
    examPaperId: string;
    createdAt: Date;
  }[];
  /** 반복 · 최근 줄의 시험지 → 학교 이름 */
  papers: readonly { id: string; schoolName: string | null }[];
}

/** 교정 로그에서 학교 이름을 붙일 시험지 id 들 */
export function correctionLogPaperIds(
  input: Pick<CorrectionLogInput, "recent" | "repeats">,
): string[] {
  return [
    ...new Set([
      ...input.recent.map((r) => r.examPaperId),
      ...input.repeats.map((r) => r.examPaperId),
    ]),
  ];
}

export function correctionLogSummary(input: CorrectionLogInput) {
  const school = new Map(input.papers.map((p) => [p.id, p.schoolName]));
  return {
    total: input.total,
    perField: Object.fromEntries(
      input.perField.map((r) => [r.field, r._count.id]),
    ),
    patternRanking: input.patterns.map((r) => ({
      field: r.field,
      ai: r.aiValue,
      to: r.toValue,
      topic: r.topic,
      count: r._count.id,
    })),
    repeatQuestions: input.repeats.map((r) => ({
      examPaperId: r.examPaperId,
      questionNumber: r.questionNumber,
      field: r.field,
      count: r._count.id,
      school: school.get(r.examPaperId) ?? null,
    })),
    recentEvents: input.recent.map((r) => ({
      field: r.field,
      ai: r.aiValue,
      from: r.fromValue,
      to: r.toValue,
      topic: r.topic,
      aiDifficulty: r.aiDifficulty,
      questionNumber: r.questionNumber,
      school: school.get(r.examPaperId) ?? null,
      at: r.createdAt.toISOString(),
    })),
  };
}

/** 교정 로그가 비었을 때(원본의 폴백) */
export const EMPTY_CORRECTION_LOG = {
  total: 0,
  perField: {},
  patternRanking: [],
  repeatQuestions: [],
  recentEvents: [],
} satisfies ReturnType<typeof correctionLogSummary>;
