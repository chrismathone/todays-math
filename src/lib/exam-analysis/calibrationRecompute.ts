/**
 * 보정 맵 재계산 — mathlab `calibration-recompute.ts` 와 `api/exam-analysis/calibration/stats` 의 계산.
 *
 * ⚠️ 측정 전용 — 이 맵은 새 분석에 적용하지 않는다. 관리 콘솔 «기출분석 관리 · 난이도 보정» 탭과
 *    분석 품질 지표가 읽는다(모델 품질 벤치마크).
 *
 * DB 는 받지 않는다. 라우트가 «분석본을 최신부터 내주는 함수»와 «보정 줄을 넣거나 고치는 함수»를 넣는다
 * (`mathlab_exam_analysis` · `mathlab_metadata_calibration` — `@@unique([subject, field])`).
 */

import {
  buildConfusionMap,
  buildNumericMap,
  CATEGORICAL_FIELDS,
  computeCategoricalStats,
  computeNumericStats,
  computeStats,
  extractConfusionPairs,
  extractNumericPairs,
  extractPairs,
  NUMERIC_FIELDS,
  type AnalysisLike,
  type CalibrationStats,
  type CategoricalStats,
  type NumericStats,
} from "./calibration";

/** 재계산이 읽는 분석본 수(원본 그대로) */
export const RECOMPUTE_TAKE = 5000;
/** «난이도 보정» 탭 통계가 읽는 분석본 수(원본 그대로) */
export const CALIBRATION_STATS_TAKE = 2000;

/** 분석본 한 줄 — `examPaper.grade` 를 같이 */
export interface RecomputeAnalysisRow {
  examPaperId: string | null;
  questions: unknown;
  grade: string | null;
}

/** `mathlab_metadata_calibration` 에 넣거나 고칠 값(열쇠 = subject + field) */
export interface CalibrationUpsert {
  subject: string;
  field: string;
  kind: "numeric" | "categorical";
  globalBias: number;
  bucketShifts: object;
  totalCorrections: number;
  stats: NumericStats | CategoricalStats;
}

export interface RecomputeDeps {
  /** 분석본을 만든 시각 최신부터 `take` 줄 */
  listLatestAnalyses(take: number): Promise<RecomputeAnalysisRow[]>;
  upsertCalibration(row: CalibrationUpsert): Promise<void>;
}

export interface RecomputeSummary {
  totalAnalyzedQuestions: number;
  numeric: Record<
    string,
    { globalBias: number; appliedBuckets: number; totalCorrections: number }
  >;
  categorical: Record<string, { groups: number; totalCorrections: number }>;
}

const questionCount = (likes: readonly AnalysisLike[]) =>
  likes.reduce(
    (n, a) => n + (Array.isArray(a.questions) ? a.questions.length : 0),
    0,
  );
const toLike = (r: RecomputeAnalysisRow): AnalysisLike => ({
  questions: r.questions,
  grade: r.grade,
});

/** 시험지마다 최신 분석본 하나만 — 재업로드 · 재분석이 두 번 세이지 않게(측정 정확도). 최신부터 받은 차례를 믿는다 */
export function latestAnalysisPerPaper(
  rows: readonly RecomputeAnalysisRow[],
): RecomputeAnalysisRow[] {
  const seen = new Set<string>();
  return rows.filter((a) => {
    const k = a.examPaperId;
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** 전 필드 보정 재계산 후 보정 줄 갱신. @param now ISO 시각(밖에서 넣는다) */
export async function recomputeCalibrations(
  deps: RecomputeDeps,
  now: string,
  subject = "MATH",
): Promise<RecomputeSummary> {
  const rows = await deps.listLatestAnalyses(RECOMPUTE_TAKE);
  const likes = latestAnalysisPerPaper(rows).map(toLike);
  const totalAnalyzedQuestions = questionCount(likes);
  const summary: RecomputeSummary = {
    totalAnalyzedQuestions,
    numeric: {},
    categorical: {},
  };

  for (const cfg of NUMERIC_FIELDS) {
    const stats = computeNumericStats(
      extractNumericPairs(likes, cfg),
      cfg,
      totalAnalyzedQuestions,
    );
    const map = buildNumericMap(stats, now);
    await deps.upsertCalibration({
      subject,
      field: cfg.field,
      kind: "numeric",
      globalBias: map.globalBias,
      bucketShifts: map.bucketShifts,
      totalCorrections: map.totalCorrections,
      stats,
    });
    summary.numeric[cfg.field] = {
      globalBias: map.globalBias,
      appliedBuckets: Object.keys(map.bucketShifts).length,
      totalCorrections: map.totalCorrections,
    };
  }

  for (const cfg of CATEGORICAL_FIELDS) {
    const pairs = extractConfusionPairs(likes, cfg);
    const stats = computeCategoricalStats(pairs, cfg);
    await deps.upsertCalibration({
      subject,
      field: cfg.field,
      kind: "categorical",
      globalBias: 0,
      bucketShifts: buildConfusionMap(pairs),
      totalCorrections: pairs.length,
      stats,
    });
    summary.categorical[cfg.field] = {
      groups: stats.groups.length,
      totalCorrections: pairs.length,
    };
  }

  return summary;
}

/** 원본 recompute 라우트의 응답 `data` */
export function recomputeResponse(summary: RecomputeSummary) {
  const appliedBuckets = Object.values(summary.numeric).reduce(
    (s, n) => s + n.appliedBuckets,
    0,
  );
  return {
    appliedBuckets,
    difficultyGlobalBias: summary.numeric.difficulty?.globalBias ?? 0,
    pointsGlobalBias: summary.numeric.points?.globalBias ?? 0,
    numeric: summary.numeric,
    categorical: summary.categorical,
  };
}

/**
 * «난이도 보정» 탭 통계 — 분석본 최신 `CALIBRATION_STATS_TAKE` 줄을 그대로 센다
 * (원본 stats 라우트는 재분석 중복을 거르지 않는다 · 분모는 그 분석본들의 문항 전부).
 */
export function calibrationStatsOf(
  rows: readonly RecomputeAnalysisRow[],
): CalibrationStats {
  const likes = rows.map(toLike);
  return computeStats(extractPairs(likes), questionCount(likes));
}
