import { describe, expect, it } from "vitest";

import {
  applyCalibration,
  applyCategoricalRemap,
  applyNumericField,
  buildCalibrationMap,
  buildCategoricalWarnings,
  buildConfusionMap,
  buildNumericMap,
  CATEGORICAL_FIELDS,
  computeCategoricalStats,
  computeNumericStats,
  computeStats,
  extractConfusionPairs,
  extractNumericPairs,
  extractPairs,
  getNumericConfig,
  loadCalibrationSet,
  NUMERIC_FIELDS,
  toLevel,
  type AnalysisLike,
  calibrateQuestions,
  EXAM_CALIBRATION_APPLY,
} from "@/lib/exam-analysis/calibration";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

/**
 * mathlab `lib/exam-analysis/calibration.ts`(보정 엔진 — 측정 전용) 의 이식.
 * 계산식 · 문턱(표본 5 · 일관성 0.7 · |Δ| 0.5 · remap 0.8/10)은 원본 그대로다.
 */

const DIFF = getNumericConfig("difficulty")!;
const POINTS = getNumericConfig("points")!;
const TOPIC = CATEGORICAL_FIELDS.find((c) => c.field === "topic")!;

/** AI 가 낸 값(ai_*)과 선생님이 고친 값이 함께 남은 문항 */
function q(over: Record<string, unknown>) {
  return { question_type: "number", ...over };
}
function analyses(...questions: Record<string, unknown>[][]): AnalysisLike[] {
  return questions.map((qs) => ({ questions: qs, grade: "중1" }));
}

describe("toLevel — 난이도 키(신/구) → 1~5", () => {
  it("숫자 키와 옛 이름을 같은 계단으로 읽는다", () => {
    expect(toLevel("3")).toBe(3);
    expect(toLevel(5)).toBe(5);
    expect(toLevel("concept")).toBe(1);
    expect(toLevel("pattern")).toBe(2);
    expect(toLevel("reasoning")).toBe(4);
    expect(toLevel("creative")).toBe(5);
  });
  it("모르는 값 · 범위 밖은 0", () => {
    expect(toLevel(null)).toBe(0);
    expect(toLevel(undefined)).toBe(0);
    expect(toLevel("7")).toBe(0);
    expect(toLevel("0")).toBe(0);
    expect(toLevel("abc")).toBe(0);
  });
});

describe("난이도 교정 쌍 — extractPairs · computeStats (화면의 «난이도 보정» 탭)", () => {
  it("ai_difficulty 가 남은 문항만, 값이 바뀐 것만 쌍이 된다", () => {
    const pairs = extractPairs(
      analyses([
        q({ ai_difficulty: "2", difficulty: "3" }),
        q({ difficulty: "4" }), // 고친 적 없음
        q({ ai_difficulty: "3", difficulty: "3" }), // 같은 값
        q({ ai_difficulty: "x", difficulty: "3" }), // 못 읽음
        { ai_difficulty: "concept", difficulty: "4" }, // 유형 없음 → unknown
      ]),
    );
    expect(pairs).toEqual([
      {
        aiLevel: 2,
        teacherLevel: 3,
        delta: 1,
        questionType: "number",
        grade: "중1",
      },
      {
        aiLevel: 1,
        teacherLevel: 4,
        delta: 3,
        questionType: "unknown",
        grade: "중1",
      },
    ]);
  });

  it("버킷 = 유형:AI난이도 · 적용은 표본 5 + 일관 70% + |평균 Δ| ≥ 0.5", () => {
    const up = (n: number) =>
      Array.from({ length: n }, () =>
        q({ ai_difficulty: "2", difficulty: "3" }),
      );
    const qs = [
      ...up(5), // number:2 — 5건 · 모두 +1 → 적용
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "5" }),
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "3" }),
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "5" }),
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "3" }),
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "5" }),
      q({ question_type: "geometry", ai_difficulty: "4", difficulty: "3" }), // 6건 · 반반 → 일관 아님
    ];
    const stats = computeStats(extractPairs(analyses(qs)), 100);
    expect(stats.totalCorrections).toBe(11);
    expect(stats.totalAnalyzedQuestions).toBe(100);
    expect(stats.correctionRate).toBeCloseTo(0.11);
    expect(stats.globalBias).toBeCloseTo(5 / 11);
    // 표본 많은 차례
    expect(stats.buckets.map((b) => b.key)).toEqual(["geometry:4", "number:2"]);
    const [geo, num] = stats.buckets;
    expect(geo).toMatchObject({
      questionType: "geometry",
      aiLevel: 4,
      sampleCount: 6,
      meanDelta: 0,
      consistent: false,
      applied: false,
    });
    expect(num).toMatchObject({
      sampleCount: 5,
      meanDelta: 1,
      consistent: true,
      applied: true,
    });
    expect(stats.perAiLevel[2]).toEqual({ count: 5, meanDelta: 1 });
    expect(stats.byQuestionType.geometry).toEqual({ count: 6, meanDelta: 0 });
  });

  it("표본 4건이면 방향이 같아도 적용하지 않는다(과보정 방지)", () => {
    const qs = Array.from({ length: 4 }, () =>
      q({ ai_difficulty: "1", difficulty: "3" }),
    );
    const [bucket] = computeStats(extractPairs(analyses(qs))).buckets;
    expect(bucket).toMatchObject({
      sampleCount: 4,
      consistent: true,
      applied: false,
    });
  });

  it("|평균 Δ| 가 0.5 보다 작으면 적용하지 않는다", () => {
    const qs = [
      ...Array.from({ length: 4 }, () =>
        q({ ai_difficulty: "3", difficulty: "4" }),
      ),
      ...Array.from({ length: 6 }, () =>
        q({ ai_difficulty: "3", difficulty: "4" }),
      ),
    ];
    // 10건 모두 +1 → 0.5 넘음 → 적용 (기준선)
    expect(computeStats(extractPairs(analyses(qs))).buckets[0].applied).toBe(
      true,
    );
    const mixed = [
      ...Array.from({ length: 7 }, () =>
        q({ ai_difficulty: "4", difficulty: "5" }),
      ),
      ...Array.from({ length: 3 }, () =>
        q({ ai_difficulty: "4", difficulty: "1" }),
      ),
    ];
    // 7×(+1) + 3×(−3) = −2 / 10 → 방향은 70% 로 일관하지만 |−0.2| < 0.5
    const [b] = computeStats(extractPairs(analyses(mixed))).buckets;
    expect(b).toMatchObject({ sampleCount: 10, consistent: true });
    expect(b.meanDelta).toBeCloseTo(-0.2);
    expect(b.applied).toBe(false);
  });

  it("교정이 없으면 0 으로 나누지 않는다", () => {
    const stats = computeStats([], 0);
    expect(stats).toMatchObject({
      totalCorrections: 0,
      correctionRate: 0,
      globalBias: 0,
      buckets: [],
    });
  });

  it("questions 가 배열이 아니면 건너뛴다", () => {
    expect(extractPairs([{ questions: null }, { questions: "x" }])).toEqual([]);
  });
});

describe("보정 맵 · 적용 (측정 전용 — 새 분석에는 쓰지 않지만 계산은 원본 그대로)", () => {
  const five = Array.from({ length: 5 }, () =>
    q({ ai_difficulty: "2", difficulty: "4" }),
  );

  it("buildCalibrationMap 은 적용 버킷만 소수 첫째 자리로 · 표본 5 미만이면 전역 0", () => {
    const stats = computeStats(extractPairs(analyses(five)));
    const map = buildCalibrationMap(stats, "2026-12-07T00:00:00.000Z");
    expect(map).toEqual({
      globalBias: 2,
      bucketShifts: { "number:2": 2 },
      generatedAt: "2026-12-07T00:00:00.000Z",
      totalCorrections: 5,
    });
    const few = computeStats(extractPairs(analyses(five.slice(0, 2))));
    expect(buildCalibrationMap(few, "t").globalBias).toBe(0);
  });

  it("applyCalibration 은 최대 ±1.5 · 1~5 안으로", () => {
    const map = {
      globalBias: 0.2,
      bucketShifts: { "number:2": 2, "number:5": 1 },
      generatedAt: "t",
      totalCorrections: 9,
    };
    expect(applyCalibration("2", "number", map)).toBe("4"); // 2 + 1.5 → 3.5 → 4
    expect(applyCalibration("5", "number", map)).toBe("5"); // 넘으면 5
    expect(applyCalibration("3", "geometry", map)).toBe("3"); // 전역 0.2 → 3.2 → 3
    expect(applyCalibration("x", "number", map)).toBe("x");
    expect(applyCalibration("2", "number", null)).toBe("2");
  });

  it("applyNumericField 는 바뀐 때만 새 값을, 같으면 null", () => {
    const map = buildNumericMap(
      computeNumericStats(extractNumericPairs(analyses(five), DIFF), DIFF),
      "t",
    );
    expect(applyNumericField(q({ difficulty: "2" }), DIFF, map)).toBe("4");
    expect(applyNumericField(q({ difficulty: "5" }), DIFF, map)).toBe(null); // 5 + 1.5 → 5 그대로
    expect(applyNumericField(q({ difficulty: "2" }), DIFF, null)).toBe(null);
  });
});

describe("배점(수치) · 단원(범주) — 다른 필드도 같은 코어", () => {
  it("배점 버킷은 문항 형식 · |Δ| 1 이상만 적용 · 0.5 단위로 낸다", () => {
    const qs = Array.from({ length: 5 }, () =>
      q({ question_format: "essay", ai_points: 4, points: 5.5 }),
    );
    const stats = computeNumericStats(
      extractNumericPairs(analyses(qs), POINTS),
      POINTS,
      40,
    );
    expect(stats.buckets).toEqual([
      {
        bucket: "essay",
        sampleCount: 5,
        meanDelta: 1.5,
        consistent: true,
        applied: true,
      },
    ]);
    const map = buildNumericMap(stats, "t");
    expect(
      applyNumericField(
        q({ question_format: "essay", points: 3 }),
        POINTS,
        map,
      ),
    ).toBe(4.5);
  });

  it("범주형 혼동맵 · 경고 문장 · 초고신뢰 remap", () => {
    const qs = [
      ...Array.from({ length: 9 }, () =>
        q({ ai_topic: "일차방정식", topic: "연립방정식" }),
      ),
      q({ ai_topic: "일차방정식", topic: "부등식" }),
      q({ ai_topic: "도형", topic: "도형" }), // 같은 값 — 쌍 아님
      q({ ai_topic: "", topic: "x" }), // 빈 AI 값 — 쌍 아님
    ];
    const pairs = extractConfusionPairs(analyses(qs), TOPIC);
    expect(pairs).toHaveLength(10);
    const confusion = buildConfusionMap(pairs);
    expect(confusion).toEqual({
      일차방정식: { 연립방정식: 9, 부등식: 1 },
    });
    const stats = computeCategoricalStats(pairs, TOPIC);
    expect(stats.groups[0]).toMatchObject({
      ai: "일차방정식",
      total: 10,
      dominant: "연립방정식",
      dominantFrac: 0.9,
    });
    expect(buildCategoricalWarnings(stats, "단원")).toEqual([
      'AI가 단원 "일차방정식"로 분류한 문항 중 90%가 실제로 "연립방정식"로 교정됨 → 재검토 권장',
    ]);
    expect(applyCategoricalRemap("일차방정식", confusion)).toBe("연립방정식");
    // 표본 10 미만이면 remap 하지 않는다
    expect(
      applyCategoricalRemap("일차방정식", {
        일차방정식: { 연립방정식: 9 },
      }),
    ).toBe(null);
    // 지배 비율 0.8 미만이면 remap 하지 않는다
    expect(
      applyCategoricalRemap("일차방정식", {
        일차방정식: { 연립방정식: 7, 부등식: 3 },
      }),
    ).toBe(null);
  });

  it("필드 표는 원본과 같다 — 수치 둘 · 범주 셋", () => {
    expect(NUMERIC_FIELDS.map((f) => f.field)).toEqual([
      "difficulty",
      "points",
    ]);
    expect(CATEGORICAL_FIELDS.map((f) => [f.field, f.ko])).toEqual([
      ["topic", "단원"],
      ["question_type", "유형"],
      ["ability_domain", "능력"],
    ]);
  });
});

describe("loadCalibrationSet — 저장된 맵 읽기", () => {
  it("수치형은 맵으로 · 범주형은 혼동맵으로 나눠 읽는다", async () => {
    const at = new Date("2026-12-01T00:00:00.000Z");
    const calls: unknown[] = [];
    const set = await loadCalibrationSet({
      findCalibrations: async (subject) => {
        calls.push(subject);
        return [
          {
            field: "difficulty",
            kind: "numeric",
            globalBias: 0.3,
            bucketShifts: { "number:2": 1 },
            totalCorrections: 12,
            updatedAt: at,
          },
          {
            field: "topic",
            kind: "categorical",
            globalBias: 0,
            bucketShifts: { a: { b: 3 } },
            totalCorrections: 3,
            updatedAt: at,
          },
        ];
      },
    });
    expect(calls).toEqual(["MATH"]);
    expect(set.numeric.difficulty).toEqual({
      field: "difficulty",
      kind: "numeric",
      globalBias: 0.3,
      bucketShifts: { "number:2": 1 },
      generatedAt: at.toISOString(),
      totalCorrections: 12,
    });
    expect(set.categorical.topic).toEqual({ a: { b: 3 } });
  });
});

describe("분석 이음매 — calibrateQuestions · 적용 스위치", () => {
  const aq = (over: Record<string, unknown> = {}) =>
    ({
      question_number: 1,
      question_format: "objective",
      difficulty: "2",
      question_type: "number",
      ability_domain: "calculation",
      points: 4,
      topic: "중1 > 소인수분해",
      ...over,
    }) as unknown as AnalyzedQuestion;

  it("기본은 끈다 — mathlab 2026-06-02 «측정 전용»(교차검증에서 문항 정확도 악화)", () => {
    expect(EXAM_CALIBRATION_APPLY).toBe(false);
  });

  it("빈 보정 묶음 — 문항이 글자 하나 다르지 않다(ai_ 칸도 안 생긴다)", () => {
    const qs = [aq(), aq({ question_number: 2, difficulty: "5" })];
    const before = JSON.stringify(qs);
    const out = calibrateQuestions({ numeric: {}, categorical: {} })(qs);
    expect(JSON.stringify(out)).toBe(before);
    expect(JSON.stringify(qs)).toBe(before);
  });

  it("보정이 있으면 원본 규칙 — 수치는 Δ 를 더하고 범주는 초고신뢰 remap · 원래 값은 ai_<칸>", () => {
    const set = {
      numeric: {
        difficulty: {
          field: "difficulty",
          kind: "numeric" as const,
          globalBias: 0,
          bucketShifts: { "number:2": 1 },
          generatedAt: "t",
          totalCorrections: 9,
        },
      },
      categorical: {
        question_type: { number: { change_relation: 12 } },
      },
    };
    const [one, two] = calibrateQuestions(set)([
      aq(),
      aq({ question_number: 2, question_type: "shape_measure" }),
    ]);
    expect(one).toMatchObject({
      difficulty: "3",
      ai_difficulty: "2",
      question_type: "change_relation",
      ai_question_type: "number",
    });
    expect(two).not.toHaveProperty("ai_difficulty");
    expect(two).not.toHaveProperty("ai_question_type");
  });
});
