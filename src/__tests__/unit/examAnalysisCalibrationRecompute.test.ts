import { describe, expect, it } from "vitest";

import {
  calibrationStatsOf,
  CALIBRATION_STATS_TAKE,
  latestAnalysisPerPaper,
  RECOMPUTE_TAKE,
  recomputeCalibrations,
  recomputeResponse,
  type CalibrationUpsert,
  type RecomputeAnalysisRow,
} from "@/lib/exam-analysis/calibrationRecompute";

/**
 * mathlab `calibration-recompute.ts`(전 필드 재집계 → 보정 줄 갱신) ·
 * `api/exam-analysis/calibration/{stats,recompute}` 의 계산을 옮긴 것.
 * DB 는 «분석본을 최신부터 내주는 함수»와 «보정 줄 하나를 넣거나 고치는 함수»로 받는다.
 */

const up = (paper: string, n: number, from = "2", to = "3") =>
  ({
    examPaperId: paper,
    grade: "중2",
    questions: Array.from({ length: n }, () => ({
      question_type: "number",
      ai_difficulty: from,
      difficulty: to,
      question_format: "essay",
      ai_points: 3,
      points: 5,
      ai_topic: "일차함수",
      topic: "일차방정식",
    })),
  }) satisfies RecomputeAnalysisRow;

describe("latestAnalysisPerPaper — 같은 시험지를 다시 분석한 것은 최신 하나만", () => {
  it("최신부터 받은 차례에서 시험지마다 첫 줄만 남긴다 · 시험지 없는 줄은 뺀다", () => {
    const rows = [
      up("p1", 1),
      up("p2", 1),
      up("p1", 9), // 옛 분석 — 빠진다
      { examPaperId: null, grade: null, questions: [] },
    ];
    expect(
      latestAnalysisPerPaper(rows).map(
        (r) => (r.questions as unknown[]).length,
      ),
    ).toEqual([1, 1]);
  });
});

describe("recomputeCalibrations — 전 필드 재집계 후 보정 줄 갱신", () => {
  it("수치 둘 · 범주 셋을 과목 · 필드 열쇠로 넣고, 요약을 낸다", async () => {
    const upserts: CalibrationUpsert[] = [];
    const takes: number[] = [];
    const summary = await recomputeCalibrations(
      {
        listLatestAnalyses: async (take) => {
          takes.push(take);
          return [up("p1", 6), up("p1", 30), up("p2", 2, "4", "4")];
        },
        upsertCalibration: async (row) => {
          upserts.push(row);
        },
      },
      "2026-12-07T00:00:00.000Z",
    );
    expect(takes).toEqual([RECOMPUTE_TAKE]);
    // p1 은 최신 6문항만 · p2 는 2문항(난이도 고친 것 없음)
    expect(summary.totalAnalyzedQuestions).toBe(8);
    expect(upserts.map((u) => [u.subject, u.field, u.kind])).toEqual([
      ["MATH", "difficulty", "numeric"],
      ["MATH", "points", "numeric"],
      ["MATH", "topic", "categorical"],
      ["MATH", "question_type", "categorical"],
      ["MATH", "ability_domain", "categorical"],
    ]);
    const diff = upserts[0];
    expect(diff).toMatchObject({
      globalBias: 1,
      bucketShifts: { "number:2": 1 },
      totalCorrections: 6,
    });
    expect(upserts[2]).toMatchObject({
      globalBias: 0,
      bucketShifts: { 일차함수: { 일차방정식: 8 } },
      totalCorrections: 8,
    });
    expect(summary.numeric.difficulty).toEqual({
      globalBias: 1,
      appliedBuckets: 1,
      totalCorrections: 6,
    });
    expect(summary.numeric.points).toEqual({
      globalBias: 2,
      appliedBuckets: 1,
      totalCorrections: 8,
    });
    expect(summary.categorical.topic).toEqual({
      groups: 1,
      totalCorrections: 8,
    });
    expect(summary.categorical.ability_domain).toEqual({
      groups: 0,
      totalCorrections: 0,
    });
  });

  it("응답은 원본 모양 — 적용 버킷 합 · 난이도 · 배점 전역 편향", async () => {
    const summary = await recomputeCalibrations(
      {
        listLatestAnalyses: async () => [up("p1", 5)],
        upsertCalibration: async () => {},
      },
      "t",
    );
    expect(recomputeResponse(summary)).toEqual({
      appliedBuckets: 2,
      difficultyGlobalBias: 1,
      pointsGlobalBias: 2,
      numeric: summary.numeric,
      categorical: summary.categorical,
    });
  });
});

describe("calibrationStatsOf — «난이도 보정» 탭의 통계(원본 stats 라우트)", () => {
  it("분석본 전부를 센다(재분석 중복을 거르지 않는 원본 그대로) · 분모는 전체 문항", () => {
    const stats = calibrationStatsOf([
      up("p1", 3),
      up("p1", 2),
      { examPaperId: "p3", grade: null, questions: [{}, {}, {}, {}, {}] },
    ]);
    expect(CALIBRATION_STATS_TAKE).toBe(2000);
    expect(stats.totalAnalyzedQuestions).toBe(10);
    expect(stats.totalCorrections).toBe(5);
    expect(stats.correctionRate).toBeCloseTo(0.5);
    expect(stats.buckets[0]).toMatchObject({
      key: "number:2",
      sampleCount: 5,
      applied: true,
    });
  });
});
