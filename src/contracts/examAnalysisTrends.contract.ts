/**
 * 기출분석 «학교 경향» 탭의 API 계약 — mathlab `api/exam-analysis/trends` · `trends/insights` 를 옮긴 것.
 *
 * - `GET /api/exam-analysis/trends?mode=dashboard&grade=&schoolName=` — 대표 시험지(같은 시험은 한 장)를
 *   그 자리에서 집계한다(원본 그대로) + «같은 시험 사본 N장 제외».
 * - `GET /api/exam-analysis/trends?schoolName=` — 배치가 집계해 둔 학교별 경향(`period = 'ai-insight'` 줄은 뺀다).
 * - `GET /api/exam-analysis/trends/insights?grade=&schoolName=` — 배치가 만들어 둔 인사이트를 읽는다.
 *   **누를 때마다 AI 를 부르지 않는다**(원장님 2026-12-07 — 원본 POST 는 없앴다).
 * 원본의 POST 둘(전체 집계 · 학교별 집계)도 없앴다 — 배치가 한다(검토서 §6 ④).
 * - `GET /api/exam-analysis/trends/branches?branch=` — 어느 지점을 보나. 최고관리자는 지점이 없어 고른다
 *   (리드 2026-12-07 — 처음 값은 가장 최근에 분석이 끝난 시험지의 지점 · 주소의 `branch` 로 다시 연다).
 *
 * 🔴 `branch` 는 **최고관리자일 때만** 읽는다. 원장 · 강사가 보내면 (모양이 틀려도) 무시하고 자기 지점만 쓴다.
 * 지점 없는 최고관리자가 올린 시험지(원장님 2026-12-08)는 «지점 없음» 한 묶음 — 지점 id 자리에 `none`.
 */
import { z } from "zod";

import { EXAM_NO_BRANCH_KEY } from "@/lib/exam-analysis/noBranch";

/** 지점 id(uuid) 또는 «지점 없음»(`none`) */
export const trendBranchKeySchema = z.union([
  z.string().uuid(),
  z.literal(EXAM_NO_BRANCH_KEY),
]);

/** 최고관리자가 고른 지점 — 모양(uuid)은 최고관리자일 때만 따진다(다른 사람 것은 읽지 않으니 막지도 않는다) */
const branchParam = z.string().max(100).optional();

export const trendsQuerySchema = z.object({
  mode: z.enum(["dashboard"]).optional(),
  grade: z.string().trim().max(30).optional(),
  schoolName: z.string().trim().max(100).optional(),
  branch: branchParam,
});
export type TrendsQuery = z.infer<typeof trendsQuerySchema>;

export const trendInsightsQuerySchema = z.object({
  grade: z.string().trim().max(30).optional(),
  schoolName: z.string().trim().max(100).optional(),
  branch: branchParam,
});

export const trendBranchesQuerySchema = z.object({ branch: branchParam });

export const trendBranchSchema = z.object({
  id: trendBranchKeySchema,
  name: z.string(),
});
export const trendBranchOptionSchema = trendBranchSchema.extend({
  /** 분석이 끝난 시험지 수(같은 시험 사본 포함) */
  paperCount: z.number().int().nonnegative(),
});
export type TrendBranchOption = z.infer<typeof trendBranchOptionSchema>;

/** 지금 보는 지점 — 원장 · 강사는 고를 수 없고(`options` 빈 목록), 최고관리자만 고른다 */
export const trendBranchesSchema = z.object({
  canPick: z.boolean(),
  /** null = 볼 지점이 없다(최고관리자: 분석된 시험지가 아직 없다) */
  current: trendBranchSchema.nullable(),
  /** 분석이 끝난 시험지가 있는 지점(«지점 없음» 묶음 포함) — 가장 최근에 분석이 끝난 지점부터 */
  options: z.array(trendBranchOptionSchema),
});
export type TrendBranches = z.infer<typeof trendBranchesSchema>;

export const trendBranchesResponseSchema = z.object({
  data: trendBranchesSchema,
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
        /** 과목 — 한 cron 이 수학 · 영어(오늘 영어 «기출분석» 2026-12-08)를 이어 돈다 */
        subject: z.enum(["MATH", "ENGLISH"]).optional(),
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
