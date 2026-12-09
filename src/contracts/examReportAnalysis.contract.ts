import { z } from "zod";
import { isoDateSchema, uuidSchema } from "./common.contract";

/**
 * 월말평가 성적표 v2(Wire A · Hi-fi H1-a · 2026-12-09) — 채점 결과에서 결정적으로 계산한 분석.
 * 계산은 `src/lib/examReport/v2/analysis.ts` 한 곳이다. 등수 · 백분위 · 등급 · 사람 평가 낱말은 싣지 않는다.
 */
const count = z.number().int().nonnegative();
const rate = z.number().int().min(0).max(100).nullable();
const signed = z.number().min(-100).max(100).nullable();
export const difficultyBandSchema = z.enum(["기본", "응용", "심화"]);
export type DifficultyBand = z.infer<typeof difficultyBandSchema>;
const tally = { right: count, total: count.min(1), classRate: rate };

export const examReportAnalysisSchema = z.strictObject({
  version: z.literal(1),
  /** 사실 문장. strong 은 지면의 굵은 글자(흑백에서도 남는 강조). */
  summary: z.array(z.strictObject({ text: z.string(), strong: z.boolean() })),
  classGraded: count,
  /** 채점 5명 미만이면 null — 칸을 숨긴다. */
  classAverage100: z.number().min(0).max(100).nullable(),
  byDifficulty: z.array(
    z.strictObject({ key: difficultyBandSchema, ...tally }),
  ),
  byUnit: z.array(z.strictObject({ name: z.string(), ...tally })),
  /**
   * `byUnit` 이 1쪽에 다 서지 않을 때(`v2UnitBarsPlan` — 19줄 넘게)만 있다: 시험에 처음 나온 차례대로 이어 묶은 막대.
   * 이름은 양 끝 소단원(first ~ last) — 지어내지 않는다. 소단원 하나하나는 뒷장 «소단원별 결과» 표가 `byUnit` 으로 싣는다.
   */
  byUnitGroups: z
    .array(
      z.strictObject({
        first: z.string(),
        last: z.string(),
        units: count.min(1),
        ...tally,
      }),
    )
    .optional(),
  level: z
    .strictObject({
      level: z.number().int().min(1).max(5),
      next: z
        .strictObject({
          band: difficultyBandSchema,
          threshold: z.number().int().min(1).max(100),
          rate: z.number().int().min(0).max(100),
          /** 그 난이도에서 맞혀야 할 문항 수(이번 시험 문항 수 기준). */
          target: count.min(1),
          total: count.min(1),
        })
        .nullable(),
    })
    .nullable(),
  /** 반 학생 가운데 절반(사분위 25 ~ 75%)의 100점 환산 띠. 채점 5명 미만이면 null. */
  band: z
    .strictObject({
      low: z.number().min(0).max(100),
      high: z.number().min(0).max(100),
      score: z.number().min(0).max(100),
      position: z.enum(["inside", "above", "below"]),
    })
    .nullable(),
  items: z.array(
    z.strictObject({
      no: count.min(1),
      problemId: uuidSchema,
      chapter: z.string(),
      section: z.string(),
      difficulty: difficultyBandSchema.nullable(),
      correct: z.boolean().nullable(),
      classRate: rate,
    }),
  ),
  /** 틀린 문항 번호 — 반 정답률 높은 순(정답률이 없으면 번호 순). */
  priority: z.array(count.min(1)),
  priorityByClassRate: z.boolean(),
  reviewSections: z.array(
    z.strictObject({ name: z.string(), count: count.min(1) }),
  ),
  /** 재시험 원천(원기록 연결)이 아직 DB 에 없다 — 늘 null 이고 지면은 줄을 숨긴다. */
  retestDate: isoDateSchema.nullable(),
  /** 지난 월말평가가 2회 미만이면 null — 2쪽 «추세»를 통째로 뺀다. */
  trend: z
    .strictObject({
      points: z.array(
        z.strictObject({
          date: isoDateSchema,
          label: z.string(),
          score100: rate,
          classAverage100: z.number().min(0).max(100).nullable(),
          current: z.boolean(),
        }),
      ),
      delta: z
        .strictObject({
          beforeLabel: z.string(),
          rows: z.array(
            z.strictObject({
              key: z.enum(["total", "기본", "응용", "심화", "vsClass"]),
              now: signed,
              before: signed,
            }),
          ),
        })
        .nullable(),
      difficulty: z.array(
        z.strictObject({
          key: difficultyBandSchema,
          values: z.array(rate),
          classNow: rate,
        }),
      ),
      semester: z
        .strictObject({
          label: z.string(),
          retestAvailable: z.boolean(),
          rows: z.array(
            z.strictObject({
              chapter: z.string(),
              month: z.string().nullable(),
              first: rate,
              afterRetest: rate,
            }),
          ),
        })
        .nullable(),
      repeats: z.array(
        z.strictObject({
          section: z.string(),
          now: count.min(1),
          past: z.array(
            z.strictObject({ label: z.string(), count: count.min(1) }),
          ),
        }),
      ),
    })
    .nullable(),
});
export type ExamReportAnalysis = z.infer<typeof examReportAnalysisSchema>;
