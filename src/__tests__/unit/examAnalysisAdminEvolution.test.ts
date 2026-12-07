import { describe, expect, it } from "vitest";

import {
  categoricalFieldSummaries,
  correctionLogSummary,
  countMap,
  numericFieldSummaries,
  patternDiagnostics,
  scanCorrections,
} from "@/lib/exam-analysis/admin/evolution";
import {
  biasLabel,
  biasLabelShort,
  confidenceTone,
  formatDate,
  formatRelative,
  formatTimestamp,
  STATUS_LABELS,
} from "@/lib/exam-analysis/admin/display";

/**
 * mathlab `api/admin/evolution`(분석 품질 지표 — «교정 벤치마크 콘솔»)의 집계와
 * «기출분석 관리» 화면의 표시 글을 옮긴 것.
 */

const edited = (over: Record<string, unknown>) => ({
  question_type: "number",
  manually_edited: true,
  manually_edited_at: "2026-12-05T00:00:00.000Z",
  ...over,
});

describe("교정 신호 훑기 — 분석본의 questions JSON", () => {
  it("문항 수 · 손댄 문항 · 필드별 교정 수 · 최근 교정 25건", () => {
    const scan = scanCorrections([
      {
        questions: [
          edited({
            ai_difficulty: "2",
            difficulty: "4",
            ai_topic: "a",
            topic: "b",
          }),
          { question_type: "number", difficulty: "3" },
        ],
        grade: "중1",
        schoolName: "가람중",
      },
      {
        questions: Array.from({ length: 30 }, () =>
          edited({ ai_points: 3, points: 4 }),
        ),
        grade: "중2",
        schoolName: null,
      },
      { questions: null, grade: null, schoolName: null },
    ]);
    expect(scan.totalQuestions).toBe(32);
    expect(scan.manualEditedCount).toBe(31);
    expect(scan.perFieldCorrected).toEqual({
      difficulty: 1,
      topic: 1,
      points: 30,
    });
    expect(scan.recentCorrections).toHaveLength(25);
    expect(scan.recentCorrections[0]).toEqual({
      field: "difficulty",
      ai: "2",
      teacher: "4",
      at: "2026-12-05T00:00:00.000Z",
      school: "가람중",
    });
    expect(scan.likes).toHaveLength(3);
  });
});

describe("측정 — 수치형 · 범주형 필드 요약", () => {
  const rows = [
    {
      questions: Array.from({ length: 6 }, () =>
        edited({
          ai_difficulty: "2",
          difficulty: "3",
          ai_question_type: "number",
          question_type: "change_relation",
        }),
      ),
      grade: "중1",
      schoolName: null,
    },
  ];
  const scan = scanCorrections(rows);

  it("저장된 맵(적용) · 지금 누적(live) · 아직 측정 안 한 건수", () => {
    const updatedAt = new Date("2026-12-01T00:00:00.000Z");
    const [difficulty, points] = numericFieldSummaries(
      scan.likes,
      scan.totalQuestions,
      [
        {
          field: "difficulty",
          globalBias: 0.8,
          bucketShifts: { "number:2": 1 },
          totalCorrections: 4,
          updatedAt,
        },
      ],
    );
    expect(difficulty).toEqual({
      field: "difficulty",
      applied: {
        globalBias: 0.8,
        appliedBuckets: 1,
        totalCorrections: 4,
        updatedAt: updatedAt.toISOString(),
      },
      live: {
        globalBias: 1,
        totalCorrections: 6,
        buckets: [
          {
            // 버킷의 유형은 선생님이 고친 유형이다(원본 그대로 — `question_type` 칸)
            bucket: "change_relation:2",
            sampleCount: 6,
            meanDelta: 1,
            consistent: true,
            applied: true,
          },
        ],
      },
      pendingDelta: 2,
    });
    expect(points.applied).toEqual({
      globalBias: 0,
      appliedBuckets: 0,
      totalCorrections: 0,
      updatedAt: null,
    });
  });

  it("범주형 — 혼동 TOP 8 · 적용 혼동 수", () => {
    const fields = categoricalFieldSummaries(scan.likes, [
      {
        field: "question_type",
        globalBias: 0,
        bucketShifts: { number: { change_relation: 6 }, x: { y: 1 } },
        totalCorrections: 7,
        updatedAt: new Date(),
      },
    ]);
    expect(fields.map((f) => f.field)).toEqual([
      "topic",
      "question_type",
      "ability_domain",
    ]);
    expect(fields[1]).toEqual({
      field: "question_type",
      ko: "유형",
      totalCorrections: 6,
      appliedGroups: 2,
      topConfusions: [
        {
          ai: "number",
          dominant: "change_relation",
          total: 6,
          dominantFrac: 1,
        },
      ],
    });
    expect(fields[0].topConfusions).toEqual([]);
  });
});

describe("수집 — 피드백 · 패턴 · 교정 로그", () => {
  it("묶음 세기 → {값: 수}", () => {
    expect(
      countMap(
        [
          { feedbackType: "wrong_topic", _count: { _all: 3 } },
          { feedbackType: "other", _count: { _all: 1 } },
        ],
        "feedbackType",
      ),
    ).toEqual({ wrong_topic: 3, other: 1 });
  });

  it("패턴 진단 — 규칙에 구체 보정값이 있는가(빈 껍데기 진단)", () => {
    const at = new Date("2026-12-01T00:00:00.000Z");
    const d = patternDiagnostics([
      {
        patternType: "difficulty_adjust",
        description: "x",
        confidence: 0.7,
        sourceCount: 10,
        isAutoApplied: true,
        isActive: true,
        rule: { feedbackType: "wrong_difficulty", sampleCount: 10 },
        updatedAt: at,
      },
      {
        patternType: "topic_review",
        description: "y",
        confidence: 0.5,
        sourceCount: 3,
        isAutoApplied: false,
        isActive: true,
        rule: { feedbackType: "wrong_topic", shift: 1 },
        updatedAt: at,
      },
      {
        patternType: "type_correction",
        description: "z",
        confidence: 0.9,
        sourceCount: 12,
        isAutoApplied: true,
        isActive: false,
        rule: null,
        updatedAt: at,
      },
    ]);
    expect(d.total).toBe(3);
    expect(d.autoApplied).toBe(1);
    expect(d.concreteRuleCount).toBe(1);
    expect(d.list.map((p) => p.hasConcreteRule)).toEqual([false, true, false]);
    expect(d.list[0].updatedAt).toBe(at.toISOString());
  });

  it("교정 로그 — 필드별 · 자주 고친 패턴 · 반복 문항 · 최근(학교 이름을 붙여)", () => {
    const at = new Date("2026-12-06T03:00:00.000Z");
    const log = correctionLogSummary({
      total: 7,
      perField: [
        { field: "difficulty", _count: { id: 5 } },
        { field: "topic", _count: { id: 2 } },
      ],
      patterns: [
        {
          field: "difficulty",
          aiValue: "2",
          toValue: "3",
          topic: "중1 > 수와 연산",
          _count: { id: 4 },
        },
      ],
      repeats: [
        {
          examPaperId: "p1",
          questionNumber: "7",
          field: "difficulty",
          _count: { id: 3 },
        },
      ],
      recent: [
        {
          field: "topic",
          aiValue: "a",
          fromValue: "a",
          toValue: "b",
          topic: "a",
          aiDifficulty: "3",
          questionNumber: "2",
          examPaperId: "p2",
          createdAt: at,
        },
      ],
      papers: [
        { id: "p1", schoolName: "가람중" },
        { id: "p2", schoolName: null },
      ],
    });
    expect(log).toEqual({
      total: 7,
      perField: { difficulty: 5, topic: 2 },
      patternRanking: [
        {
          field: "difficulty",
          ai: "2",
          to: "3",
          topic: "중1 > 수와 연산",
          count: 4,
        },
      ],
      repeatQuestions: [
        {
          examPaperId: "p1",
          questionNumber: "7",
          field: "difficulty",
          count: 3,
          school: "가람중",
        },
      ],
      recentEvents: [
        {
          field: "topic",
          ai: "a",
          from: "a",
          to: "b",
          topic: "a",
          aiDifficulty: "3",
          questionNumber: "2",
          school: null,
          at: at.toISOString(),
        },
      ],
    });
  });
});

describe("화면 글 — 원본 문구 · 한국 시각", () => {
  it("편향 이름 (난이도 보정 탭 · 품질 지표)", () => {
    expect(biasLabel(0.6).text).toBe("AI가 너무 낮게 평가");
    expect(biasLabel(0.2)).toEqual({
      text: "AI가 다소 낮게 평가",
      tone: "warn",
    });
    expect(biasLabel(-0.5).text).toBe("AI가 너무 높게 평가");
    expect(biasLabel(-0.2).text).toBe("AI가 다소 높게 평가");
    expect(biasLabel(0.1)).toEqual({ text: "체감과 거의 일치", tone: "ok" });
    expect(biasLabelShort(0.7)).toEqual({ text: "AI 과소평가", tone: "err" });
    expect(biasLabelShort(-0.3)).toEqual({ text: "다소 과대", tone: "warn" });
    expect(biasLabelShort(0)).toEqual({ text: "근접", tone: "ok" });
  });

  it("신뢰도 색 — 85 · 70 · 50", () => {
    expect(confidenceTone(0.85)).toBe("ok");
    expect(confidenceTone(0.7)).toBe("info");
    expect(confidenceTone(0.5)).toBe("warn");
    expect(confidenceTone(0.49)).toBe("err");
  });

  it("날짜 — 서버 · 브라우저가 같은 글(한국 시각)", () => {
    expect(formatDate("2026-12-06T16:00:00.000Z")).toBe("2026. 12. 7.");
    expect(formatTimestamp("2026-12-06T23:57:00.000Z")).toBe("26.12.07 08:57");
    const now = Date.parse("2026-12-07T00:00:00.000Z");
    expect(formatRelative(null, now)).toBe("활동 없음");
    expect(formatRelative("2026-12-06T23:59:40.000Z", now)).toBe("방금");
    expect(formatRelative("2026-12-06T23:15:00.000Z", now)).toBe("45분 전");
    expect(formatRelative("2026-12-06T19:00:00.000Z", now)).toBe("5시간 전");
    expect(formatRelative("2026-12-01T00:00:00.000Z", now)).toBe("6일 전");
    expect(formatRelative("2026-10-01T00:00:00.000Z", now)).toBe("2026-10-01");
  });

  it("피드백 상태 — 원본 셋에 «처리됨»(패턴 학습이 넣는 값)", () => {
    expect(STATUS_LABELS).toEqual({
      pending: "대기",
      resolved: "해결",
      dismissed: "무시",
      processed: "처리됨",
    });
  });
});
