/**
 * 기출분석 «학교 경향» 탭의 API 계약 — mathlab `api/exam-analysis/trends` · `trends/insights` 를 옮긴 것.
 *
 * - `GET /api/exam-analysis/trends?mode=dashboard&grade=&schoolName=` — 대표 시험지(같은 시험은 한 장)를
 *   그 자리에서 집계한다(원본 그대로) + «같은 시험 사본 N장 제외».
 * - `GET /api/exam-analysis/trends?schoolName=` — 배치가 집계해 둔 학교별 경향(`period = 'ai-insight'` 줄은 뺀다).
 * - `GET /api/exam-analysis/trends/insights?grade=&schoolName=` — 배치가 만들어 둔 인사이트를 읽는다.
 *   **누를 때마다 AI 를 부르지 않는다**(원장님 2026-12-07 — 원본 POST 는 없앴다).
 * 원본의 POST 둘(전체 집계 · 학교별 집계)도 없앴다 — 배치가 한다(검토서 §6 ④).
 */
import { z } from "zod";

export const trendsQuerySchema = z.object({
  mode: z.enum(["dashboard"]).optional(),
  grade: z.string().trim().max(30).optional(),
  schoolName: z.string().trim().max(100).optional(),
});
export type TrendsQuery = z.infer<typeof trendsQuerySchema>;

export const trendInsightsQuerySchema = z.object({
  grade: z.string().trim().max(30).optional(),
  schoolName: z.string().trim().max(100).optional(),
});

const count = z.number().int().nonnegative();
const pct = z.number().nonnegative();

export const trendDashboardSchema = z.object({
  stats: z.object({
    totalExams: count,
    totalQuestions: count,
    avgQuestionsPerExam: z.number().nonnegative(),
    avgConfidence: z.number().nonnegative(),
  }),
  distributions: z.object({
    difficulty: z.array(
      z.object({
        difficulty: z.string(),
        count,
        pct,
        avgPoints: z.number(),
      }),
    ),
    questionType: z.array(
      z.object({
        questionType: z.string(),
        count,
        pct,
        avgDifficulty: z.string(),
      }),
    ),
    questionFormat: z.array(
      z.object({ format: z.string(), count, pct, avgPoints: z.number() }),
    ),
  }),
  topicFrequency: z.array(
    z.object({
      topic: z.string(),
      count,
      pct,
      avgDifficulty: z.string(),
      totalPoints: z.number(),
    }),
  ),
  subjectTrends: z.array(
    z.object({
      subject: z.string(),
      count,
      pct,
      chapters: z.array(z.string()),
    }),
  ),
  featureCards: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      value: z.string(),
      description: z.string(),
    }),
  ),
});

export const trendDashboardViewSchema = trendDashboardSchema.extend({
  /** 보이는 대표 시험지에 붙어 걸러 낸 같은 시험 사본 수 */
  duplicatesSkipped: count,
});
export type TrendDashboardView = z.infer<typeof trendDashboardViewSchema>;

export const trendDashboardResponseSchema = z.object({
  data: trendDashboardViewSchema,
});

export const schoolTrendCardSchema = z.object({
  id: z.string(),
  schoolName: z.string().nullable(),
  grade: z.string(),
  period: z.string(),
  sampleSize: count,
  difficultyDistribution: z.record(z.string(), z.number()),
  difficultyLevel: z.enum(["상", "중상", "중", "하"]).nullable(),
  focusAreas: z.array(z.string()),
});
export type SchoolTrendCardView = z.infer<typeof schoolTrendCardSchema>;

export const schoolTrendListResponseSchema = z.object({
  data: z.array(schoolTrendCardSchema),
});

export const trendInsightBodySchema = z.object({
  overallTrend: z.string(),
  keyPatterns: z.array(z.string()),
  difficultyAnalysis: z.string(),
  topicFocus: z.string(),
  preparationTips: z.array(z.string()),
});

export const trendInsightStateSchema = z.discriminatedUnion("kind", [
  /** 거르기에 맞는 칸이 있다 — 아직 배치가 안 돌았으면 insight 가 null */
  z.object({
    kind: z.literal("scope"),
    insight: trendInsightBodySchema.nullable(),
    /** «시험지 N장 기준» — 이 글을 만들 때 센 대표 수 */
    sampleSize: count,
    duplicatesSkipped: count,
    /** «갱신 시각»(ISO) */
    generatedAt: z.string().nullable(),
  }),
  /** 학교명 검색에 학교가 여럿 걸렸다 — «학교를 하나로 좁히면» 안내 */
  z.object({ kind: z.literal("manySchools"), count }),
  z.object({ kind: z.literal("none") }),
]);
export type TrendInsightState = z.infer<typeof trendInsightStateSchema>;

export const trendInsightResponseSchema = z.object({
  data: trendInsightStateSchema,
});

/** cron 한 번의 요약 — 지점 id 와 결과만(시험지 내용 없음) */
export const insightCronResponseSchema = z.object({
  data: z.object({
    branches: z.array(
      z.object({
        branchId: z.string(),
        outcome: z.enum([
          "busy",
          "waiting",
          "done",
          "deferred",
          "later",
          "error",
        ]),
        aiCalls: count.optional(),
        ruleFallbacks: count.optional(),
        saved: count.optional(),
        removed: count.optional(),
        schoolRows: count.optional(),
      }),
    ),
    errors: count,
  }),
});
